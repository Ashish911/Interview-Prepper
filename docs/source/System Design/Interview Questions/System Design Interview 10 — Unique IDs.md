# System Design Interview 10 — Unique IDs

Dec 17, 2026 · @Ashish Dongol

Source Document for the Unique IDs Topic (System Design → Design Interviews → Unique IDs). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a service (or library) that generates unique IDs for a distributed system: orders, messages, posts, events. Once you shard, the database’s auto-increment can no longer do this, and IDs often need properties beyond uniqueness.

**Clarify which properties matter**

| Property | Why it might matter |
| --- | --- |
| Globally unique | Always required |
| Roughly time-ordered (k-sortable) | Index locality in B-trees, “newest first” without a separate timestamp, cursor pagination |
| Fits in 64 bits | Smaller indexes, native `BIGINT`, faster joins than 128-bit UUIDs |
| Not guessable | Public-facing IDs shouldn’t reveal volume or allow enumeration |
| No coordination per ID | Generation must not need a network call that can fail or add latency |
| Generated offline / client-side | Mobile clients creating records before syncing |

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Peak ID demand | 1M IDs/s across the system | Must be generated locally, not via a central DB |
| Lifetime | 50+ years | Timestamp bits must not overflow |
| Generators | Up to 1,000 machines or processes | Need a unique worker ID for each |

**Takeaway:** the usual answer is a Snowflake-style 64-bit ID or a UUIDv7, depending on whether 64 bits or zero coordination matters more.

## Approaches compared

There’s no single best ID scheme. Each option trades size, ordering, coordination and guessability differently, so compare them in a table and choose based on the requirements you clarified.

| Approach | Size | Time-ordered | Coordination | Guessable | Notes |
| --- | --- | --- | --- | --- | --- |
| DB auto-increment | 64-bit | Yes | Every insert hits one DB | Yes | Breaks once you shard; one DB is a bottleneck |
| Multi-master step (server 1: 1, 3, 5…; server 2: 2, 4, 6…) | 64-bit | Roughly | Fixed server count | Yes | Hard to add servers |
| Ticket server / range allocation | 64-bit | Roughly | Once per block of IDs | Yes | Flickr-style; simple; gaps on crash |
| UUIDv4 | 128-bit | No | None | No | Random inserts fragment B-tree indexes |
| UUIDv7 (RFC 9562) | 128-bit | Yes (ms timestamp prefix) | None | Partly (time is visible) | Standard since 2024; good default when 128 bits is fine |
| ULID | 128-bit, 26-char string | Yes | None | Partly | Similar to UUIDv7, lexicographically sortable text |
| Snowflake | 64-bit | Yes | Worker ID assignment only | Partly | Twitter’s design; fast, compact |
| Hash of content | Varies | No | None | No | Natural dedup; collisions to consider |

**Snowflake layout (64 bits)**

```text
| 1 bit sign | 41 bits ms since custom epoch | 10 bits worker ID | 12 bits sequence |
```

- 41 bits of milliseconds ≈ 69 years from your chosen epoch.
- 10 bits = 1,024 workers (often split as 5 bits datacentre + 5 bits machine).
- 12 bits = 4,096 IDs per millisecond per worker ≈ 4M IDs/s per worker.

Variants: Sonyflake (10 ms ticks, 16-bit machine ID, longer lifespan), Instagram’s scheme (timestamp + logical shard ID + sequence inside Postgres), MongoDB ObjectId (96-bit).

## High-level architecture

Generate IDs inside each application process with a library, so creating an ID is a local function call. The only shared component is the one that hands out unique worker IDs at startup.

```mermaid
flowchart LR
    subgraph Each app instance
      L[ID library\ntimestamp + workerId + sequence]
    end
    L -->|on startup: lease worker ID| C[(Coordinator\nZooKeeper / etcd / DynamoDB lease)]
    L -->|renew lease periodically| C
    L --> APP[Application code\nnextId in ~100 ns]
```

**Worker ID assignment options**

- **Lease from a coordinator:** at startup, claim a free ID (0–1023) with a TTL lease in etcd, ZooKeeper or DynamoDB (conditional write), and renew it. Release on shutdown. Safest with autoscaling.
- **Derive from infrastructure:** Kubernetes StatefulSet ordinal (`pod-17` → 17). Simple for fixed-size fleets.
- **Config per host:** fine for a small, static fleet; error-prone otherwise.

**A dedicated ID service** (HTTP or gRPC returning batches of IDs) is an alternative when many languages need IDs. It adds a network dependency, so clients fetch IDs in batches and keep a local buffer.

**Generation logic**

```java
synchronized long nextId() {
  long now = clock.millis() - EPOCH;
  if (now < lastTs) throw new IllegalStateException("clock moved backwards");
  if (now == lastTs) {
    seq = (seq + 1) & 0xFFF;            // 12 bits
    if (seq == 0) now = waitNextMillis(lastTs);  // 4,096 used this ms
  } else seq = 0;
  lastTs = now;
  return (now << 22) | (workerId << 12) | seq;
}
```

## Deep dives

**1. Clock skew and clocks moving backwards.** NTP can step a clock back, which could produce a duplicate (same timestamp, worker and sequence). Defences: refuse to generate and wait if the clock moved back a little (a few ms); alert and take the node out if it moved back a lot; run NTP with slewing (gradual adjustment) rather than stepping; persist the last timestamp so a restarted process doesn’t reuse it.

**2. Duplicate worker IDs.** Two processes with the same worker ID will produce duplicates. Leases with fencing (the lease must be held before generating, and the process stops if renewal fails) prevent it. This is the most common real-world bug in Snowflake setups.

**3. Ordering guarantees.** Snowflake IDs are ordered per worker and only *roughly* ordered across workers (within clock skew, typically milliseconds). Good enough for “newest first” feeds, not for strict global ordering such as a ledger. If you need a strict order, use a single sequencer per scope (per conversation, per account).

**4. Exposing IDs publicly.** Time-ordered IDs reveal creation time and roughly how many IDs you generate. For public URLs, either use random IDs (UUIDv4, random base62), or keep a separate public ID, or encrypt the internal ID (format-preserving encryption, or a Hashids-style encoding, which is obfuscation, not security).

**5. Database impact.** Random UUIDv4 primary keys cause page splits and poor cache locality in B-tree indexes. Time-ordered IDs (Snowflake, UUIDv7, ULID) append near the end of the index, which is much friendlier. In Postgres, store UUIDs in the native `uuid` type, not as text.

## Scaling, failures and trade-offs

Local generation scales linearly with the number of processes and has no runtime dependency, which is why it beats any central ID service for throughput and availability.

| Concern | Approach |
| --- | --- |
| Throughput | \~4M IDs/s per worker; add workers for more |
| Coordinator outage | Running workers keep their leases for a while; only new instances can’t start |
| Running out of worker IDs | 1,024 is usually plenty; reclaim on lease expiry; shrink sequence bits if more workers are needed |
| Epoch overflow | Pick a recent custom epoch; 41 bits lasts \~69 years from it |
| Multi-region | Embed a region or datacentre ID in the worker bits so regions never collide |
| JavaScript clients | 64-bit integers exceed JS’s safe integer range (2^53); send IDs as strings in JSON |

**Decision guide**

- Need 64-bit, sortable, high throughput → Snowflake-style.
- Want zero coordination and 128 bits is fine → UUIDv7.
- Public, unguessable identifier → random (UUIDv4 or random base62), possibly alongside an internal ID.
- Small system with one database → auto-increment is perfectly fine; don’t over-engineer.

## Interview tips and follow-ups

Start by asking which properties matter (size, ordering, guessability), lay out the options table, and pick one with a reason. Then show you understand the failure modes: clock skew and duplicate worker IDs.

**Likely follow-ups**

- [ ] Draw the Snowflake bit layout and explain each field’s size.
- [ ] What happens if the clock moves backwards by 5 seconds?
- [ ] How do you assign worker IDs in an autoscaling Kubernetes cluster?
- [ ] Why not just use UUIDv4 everywhere?
- [ ] Can you sort Snowflake IDs from different machines into exact creation order?
- [ ] How would you generate short, unguessable public IDs for URLs?

**Common mistakes:** a central database sequence for a high-throughput system; ignoring clock skew; hard-coding worker IDs in an autoscaled fleet; sending 64-bit IDs to JavaScript as numbers.

**Related docs:** Interview 1 (URL shortener), Interview 16 (Sharding), Masterclass 1 (Databases).
