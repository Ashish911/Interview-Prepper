# System Design Interview 28 — Order matching

Dec 18, 2026 · @Ashish Dongol

Source Document for the Order Matching Topic (System Design → Design Interviews → Order Matching). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design the matching engine for a stock or crypto exchange: traders submit buy and sell orders, the engine matches them by price-time priority, and trades and market data are published. It’s the opposite of most web designs: correctness, determinism and microsecond-level latency matter more than horizontal scale, so the core is a single-threaded, in-memory engine per instrument.

**Functional requirements**

- Limit and market orders; cancel and amend.
- Match by price-time priority (best price first; at the same price, earliest first).
- Emit executions (fills) to both parties and to clearing and settlement.
- Publish market data: order book depth and trades.
- Pre-trade risk checks (sufficient funds or margin, order size limits).

**Non-functional requirements:** deterministic and fair (same inputs always give the same results); no lost or duplicated orders; very low and predictable latency (microseconds to low milliseconds); full audit trail; fast recovery.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Instruments | 10,000 symbols | Each has its own order book |
| Order messages | 1M/s total at peak (most are cancels/amends) | Busiest symbol maybe 50–100k/s |
| Order book size | Thousands of resting orders per symbol | Fits comfortably in memory |
| Market data fan-out | Thousands of subscribers | Multicast / dedicated feed handlers |

**Takeaway:** shard by instrument; within an instrument, process every order sequentially in one thread from an ordered, durable input log.

## API and data model

Orders arrive over a session protocol (FIX in traditional finance, or WebSocket/REST for crypto exchanges). Inside, everything is an ordered stream of events. The order book is an in-memory data structure rebuilt from that stream.

```json
// new order
{ "type": "NEW", "clOrdId": "c-881", "account": "a_42", "symbol": "BHP", "side": "BUY",
  "orderType": "LIMIT", "price": 4550, "qty": 300, "tif": "GTC" }   // price in cents
// execution report
{ "type": "FILL", "orderId": "o_9", "tradeId": "t_77", "price": 4549, "qty": 200, "leaves": 100, "seq": 1883421 }
```

**Order book structure (per symbol)**

- Two sides: bids sorted by price descending, asks sorted by price ascending.
- Each price level holds a FIFO queue of resting orders (time priority).
- A hash map from order ID to its node, for O(1) cancels.
- Implementation: a sorted map of price levels (red-black tree or skip list) or, for tick-sized prices, an array indexed by price; doubly linked lists per level.

| Data | Store | Notes |
| --- | --- | --- |
| Input event log | Replicated append-only journal (Chronicle Queue, Aeron cluster, Kafka with care) | The source of truth; every order sequenced |
| Order book | In memory in the matching engine | Rebuilt by replaying the journal from a snapshot |
| Output events (fills, book updates) | Journal → downstream | Clearing, accounts, market data, audit |
| Accounts and balances | Risk/ledger service | Pre-trade checks, post-trade settlement |

Use integer prices and quantities (ticks, cents), never floats.

## High-level architecture

Gateways accept and validate orders; a risk check approves them; a sequencer assigns each a global order in the input journal; the matching engine (one per symbol group) processes the journal in order; outputs feed execution reports, market data and post-trade systems.

```mermaid
flowchart LR
    T[Traders] --> GW[Order gateways\nsessions, auth, validation]
    GW --> RK[Pre-trade risk\nbalances, limits]
    RK --> SQ[Sequencer\nassign sequence number]
    SQ --> J[(Input journal\nreplicated)]
    J --> ME[Matching engine\nsingle thread per symbol shard\nin-memory order books]
    J --> HS[Hot standby engine\nreplays same journal]
    ME --> OJ[(Output journal)]
    OJ --> ER[Execution reports → traders]
    OJ --> MD[Market data feed\nbook depth, trades]
    OJ --> PT[Clearing, settlement, ledger]
```

**Why single-threaded?** Matching within one symbol is inherently sequential: each order’s outcome depends on the book left by the previous one. A single thread with no locks, data in CPU cache, and no I/O in the hot loop processes millions of events per second, faster and more predictable than a multi-threaded design fighting over locks (this is the LMAX Disruptor insight).

**Matching a buy limit order at 45.50 for 300 shares:** walk the ask side from the lowest price while the price is ≤ 45.50, filling against each resting order in FIFO order, generating a trade per fill. Any remaining quantity rests on the bid side at 45.50, behind earlier orders at that price.

## Deep dives

**1. Determinism and recovery (event sourcing).** Because the engine is a pure function of its ordered input, the state after N events is always the same. That gives you:

- **Recovery:** load the latest snapshot, replay the journal from there.
- **Hot standby:** a second engine consumes the same journal and holds identical state; on failure it takes over within milliseconds, continuing from the last sequence number.
- **Audit and debugging:** replay any day to reproduce exactly what happened.

The engine must therefore avoid non-determinism: no wall-clock reads (timestamps come from the sequencer), no random numbers, no iteration over unordered hash maps.

**2. Durability before acknowledgement.** An order is accepted only once it’s in the replicated input journal (written to the memory of a quorum of nodes, then to disk asynchronously). Only then is an acknowledgement sent. This is the main latency cost and where low-latency messaging (Aeron, kernel-bypass networking) matters.

**3. Pre-trade risk without slowing matching.** Risk checks (does the account have funds or margin?) run before sequencing, against an in-memory view of balances that reserves funds for open orders. Keeping it outside the engine keeps the matching loop simple; keeping it in memory keeps it fast.

**4. Market data.** The output stream becomes incremental book updates and trades. Publish via multicast (traditional exchanges) or WebSocket feeds (crypto), with sequence numbers so subscribers detect gaps and request snapshots.

**5. Fairness.** Price-time priority must be strictly honoured, which is why one sequencer decides order. Some venues add deliberate speed bumps or batch auctions to reduce latency arbitrage, a business choice worth mentioning.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Throughput | Shard by instrument across engine processes; each shard single-threaded |
| One extremely hot symbol | Can’t split a single book; optimise the hot loop (pre-allocated objects, no GC pauses, mechanical sympathy) |
| Engine crash | Hot standby replaying the same journal takes over; clients resume from sequence numbers |
| Journal node failure | Replicated with quorum (Raft-style, e.g. Aeron Cluster) |
| Duplicate submissions | Dedupe on `(account, clOrdId)` at the gateway |
| Slow downstream consumers | Output journal decouples them; they catch up without slowing matching |
| Java GC pauses | Allocation-free hot path, object pools, low-pause collectors (ZGC), or C++/Rust |

**Trade-offs to state:** vertical, single-threaded design for determinism and latency rather than horizontal scale within a symbol; synchronous replication before ack (safety) costs latency; strict consistency everywhere in the core, with eventual consistency only for downstream reporting.

## Interview tips and follow-ups

Surprise the interviewer by *not* reaching for microservices and databases on the hot path. Explain price-time priority, the order book data structure, a sequencer feeding a replicated journal, and a single-threaded deterministic engine with a hot standby.

**Likely follow-ups**

- [ ] What data structure gives O(1) cancels and fast best-price lookups?
- [ ] Why single-threaded? Wouldn’t more threads be faster?
- [ ] The engine crashes mid-trade. How do you recover without losing or duplicating fills?
- [ ] How do you guarantee fairness between two orders that arrive at nearly the same time?
- [ ] How do market data subscribers know they missed an update?
- [ ] How would you design this for a crypto exchange with 24/7 trading?

**Common mistakes:** storing the order book in a database; using floats for prices; multi-threaded matching with locks per order; acknowledging orders before they’re durable; wall-clock time inside the engine.

**Related docs:** Masterclass 4 (Event sourcing), Interview 14 (Payments), Interview 10 (Unique IDs), Masterclass 6 (Failover).
