# System Design Interview 25 — Hotel booking

Dec 18, 2026 · @Ashish Dongol

Source Document for the Hotel Booking Topic (System Design → Design Interviews → Hotel Booking). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a hotel booking platform like Booking.com, Expedia or Airbnb: users search for available rooms by location and dates, see prices, and book. The two hard parts are fast availability search across many hotels and date ranges, and never double-booking a room, even though inventory is also sold through other channels.

**Functional requirements**

- Search hotels by city, dates and guests; filter by price, rating, amenities.
- Show availability and price per room type for the requested nights.
- Book a room (hold, pay, confirm); cancel and modify within policy.
- Hotels manage inventory and rates (often via a channel manager connected to many sites).

**Non-functional requirements:** search is fast (under \~500 ms) and may be slightly stale; booking is strongly consistent (no overbooking beyond what the hotel allows); high availability; peak loads around holidays and sales.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Properties | 1M hotels, avg 50 rooms in \~5 room types | 5M room-type rows |
| Availability rows | Per room type per night, 2 years ahead | 5M × 730 ≈ 3.6B rows |
| Searches | 50M per day | \~600/s avg, \~5,000/s peak |
| Bookings | 1M per day | \~12/s avg; look-to-book ratio \~1,000:1 |

**Takeaway:** searches vastly outnumber bookings. Serve search from a denormalised, cached index that can lag a little; make the booking path small and strictly correct.

## API and data model

Model inventory as a count of available rooms **per room type per night**, not individual rooms. A booking for three nights must decrement three rows atomically.

```http
GET  /api/v1/search?city=melbourne&checkIn=2027-01-10&checkOut=2027-01-13&guests=2
→ [{ hotelId, name, rating, lowestPrice, availableRoomTypes }]
GET  /api/v1/hotels/{id}/availability?checkIn=...&checkOut=...
POST /api/v1/reservations        { hotelId, roomTypeId, checkIn, checkOut, guests }   Idempotency-Key
     → 201 { reservationId, status: "HELD", expiresAt, totalPrice } | 409 sold out
POST /api/v1/reservations/{id}/confirm   { paymentToken }
POST /api/v1/reservations/{id}/cancel
```

| Table | Key | Fields |
| --- | --- | --- |
| `room_type_inventory` | (`hotel_id`, `room_type_id`, `date`) | `total_rooms`, `booked`, `held`, `overbook_allowance`, `version` |
| `rates` | (`hotel_id`, `room_type_id`, `date`, `rate_plan`) | price, currency, restrictions (min stay, non-refundable) |
| `reservations` | `reservation_id` | user, hotel, room type, dates, status, price snapshot, payment ref |
| `hotels` | `hotel_id` | name, location (geo), amenities, photos, policies |

**Atomic multi-night hold (Postgres)**

```sql
UPDATE room_type_inventory
SET held = held + 1
WHERE hotel_id = :h AND room_type_id = :rt
  AND date >= :checkIn AND date < :checkOut
  AND booked + held < total_rooms + overbook_allowance;
-- succeed only if updated rows = number of nights; otherwise roll back the transaction
```

## High-level architecture

Split into a search side (denormalised, cached, eventually consistent) and a booking side (transactional, source of truth). Inventory changes from bookings and from hotels’ channel managers flow as events into the search index.

```mermaid
flowchart LR
    U[Travellers] --> CDN[CDN: hotel pages, photos]
    U --> SS[Search service]
    SS --> SI[(Search index\nOpenSearch: geo, filters,\navailability + min price per date)]
    SS --> PC[(Price / availability cache)]
    U --> BS[Booking service]
    BS --> INV[(Inventory + rates DB\nsharded by hotel_id)]
    BS --> PAY[Payment service]
    BS --> RES[(Reservations)]
    CM[Hotel channel managers\nrate + inventory updates] --> HA[Hotel API] --> INV
    INV -->|CDC events| K[(Kafka)]
    K --> IDX[Indexer] --> SI
    K --> PC
    K --> CMO[Outbound sync to channel managers]
```

**Search flow.** Geo + filter query against the search index returns candidate hotels with cached availability summaries. The service then refreshes prices and availability for the top results from the cache (or the inventory DB for the final page). Results may be a few seconds stale.

**Booking flow.** Re-check availability and price against the source of truth, place an atomic hold across all nights with an expiry, take payment, convert the hold to `booked`, confirm the reservation, and publish the change so the search index and channel managers update.

## Deep dives

**1. Concurrency: two guests, one last room.** Both requests run the conditional `UPDATE` for the same nights. Row-level locks serialise them: the first succeeds on all nights; the second finds the condition false on at least one night and rolls back. Alternatives: optimistic locking with a `version` column, or `SELECT ... FOR UPDATE` on the night rows in a consistent order (sorted by date) to avoid deadlocks. Never hold locks while waiting for payment; use the hold with an expiry instead.

**2. Multi-night availability search.** “Available for 10–13 January” means available on *every* night. Precompute per hotel and room type the availability and price for each date in the search index, and compute the minimum across the requested range at query time. Alternatively cache common date ranges. Popular destinations and dates are heavily cached.

**3. Overbooking.** Hotels deliberately accept a few more bookings than rooms, because some guests cancel or don’t show. Store an `overbook_allowance` per room type and date, set by the hotel’s revenue management. It’s a business rule, not a bug.

**4. Multi-channel inventory.** The same rooms are sold on the hotel’s own site and on several OTAs. Channel managers push inventory updates to every site, but with delays, so double sales across channels can happen. Mitigations: fast two-way sync, a small “buffer” inventory per channel, and a confirmation step with the hotel’s system for the last few rooms.

**5. Price consistency.** The price shown in search may change before booking. Re-quote at checkout; if it changed, tell the user. Store the exact price snapshot and rate rules (cancellation policy) in the reservation for disputes.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Look-to-book 1,000:1 | Search served from index and caches; the booking DB sees only real booking attempts |
| Inventory DB scale | Shard by `hotel_id`; all of one hotel’s nights live on one shard, so multi-night holds are single-shard transactions |
| Stale search results | Acceptable; the booking path re-checks. Show “just sold out” gracefully |
| Hold expiry | Expiry worker + expiry-aware conditional updates, so expired holds never block sales |
| Payment failure | Release holds; idempotent retries; reservation stays `HELD` until expiry |
| Channel manager outage | Queue updates; reduce channel buffers; alert the hotel |
| Peak seasons | Pre-scale search; cache popular destination/date combinations |

**Trade-offs to state:** eventual consistency for search vs strong consistency for booking; room-type counts (simple, scalable) vs individual room assignment (needed only at check-in); a small overbooking allowance (more revenue) vs guaranteed rooms (customer trust).

## Interview tips and follow-ups

Model inventory per room type per night, show the atomic multi-night hold, and separate the eventually consistent search path from the strongly consistent booking path. Mention overbooking and channel managers to show domain awareness.

**Likely follow-ups**

- [ ] Two users book the last room for overlapping dates. What happens?
- [ ] How do you search “available every night from the 10th to the 13th” quickly across 5,000 hotels?
- [ ] Why store counts per room type instead of individual rooms?
- [ ] The same room is sold on three websites. How do you avoid double booking?
- [ ] The price changes between search and checkout. What do you show?
- [ ] How does this compare with a ticket flash sale?

**Comparison with a ticket flash sale:** hotel booking has far more inventory, spread across dates, with steady demand and multi-night atomicity; a flash sale has tiny inventory, one instant of extreme contention, and needs a waiting room.

**Related docs:** Interview 8 (Ticket flash sale), Interview 14 (Payments), Interview 22 (Holiday checkout), Masterclass 1 (Databases: locking).
