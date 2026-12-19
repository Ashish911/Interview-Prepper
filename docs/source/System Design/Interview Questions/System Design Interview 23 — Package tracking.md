# System Design Interview 23 — Package tracking

Dec 18, 2026 · @Ashish Dongol

Source Document for the Package Tracking Topic (System Design → Design Interviews → Package Tracking). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design package tracking for a parcel carrier (like Australia Post, FedEx or an Amazon-style logistics network): every scan at depots, on trucks and at the doorstep becomes an event, and customers see the parcel’s journey, status and estimated delivery. It’s an event-sourcing problem at heart, with messy real-world data: scans arrive late, out of order or duplicated.

**Functional requirements**

- Ingest scan events from handheld scanners, depot sorters, trucks and partner carriers.
- Show a parcel’s timeline and current status by tracking number.
- Estimated delivery date or window; live driver location on delivery day (optional).
- Notify customers on key events (out for delivery, delivered, exception).
- Merchants query many parcels; webhooks to merchants.

**Non-functional requirements:** tracking page always available (high read volume, especially in peak season); events reflected within a minute; no lost scans; correct current status despite out-of-order events.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Parcels | 10M per day (peak season 2×) | — |
| Scans per parcel | \~10 | 100M events/day ≈ 1,200/s avg, \~5k/s peak |
| Tracking lookups | \~5 per parcel (anxious customers refresh) | 50M/day ≈ 600/s avg, much higher in December |
| Retention | Hot for 90 days, archived for years | Billions of events |

**Takeaway:** write a durable event log, derive a current-status view from it, and serve reads from a cache. Handle ordering and duplicates explicitly.

## API and data model

Scans are immutable events. The parcel’s current status is a projection computed from them, so it can always be rebuilt, corrected, or recomputed with improved rules.

```http
POST /ingest/v1/scans        (scanners, depots, partners; batched)
[{ "eventId": "sc_7f..", "tracking": "AP123456789AU", "type": "ARRIVED_AT_DEPOT",
   "location": "MEL-TULLAMARINE", "occurredAt": "2026-12-18T03:12:44Z", "deviceId": "hh-4411" }]

GET /api/v1/tracking/{trackingNumber}
→ { status: "IN_TRANSIT", eta: { from: "2026-12-20", to: "2026-12-21" }, events: [...] }
POST /api/v1/tracking/subscriptions   { tracking, channel: "email" | "webhook" }
```

| Data | Store | Notes |
| --- | --- | --- |
| Scan events | Kafka → wide-column store (Cassandra / DynamoDB) partitioned by tracking number | Append-only; `event_id` for dedup; `occurred_at` and `received_at` both stored |
| Parcel status view | DynamoDB / Redis | Current status, last location, ETA, version |
| Parcel manifest | Relational | Sender, recipient, service level, promised date |
| Subscriptions | KV | Who to notify for which parcel |
| Archive | S3 + Athena / warehouse | Old events for analytics and disputes |

**Status state machine (simplified):** `LABEL_CREATED → PICKED_UP → IN_TRANSIT → AT_DELIVERY_DEPOT → OUT_FOR_DELIVERY → DELIVERED`, plus `EXCEPTION`, `HELD_AT_POST_OFFICE` and `RETURNED`.

## High-level architecture

Scanners publish events to an ingestion API that writes to Kafka (partitioned by tracking number, so each parcel’s events stay in order). Consumers store raw events, update the status projection, compute ETAs and trigger notifications. The tracking page reads from a cached view.

```mermaid
flowchart LR
    SC[Handheld scanners\noffline buffer] --> ING[Ingestion API\nvalidate, dedupe]
    DEP[Depot sorters] --> ING
    PART[Partner carriers\nAPIs / files] --> ADP[Adapters\nnormalise formats] --> ING
    ING --> K[(Kafka\npartition by tracking number)]
    K --> ES[Event store writer] --> EDB[(Scan events)]
    K --> PJ[Status projector\nstate machine] --> SV[(Status view)]
    K --> ETA[ETA service\nrules + ML] --> SV
    K --> NT[Notification triggers] --> NS[Notification platform]
    K --> MW[Merchant webhooks]
    U[Customers] --> CDN[CDN / cache\nshort TTL] --> TA[Tracking API] --> SV
    TA -.->|full history| EDB
```

**Scanners work offline.** Handhelds in trucks and rural areas often lose signal. They buffer scans locally with their real `occurredAt` time and upload in batches later, which is the main source of late and out-of-order events.

**Reads.** The tracking page is mostly a status view lookup plus the event list for one parcel, both keyed by tracking number. Cache with a short TTL (30–60 s); in peak season this cache carries most of the load.

## Deep dives

**1. Out-of-order and late events.** A truck’s “departed depot” scan uploads two hours late, after “arrived at delivery depot” was already shown. Rules:

- Store every event; sort the timeline by `occurredAt`, not arrival time.
- Recompute the current status from the full ordered event list, or apply each event only if it moves the state machine forward. A late “in transit” must never overwrite “delivered”.
- Give terminal states (`DELIVERED`, `RETURNED`) precedence, but still record later contradictory scans for investigation.

**2. Duplicates.** Scanners retry uploads and partners resend files. Deduplicate on `eventId` (or a hash of tracking number + type + location + timestamp when partners don’t provide IDs) with a unique constraint or a dedup cache.

**3. ETA prediction.** Start with rules: promised service level + depot cut-off times + transit-time tables between depots. Improve with ML using historical transit times, current depot backlog, weather and season. Present a window rather than a precise time, and update it as scans arrive.

**4. Delivery-day live tracking.** When a parcel is out for delivery, show the driver’s position and “you’re stop 12 of 40”. Reuse the ride-sharing pattern: drivers stream location; the tracking page receives updates via SSE; only show the location when the driver is a few stops away (privacy and battery).

**5. Partner integration.** Last-mile partners and international carriers send data in different formats and frequencies (APIs, webhooks, batch files). Adapters normalise everything into your event schema; a mapping table converts their status codes.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| December peak (reads spike) | CDN + short-TTL cache on tracking pages; read replicas of the status view |
| Ingestion bursts (end-of-shift uploads) | Kafka absorbs bursts; consumers autoscale on lag |
| Projection bug shows wrong status | Fix the rule and replay events to rebuild the view |
| Lost scans | Device-side durable buffer; server acks only after Kafka write; daily reconciliation of manifests vs scans |
| Partner feed outage | Show “last update from partner at …”; backfill when the feed resumes |
| Notification storms | Debounce: one “out for delivery” message even if scanned twice |
| Storage growth | Hot store for 90 days; archive to S3 in Parquet; query archives with Athena |

**Trade-offs to state:** eventual consistency of a minute is fine for tracking (customers can’t tell); store raw events forever (cheap in object storage) so projections can be rebuilt; show honest uncertainty (ETA windows) rather than false precision.

## Interview tips and follow-ups

Frame it as event sourcing: immutable scan events partitioned by tracking number, a projected current status, and replay for fixes. Then show you can handle real-world mess: offline scanners, late and duplicate events, partner formats, and peak-season reads.

**Likely follow-ups**

- [ ] A “departed” scan arrives after “delivered”. What does the customer see?
- [ ] How do you deduplicate scans from a partner that doesn’t send event IDs?
- [ ] How would you predict the delivery window?
- [ ] Tracking page traffic is 20× in December. What protects you?
- [ ] A bug showed 2 million parcels as “delivered” wrongly. How do you fix it?
- [ ] How do you tell a customer their driver is 10 minutes away?

**Common mistakes:** updating a single status row in place with no event history; ordering by arrival time; synchronous notification on the ingest path; no dedup.

**Related docs:** Masterclass 4 (Events and pub/sub: event sourcing), Interview 12 (Ride sharing), Interview 7 (Notifications).
