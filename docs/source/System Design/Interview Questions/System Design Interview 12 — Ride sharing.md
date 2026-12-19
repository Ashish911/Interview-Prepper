# System Design Interview 12 — Ride sharing

Dec 18, 2026 · @Ashish Dongol

Source Document for the Ride Sharing Topic (System Design → Design Interviews → Ride Sharing). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a ride-hailing service like Uber or DiDi: riders request a ride, the system finds a nearby available driver, both see each other’s live location, and the trip is priced and paid. The core technical problems are a firehose of location updates, fast geospatial nearest-driver search, and a reliable trip state machine.

**Functional requirements**

- Drivers go online and stream their location.
- Riders see nearby cars and an ETA and fare estimate, then request a ride.
- Matching: offer the trip to a suitable nearby driver, who accepts or declines.
- Live tracking for both sides during pickup and trip.
- Trip completion, fare calculation (with surge pricing), payment, ratings.

**Non-functional requirements:** matching within seconds; location updates visible within \~1–2 s; a driver is never assigned two trips at once; the trip and payment flow is highly reliable.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Online drivers at peak | 2M worldwide | — |
| Location update rate | Every 4 s per driver | \~500k location writes/s |
| Ride requests | 20M per day | \~230/s avg, \~2k/s peak |
| Nearby-driver queries | Riders browsing the map | Tens of thousands/s |

**Takeaway:** location updates are the write-heavy, ephemeral part; keep them in memory with a geospatial index, partitioned by city. Trips and payments are low-volume but must be strongly consistent.

## API and data model

Drivers and riders keep a persistent connection (WebSocket or gRPC stream) for live updates. Ordinary requests use REST. The trip is the central entity, with a strict state machine.

```http
PUT  /api/v1/drivers/me/status          { "status": "ONLINE" }
WS   driver → { "type":"loc", "lat":-37.81, "lng":144.96, "heading":90, "ts":... }   every ~4 s
POST /api/v1/estimates                   { pickup, dropoff } → { etaSec, fareRange, surge }
POST /api/v1/trips                       { pickup, dropoff, estimateId }  Idempotency-Key
POST /api/v1/trips/{id}/accept           (driver)
POST /api/v1/trips/{id}/arrived | start | complete | cancel
```

**Trip state machine:** `REQUESTED → MATCHING → DRIVER_ASSIGNED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED → PAID`, with `CANCELLED` and `NO_DRIVERS` exits. Every transition is a conditional update on the current state.

| Data | Store | Notes |
| --- | --- | --- |
| Live driver locations | In-memory geospatial index (Redis GEO, or custom in-memory service) | Ephemeral, overwritten every few seconds; TTL drops stale drivers |
| Driver status | Redis | `AVAILABLE / OFFERED / ON_TRIP / OFFLINE` |
| Trips | Relational DB sharded by city or `trip_id` | Strongly consistent, auditable |
| Location history | Kafka → time-series / data lake | Route reconstruction, fare disputes, analytics |
| Users, drivers, vehicles | Relational DB | Profiles, documents, ratings |

## High-level architecture

A location service ingests driver pings into a geospatial index. A matching (dispatch) service queries it for nearby available drivers and offers the trip. A trip service owns the state machine, and a push/real-time gateway keeps both apps updated.

```mermaid
flowchart LR
    D[Driver app] <-->|WebSocket| GW[Realtime gateway]
    R[Rider app] <-->|WebSocket| GW
    GW -->|location pings| LS[Location service]
    LS --> GEO[(Geo index\nRedis GEO / H3 cells, per city)]
    LS --> K[(Kafka: location stream)]
    R -->|request ride| TS[Trip service]
    TS --> TDB[(Trips DB)]
    TS --> MS[Matching / dispatch]
    MS --> GEO
    MS --> ETA[ETA + routing service]
    MS -->|offer| GW
    TS --> PR[Pricing + surge]
    TS --> PAY[Payments]
    K --> SURGE[Surge computation\nsupply vs demand per cell]
```

**Request flow**

1. Rider requests a ride; the trip service creates `REQUESTED` and calls matching.
2. Matching finds available drivers within a radius, ranks them by ETA (road distance, not straight-line), and offers the trip to the best one, marking them `OFFERED`.
3. The driver has \~15 s to accept; on decline or timeout, offer to the next.
4. On accept: atomically set the driver `ON_TRIP` and the trip `DRIVER_ASSIGNED`. Both apps get each other’s details and live location.
5. Trip progresses; at completion the fare is computed from the actual route and the payment is charged.

## Deep dives

**1. Geospatial indexing.** “Find available drivers within 2 km” can’t scan 2M drivers. Divide the map into cells and index drivers by cell.

| Index | How | Notes |
| --- | --- | --- |
| Geohash | Interleave lat/lng bits into a string; shared prefix ≈ nearby | Simple; cells are rectangles of uneven size; check neighbouring cells at edges |
| Quadtree | Recursively split dense areas into four | Adapts to density (CBD vs countryside) |
| H3 (Uber’s hexagonal grid) | Hierarchical hexagons | Equal distance to all neighbours; good for surge and supply–demand per cell |
| Redis GEO | Geohash under a sorted set; `GEOSEARCH` by radius | Easy, fast, good enough for many designs |

Query the rider’s cell plus neighbouring cells (a k-ring in H3), filter `AVAILABLE` drivers, then rank by ETA from a routing engine.

**2. Never double-assign a driver.** Two riders’ matching processes both pick the same driver. Make the offer an atomic compare-and-set on driver status (`AVAILABLE → OFFERED` only if still `AVAILABLE`), using a Redis Lua script or a conditional DB write. Only the winner proceeds.

**3. Handling the location firehose.** 500k writes/s is fine in memory if partitioned. Shard the geo index by city or region (cities are natural, independent partitions). Clients batch and compress pings; the server drops updates that barely moved. Persist pings asynchronously through Kafka for history.

**4. Surge pricing.** Stream ride requests (demand) and available drivers (supply) per H3 cell over a short window; compute a multiplier from the ratio, smooth it over time to avoid flapping, and lock the quoted price into the estimate the rider accepts.

**5. ETA.** Road-network routing (OSRM, Valhalla or an in-house engine) with live traffic, plus ML correction from historical trips. Cache common segments.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Location write volume | In-memory geo index sharded by city; batching; drop insignificant moves |
| Geo index node fails | Rebuild in seconds from the next round of pings (they arrive every 4 s); replicas for faster recovery |
| Matching service crash mid-offer | Offers carry a TTL; expired offers revert the driver to `AVAILABLE`; trip retries matching |
| Driver app loses signal | Trip state lives on the server; app resyncs on reconnect; last known location shown |
| Trips DB | Low volume but critical: relational, replicated, sharded by city/region |
| Payment failure after trip | Trip is complete regardless; payment retried asynchronously; rider account flagged if it keeps failing |
| Region independence | Each city/region served mostly independently, limiting blast radius |

**Trade-offs to state:** location data is eventually consistent and disposable, so optimise for throughput; trip and assignment state must be strongly consistent, so optimise for correctness. Nearest straight-line driver is cheap but often wrong (rivers, one-way streets); ETA-based ranking is better but costs a routing call per candidate, so pre-filter to a few candidates first.

## Interview tips and follow-ups

The interviewer wants to hear three things: how you index locations (geohash, quadtree or H3, sharded by city), how you prevent double-assigning a driver (atomic status change), and the trip state machine. Keep payments and ratings brief unless asked.

**Likely follow-ups**

- [ ] How do you find the 5 closest available drivers in under 100 ms?
- [ ] Two riders request at the same moment and the same driver is closest. What happens?
- [ ] How does surge pricing work technically?
- [ ] How do you handle a driver whose phone goes offline mid-trip?
- [ ] How do you support shared rides (pooling)?
- [ ] Why shard by city? What breaks at city borders?

**Common mistakes:** storing every location update in a relational DB; scanning all drivers; matching by straight-line distance only; no TTL on offers.

**Related docs:** Masterclass 5 (Real-time updates), Interview 23 (Package tracking), Interview 14 (Payments).
