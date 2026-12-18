# System Design Interview 8 — Ticket flash sale

Dec 17, 2026 · @Ashish Dongol

Source Document for the Ticket Flash Sale Topic (System Design → Design Interviews → Ticket Flash Sale). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design ticket sales for a huge concert (Ticketmaster-style): 50,000 seats, 5 million fans arriving the second sales open. Demand is 100× supply, so the system must stay up, never oversell a seat, and treat fans fairly.

**Functional requirements**

- Browse the event and seat map with live availability.
- Hold seats for a few minutes while the buyer checks out.
- Pay and receive tickets; released holds go back on sale.
- Per-customer purchase limits (for example 4 tickets).

**Non-functional requirements**

- **Correctness:** never sell one seat twice. This is a hard requirement.
- **Fairness:** first-come-first-served order or a fair lottery; resistance to bots and scalpers.
- **Availability under a massive spike:** no meltdown at T+0.
- Payment is slow (seconds) and can fail.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Fans arriving | 5M within the first minute | \~80k new arrivals/s, plus refreshes |
| Page loads | Each fan refreshes repeatedly | 500k+ requests/s at the edge |
| Seats | 50,000 | Tiny inventory, enormous contention |
| Successful checkouts | 50k over \~20 minutes | \~40/s actual purchases |

**Takeaway:** the write path that matters is small (50k seats, \~40 purchases/s). The challenge is stopping 5 million people from reaching it at once. Control admission first, then make the seat reservation atomic.

## API and data model

Model each seat as a row with a status and a version. A reservation is a short-lived hold that either becomes a sale or expires. Every state change is an atomic conditional update, so two buyers can never both win.

```http
POST /api/v1/queue/{eventId}/join         → { queueToken, position }
GET  /api/v1/queue/{eventId}/status       → { position, admitted: false } | { admitted: true, accessToken }
GET  /api/v1/events/{eventId}/seats       → seat map (cached, eventually consistent)
POST /api/v1/holds   { eventId, seatIds: ["A12","A13"] }  (requires accessToken)
     → 201 { holdId, expiresAt }  |  409 seats taken
POST /api/v1/orders  { holdId, paymentMethod }   Idempotency-Key: ...
     → 201 { orderId, tickets }
```

**Seat state machine:** `AVAILABLE → HELD (holdId, expiresAt) → SOLD`, or `HELD → AVAILABLE` on expiry or cancellation.

| Table | Key | Fields |
| --- | --- | --- |
| `seats` | (`event_id`, `seat_id`) | `status`, `hold_id`, `hold_expires_at`, `order_id`, `version` |
| `holds` | `hold_id` | `user_id`, `seat_ids`, `expires_at`, `status` |
| `orders` | `order_id` | `user_id`, `seats`, `amount`, `payment_status` |
| `user_limits` | (`event_id`, `user_id`) | tickets bought / held, enforces max 4 |

**The atomic hold (Postgres)**

```sql
UPDATE seats
SET status = 'HELD', hold_id = :holdId, hold_expires_at = now() + interval '8 minutes'
WHERE event_id = :eventId AND seat_id = ANY(:seatIds)
  AND (status = 'AVAILABLE' OR (status = 'HELD' AND hold_expires_at < now()));
-- succeed only if rows updated = number of seats requested; otherwise roll back
```

## High-level architecture

A virtual waiting room in front of everything admits fans at a rate the booking system can handle. Behind it, a small, strongly consistent booking core reserves seats atomically, and payment runs against a time-limited hold.

```mermaid
flowchart LR
    F[5M fans] --> CDN[CDN + WAF + bot detection\nstatic event page]
    CDN --> WR[Virtual waiting room\nqueue tokens, position]
    WR -->|admit N per second\nsigned access token| BK[Booking service]
    BK --> SM[(Seat map cache\nRedis, read-mostly)]
    BK -->|atomic hold| DB[(Inventory DB\nPostgres, per-event)]
    BK --> PAY[Payment service] --> PSP[Payment provider]
    EXP[Hold expiry worker] --> DB
    DB -->|seat changes| SM
```

**Flow**

1. Before opening, fans load a static page from the CDN and join the waiting room. Position is assigned randomly among everyone who joined before the start time, then first-come after that.
2. The waiting room admits fans at a controlled rate (say 2,000 per minute), issuing a signed, short-lived access token.
3. Admitted fans see the seat map (from cache) and request a hold. The booking service runs the atomic `UPDATE`; success creates an 8-minute hold.
4. The fan pays. On success, seats become `SOLD` and tickets are issued. On failure or timeout, the hold expires and seats return to sale.
5. Seat-map changes are pushed to the cache and to clients (SSE) so availability stays roughly live.

## Deep dives

**1. Preventing overselling: compare the options**

| Option | How | Verdict |
| --- | --- | --- |
| Read, then write | `SELECT` status, then `UPDATE` | Race condition: two buyers both see AVAILABLE. Wrong |
| Pessimistic lock | `SELECT ... FOR UPDATE` in a transaction | Correct; locks held for the transaction only (never across payment) |
| Conditional update (optimistic) | `UPDATE ... WHERE status = 'AVAILABLE'`, check rows affected | Correct, simple, fast. Preferred |
| Redis atomic ops | Lua script checks and marks seats; DB updated after | Very fast; needs careful reconciliation with the DB of record |
| Single-writer queue | All holds for an event processed in order by one consumer | Correct and fair; throughput limited per event, usually enough |

Never hold a database lock while waiting for payment. The *hold* is the business-level lock, with an expiry.

**2. The waiting room.** It’s the most important component. It turns an uncontrollable spike into a controlled flow. Implementations: managed (Queue-it, Cloudflare Waiting Room) or custom (Redis sorted set of queue tokens by position; the admission rate is tuned to the booking system’s measured capacity). Tokens are signed so they can’t be forged or shared, and are bound to the user session.

**3. General admission (no seat choice).** Simpler: keep a counter per ticket tier. Use a Redis `DECR` (reject if the result goes below zero), or pre-split inventory into shards of 500 tickets each to spread hot-key contention. Write the order to the database afterwards and reconcile.

**4. Hold expiry.** Store `hold_expires_at`. A worker releases expired holds every few seconds, and the atomic update also treats expired holds as available, so a delayed worker never blocks sales.

**5. Bots and fairness.** CAPTCHA or proof-of-work at queue join, verified accounts, one queue position per account and payment card, purchase limits checked in the same transaction as the hold, and device fingerprinting. Randomising positions among early arrivals removes the advantage of hammering at exactly T+0.

## Scaling, failures and trade-offs

Split the system into a read-heavy, eventually consistent part (event pages, seat map) that can scale out freely, and a small, strongly consistent part (holds and sales) that is deliberately protected.

| Concern | Approach |
| --- | --- |
| Spike at T+0 | CDN serves static pages; the waiting room absorbs everyone; booking sees a steady flow |
| Seat map reads | Cached in Redis and pushed via SSE; may lag by a second, and the atomic hold is the final judge |
| Inventory DB | One event’s seats fit easily in one Postgres primary; shard by `event_id` across events |
| Payment slow or down | Holds expire and return seats; idempotent order creation; reconcile late payment confirmations |
| Paid but hold expired | Rare race: refund automatically, or extend holds while a payment is in flight |
| Waiting room failure | Fail closed (pause sales) rather than letting the flood through |
| Booking service crash | Stateless; holds live in the DB, so nothing is lost |

**Trade-offs to state:** strong consistency for inventory at the cost of throughput (fine, since the real purchase rate is low); a slightly stale seat map in exchange for scale; fairness by queueing in exchange for some fans waiting 30+ minutes.

## Interview tips and follow-ups

Two ideas win this question: a waiting room to control admission, and an atomic conditional update with time-limited holds to prevent overselling. State both early, then defend them.

**Likely follow-ups**

- [ ] Two people click the same seat at the same millisecond. Walk through what happens.
- [ ] Why not lock the seat row until payment completes?
- [ ] How do you stop bots buying all the tickets?
- [ ] The payment provider is slow and holds keep expiring. What do you change?
- [ ] How is this different for general admission tickets?
- [ ] How do you make the waiting room itself scale to 5M users?

**Common mistakes:** check-then-write race conditions; holding DB locks across payment; scaling the booking DB instead of controlling admission; ignoring bots and fairness.

**Related docs:** Interview 22 (Holiday checkout), Interview 25 (Hotel booking), Interview 14 (Payments), Masterclass 1 (Databases: isolation and locking), Masterclass 7 (Rate limiting).
