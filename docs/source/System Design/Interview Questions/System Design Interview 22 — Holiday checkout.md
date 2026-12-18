# System Design Interview 22 — Holiday checkout

Dec 18, 2026 · @Ashish Dongol

Source Document for the Holiday Checkout Topic (System Design → Design Interviews → Holiday Checkout). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design the cart and checkout for a large retailer that must survive Black Friday, Cyber Monday and Boxing Day, with traffic at 10–20× normal for days, not minutes. Unlike a ticket flash sale (tiny inventory, one instant), this is sustained high volume across millions of products. The goal: every customer who wants to pay can pay, without overselling stock or double-charging.

**Functional requirements**

- Cart: add, update, remove; persists across devices.
- Checkout: address, shipping options, promotions and gift cards, tax, payment, order confirmation.
- Inventory reservation so popular items don’t oversell.
- Order confirmation email; order status.

**Non-functional requirements:** checkout availability is the top priority (every minute down is lost revenue); p99 checkout under \~2 s; no double charges; correct stock for scarce items; graceful degradation of non-essentials.

**Estimates**

| Item | Normal | Peak (holiday) |
| --- | --- | --- |
| Browsing requests | 20k/s | 300k/s |
| Add-to-cart | 500/s | 8,000/s |
| Orders | 50/s | 1,000/s (with bursts on doorbuster deals) |
| Payment calls | 50/s | 1,000/s, limited by PSP quotas |

**Takeaway:** most load is browsing, which a CDN and caches absorb. The checkout path is smaller but must be protected, isolated and prioritised, and it depends on external payment providers with their own limits.

## API and data model

The cart is high-churn, user-scoped data that tolerates eventual consistency. The order is a durable, strongly consistent record. Checkout converts one into the other in a carefully ordered saga.

```http
PUT  /api/v1/cart/items/{sku}      { "qty": 2 }
GET  /api/v1/cart                  → items, prices, promotions applied, totals (recalculated)
POST /api/v1/checkout/sessions     → { sessionId, total, reservationExpiresAt }   (reserves stock)
POST /api/v1/checkout/sessions/{id}/pay   { paymentToken }   Idempotency-Key: ...
     → 201 { orderId, status: "CONFIRMED" } | 402 payment declined | 409 out of stock
```

| Data | Store | Notes |
| --- | --- | --- |
| Carts | DynamoDB / Redis, keyed by user or session | High write rate, TTL for abandoned carts |
| Product catalogue and prices | DB + aggressive caching / CDN | Read-heavy; price changes propagate with versioning |
| Inventory | Strongly consistent store per SKU and warehouse | `available`, `reserved`; conditional updates |
| Reservations | DB with expiry | `session_id`, SKU, qty, `expires_at` |
| Orders | Relational DB, sharded by order or customer | Immutable once confirmed; status changes are events |
| Promotions and gift cards | Relational + cache | Gift card balance needs atomic decrements |

**Price integrity.** Never trust prices from the client. Recalculate totals, tax and discounts on the server at checkout, and snapshot the exact prices into the order.

## High-level architecture

Browsing scales out behind the CDN and caches. Checkout is an isolated path with its own capacity and priority. Only the steps that must be synchronous (reserve stock, take payment, confirm) stay on the request path; everything else happens asynchronously from an `OrderPlaced` event.

```mermaid
flowchart LR
    U[Shoppers] --> CDN[CDN: product pages, images, static]
    CDN --> GW[API gateway\nrate limits, priority for checkout]
    GW --> BR[Browse / search services] --> CACHE[(Caches + search index)]
    GW --> CART[Cart service] --> CDB[(Carts)]
    GW --> CO[Checkout orchestrator\nisolated capacity]
    CO --> PR[Pricing, promotions, tax]
    CO --> INV[Inventory service\nreserve with expiry] --> IDB[(Inventory)]
    CO --> PAY[Payment service] --> PSP[PSPs]
    CO --> ODB[(Orders)]
    CO -->|OrderPlaced, outbox| K[(Kafka)]
    K --> EM[Email] & WH[Warehouse / fulfilment] & AN[Analytics] & LOY[Loyalty]
```

**Checkout saga**

1. Validate the cart and recompute prices, promotions and tax.
2. Reserve inventory for each line (conditional decrement of `available`, increment of `reserved`), with a 10-minute expiry.
3. Authorise payment with an idempotency key.
4. Create the order (`CONFIRMED`) and convert reservations into allocations, in one transaction with the outbox event.
5. Return success to the user.
6. Asynchronously: confirmation email, fulfilment, analytics, loyalty points, and payment capture at shipping.

Compensations: if payment fails, release the reservations; if order creation fails after authorisation, void the authorisation.

## Deep dives

**1. Inventory: where overselling actually happens.** Most SKUs have plenty of stock, so a simple conditional update is enough. The danger is “doorbuster” items (500 TVs at half price) where thousands of checkouts hit the same row.

- Conditional decrement: `UPDATE inventory SET available = available - :q WHERE sku = :s AND available >= :q`.
- For hot SKUs, split stock into N sub-counters (“buckets”) and pick one at random, so writes spread across rows.
- Or pre-load hot-SKU stock into Redis and decrement atomically there, then persist; reconcile periodically.
- Allow a small, controlled oversell for low-risk items if the business prefers (and email an apology), but never for limited-edition stock.

**2. Reserve at checkout, not at add-to-cart.** Reserving when items are added would lock stock in millions of abandoned carts. Show “only 3 left” as a hint, reserve only when the user starts checkout, and expire reservations.

**3. Payments at peak.** PSPs have throughput limits and can slow down under industry-wide holiday load. Pre-arrange higher limits, spread across two PSPs or merchant accounts, authorise now and capture later (at shipping), and use circuit breakers with failover. If all PSPs are struggling, accept the order as “payment pending” for trusted customers and retry, rather than losing the sale.

**4. Protecting checkout from browsing.** Separate services, separate autoscaling groups, separate database connection pools, and gateway priority rules: when the system is under pressure, shed recommendation widgets and search suggestions before checkout ever slows.

**5. Promotions.** Pre-compute promotion eligibility and cache rules; validate gift-card and coupon redemption atomically, since limited-use codes are a race condition too.

## Scaling, failures and trade-offs

**Preparing for the season (weeks before)**

- [ ] Load test the full checkout path at 2–3× last year’s peak, including PSP sandboxes and third-party tax and fraud services.
- [ ] Pre-scale and raise cloud and vendor quotas; reserve capacity.
- [ ] Code freeze for the peak period; only emergency fixes.
- [ ] Kill switches for non-essential features (recommendations, reviews, personalisation).
- [ ] Game days for PSP failure, cache loss and an AZ outage.
- [ ] War room, on-call rota, dashboards for orders per minute and checkout error rate.

| Failure | Response |
| --- | --- |
| PSP degraded | Fail over to a secondary PSP; queue “payment pending” orders |
| Inventory DB hot rows | Bucketed counters, Redis front for doorbuster SKUs |
| Email / fulfilment backlog | It’s async; the queue absorbs it and customers already have the confirmation page |
| Search overloaded | Serve cached results, degrade facets; checkout unaffected |
| Cache cluster loss | Fallback to DB with concurrency limits; warm the cache gradually |

**Trade-offs to state:** reserve-at-checkout (fewer lockups) vs reserve-at-add (fewer disappointments); authorise-then-capture (safer) vs immediate capture; accepting rare oversells on common items to avoid contention vs strict correctness on scarce ones.

## Interview tips and follow-ups

Separate the read-heavy browsing path from the protected checkout path, then walk through the checkout saga with reservations, idempotent payment and asynchronous follow-up work. Finish with the preparation plan; interviewers love concrete readiness steps.

**Likely follow-ups**

- [ ] 50,000 people try to buy 500 discounted TVs. How do you avoid overselling without slowing all of checkout?
- [ ] Why not reserve stock when an item is added to the cart?
- [ ] The payment provider slows to 5 s per call. What happens and what do you change?
- [ ] How do you ensure the confirmation email isn’t on the critical path?
- [ ] How do you protect checkout when search is melting down?
- [ ] What do you prepare in the month before Black Friday?

**Common mistakes:** synchronous calls to email, analytics and fulfilment during checkout; trusting client-side prices; no isolation between browsing and checkout; one PSP with no fallback.

**Related docs:** Interview 8 (Ticket flash sale), Interview 14 (Payments), Interview 4 (Launch day), Masterclass 1 (Sagas and outbox).
