# System Design Interview 14 — Payments

Dec 18, 2026 · @Ashish Dongol

Source Document for the Payments Topic (System Design → Design Interviews → Payments). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design the payment system for an e-commerce or marketplace platform: accept card and wallet payments through external payment service providers (PSPs) such as Stripe or Adyen, record every money movement accurately, pay out sellers, and handle refunds. Unlike most designs, correctness beats latency here: never charge twice, never lose a payment, and always be able to explain every cent.

**Functional requirements**

- Charge a customer for an order (authorise, then capture).
- Refunds (full and partial) and chargebacks.
- A ledger of all money movements; balances per account (customer, seller, platform fees).
- Payouts to sellers on a schedule.
- Daily reconciliation against PSP and bank reports.

**Non-functional requirements:** exactly-once effect for every charge; strong consistency and auditability; PCI DSS compliance; high availability of the checkout path; latency of a few seconds is acceptable.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Payments | 10M per day | \~115/s avg, \~1,000/s peak (sales events) |
| Ledger entries | \~4 per payment (double-entry, fees) | \~40M rows per day |
| Retention | 7+ years for financial records | \~100B ledger rows: partitioned, archived |

**Takeaway:** the volume is modest. The hard parts are idempotency, consistent state across your system and the PSP, and a correct double-entry ledger.

## API and data model

Every mutating call carries an idempotency key. Card data never touches your servers: the client tokenises it directly with the PSP (Stripe Elements, Adyen Drop-in), so you only handle tokens and stay mostly out of PCI scope.

```http
POST /api/v1/payments
Idempotency-Key: order-8812-attempt-1
{ "orderId": 8812, "amount": 12999, "currency": "AUD", "paymentMethodToken": "pm_tok_..." }
→ 201 { "paymentId": "pay_01JF...", "status": "AUTHORIZED" }   (or REQUIRES_ACTION for 3-D Secure)

POST /api/v1/payments/{id}/capture
POST /api/v1/payments/{id}/refunds   { "amount": 2000 }   Idempotency-Key: ...
POST /webhooks/psp                   (signed events from the PSP)
```

Store money as **integer minor units** (cents) with a currency code. Never floats.

**Payment state machine:** `CREATED → AUTHORIZED → CAPTURED → (PARTIALLY_)REFUNDED`, with `FAILED`, `CANCELLED` and `DISPUTED` branches. Transitions are conditional updates.

**Double-entry ledger (append-only)**

| entry\_id | txn\_id | account | debit | credit | currency |
| --- | --- | --- | --- | --- | --- |
| 1 | pay\_01JF | customer\_receivable | 12,999 |  | AUD |
| 2 | pay\_01JF | seller\_payable:s\_77 |  | 11,699 | AUD |
| 3 | pay\_01JF | platform\_fees |  | 1,300 | AUD |

Every transaction’s debits equal its credits. Balances are sums of entries. Corrections are new entries, never updates or deletes, which makes the ledger fully auditable.

**Other tables:** `payments` (state, PSP reference, idempotency key with a unique constraint), `idempotency_keys` (key, request hash, stored response), `payouts`, `psp_events` (raw webhooks, deduplicated by event ID).

## High-level architecture

The payment service orchestrates calls to the PSP and owns payment state. The ledger service records money movements. Webhooks and reconciliation make sure your view matches the PSP’s, even when calls time out.

```mermaid
flowchart LR
    CL[Checkout client] -->|card → token| PSPJS[PSP hosted fields]
    CL --> OS[Order service]
    OS -->|pay order, idempotency key| PS[Payment service]
    PS --> PDB[(Payments DB\nstate + idempotency keys)]
    PS -->|authorize / capture| PSP[PSP: Stripe / Adyen]
    PSP -->|signed webhooks| WH[Webhook handler] --> PS
    PS -->|PaymentCaptured via outbox| K[(Kafka)]
    K --> LG[Ledger service] --> LDB[(Ledger\nappend-only, double-entry)]
    K --> OS
    REC[Daily reconciliation] --> LDB
    REC --> SET[PSP settlement reports]
    PO[Payout service] --> LDB
```

**Charge flow**

1. Client tokenises the card with the PSP and sends the token with the order.
2. Payment service checks the idempotency key. If already processed, it returns the stored result.
3. It records the payment as `CREATED` (in the same transaction as the idempotency key), then calls the PSP with its own idempotency key.
4. On success it moves to `AUTHORIZED` or `CAPTURED` and writes an outbox event. On timeout, the state stays pending; it doesn’t guess.
5. The ledger consumes the event and writes balanced entries. The order service marks the order paid.
6. Webhooks confirm the final status; reconciliation catches anything both paths missed.

## Deep dives

**1. The unknown outcome.** You call the PSP to charge $129.99 and the call times out. Did it succeed? You can’t know. The wrong answers are “assume failure and let the user retry” (double charge) and “assume success” (free goods). The right answer:

- Mark the payment `PENDING_UNKNOWN`.
- Retry the PSP call with the **same idempotency key**; the PSP returns the original result instead of charging again.
- Or query the PSP for the payment by your reference.
- Webhooks and daily reconciliation resolve anything still unknown.

**2. Idempotency end to end.** The client sends a key per checkout attempt → your API stores key + request hash + response → you pass a derived key to the PSP → ledger writes are keyed by transaction ID with a unique constraint. A retry at any layer produces no new money movement.

**3. Consistency between services.** Never do “charge card, then update DB” as two independent steps. Persist intent first, call the PSP, persist the result, and publish events through the outbox. For multi-step flows (charge, reserve stock, create shipment), use a saga with compensations: a refund is the compensation for a capture.

**4. Reconciliation.** Every day, compare three sources: your ledger, the PSP’s settlement report, and the bank statement. Flag mismatches (missing payments, amount differences, unexpected fees) for automatic or manual resolution. Reconciliation is what makes a payment system trustworthy.

**5. Webhooks.** Verify signatures, store the raw event, dedupe by event ID, process asynchronously, and handle out-of-order delivery (a `charge.refunded` arriving before `charge.succeeded`) by checking the state machine.

**6. Security and compliance.** Tokenisation keeps card numbers out of your systems. Encrypt sensitive fields, restrict and audit access, and use fraud screening (PSP tools such as Stripe Radar, or your own rules and risk scores) and 3-D Secure for strong customer authentication.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| PSP outage | Circuit breaker; route to a secondary PSP (if integrated); or queue and tell the customer payment is pending |
| Payments DB | Relational with strong consistency; scale reads with replicas; shard by merchant or account when needed |
| Ledger growth | Append-only, partitioned by time; materialised balances updated transactionally or by snapshot + delta |
| Hot account (platform fees) | Split into sub-accounts or batch entries, so one row isn’t updated by every transaction |
| Duplicate webhooks | Dedupe by event ID; state machine ignores invalid transitions |
| Multi-currency | Store original currency and amount; record FX rate and converted amounts as separate entries |
| Payouts | Batched daily; idempotent per payout ID; verify bank details; hold funds for dispute windows |
| Audit | Immutable ledger, full event history, access logs |

**Trade-offs to state:** strong consistency over availability for money state (it’s better to show “payment pending” than to be wrong); asynchronous ledger updates via outbox (eventual) versus writing ledger entries in the same transaction (simpler, if they share a database); one PSP (simpler) versus several (resilience and lower fees, but more complex routing and reconciliation).

## Interview tips and follow-ups

Lead with correctness: idempotency keys, a payment state machine, a double-entry ledger, and reconciliation. Show you understand the “timeout = unknown outcome” problem; that single point separates strong candidates.

**Likely follow-ups**

- [ ] The PSP call times out. What do you do, and what does the customer see?
- [ ] A user double-clicks “Pay”. Walk through why they’re charged once.
- [ ] Why double-entry? What would go wrong with a single `balance` column?
- [ ] How do you find a payment that the PSP captured but your system missed?
- [ ] How do you handle a partial refund on a multi-seller order?
- [ ] How do you stay out of PCI scope?

**Common mistakes:** floats for money; retrying charges without idempotency keys; updating balances in place without a ledger; trusting webhooks to arrive once and in order; no reconciliation.

**Related docs:** Masterclass 8 (Timeouts and retries: idempotency), Masterclass 1 (Sagas and outbox), Interview 22 (Holiday checkout), Interview 28 (Order matching).
