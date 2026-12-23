# Scaling masterclass

Dec 17, 2026 · @Ashish Dongol

Source Document for the Scaling Module (System Design → Scaling). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Scaling Fundamentals (core vocabulary, vertical vs horizontal), Stateless Services, Scaling the Database (the ladder and the database), Caching and Async Work, and Autoscaling and Capacity Planning (with the interview playbook). The Caching Module covers caching in depth.

## Core vocabulary

A system is scalable when adding resources raises its capacity roughly in proportion, while latency and cost per request stay acceptable. Performance and scalability are different problems. Performance is how fast one request is. Scalability is whether the system stays fast as requests multiply.

| Term | What it means | Why it matters |
| --- | --- | --- |
| Throughput | Work completed per second (RPS, QPS, messages per second) | Capacity planning starts here |
| Latency | Time for one request, measured as percentiles: p50, p95, p99 | Averages hide pain. With 50 backend calls per page, about 4 in 10 page loads hit a backend’s p99 (1 − 0.99⁵⁰ ≈ 40%); at 300 calls it is 19 in 20. |
| Load parameters | What actually grows: requests per second, read/write ratio, active users, fan-out, data size | You can’t scale “the system”, only a specific bottleneck |
| Bottleneck | The first resource to saturate: CPU, memory, disk IOPS, network, connections, locks | Scaling anything else does nothing |
| Utilisation | How busy a resource is | Queueing latency climbs steeply past about 70–80% utilisation |
| Elasticity | Adding and removing capacity automatically as load changes | Separates scalable from cost-efficient |

**The method, always:** measure, find the bottleneck, fix that one bottleneck, measure again. Scaling is a loop, not a design you finish once. The four golden signals (latency, traffic, errors, saturation) tell you where to look.

## Vertical vs horizontal scaling

Vertical scaling (scale up) means a bigger machine. Horizontal scaling (scale out) means more machines. Start vertical because it’s simple, and move horizontal when you hit the ceiling, need fault tolerance, or the cost curve turns against you.

|  | Vertical (scale up) | Horizontal (scale out) |
| --- | --- | --- |
| How | Bigger EC2 or RDS instance: more vCPU, RAM, IOPS | More instances behind a load balancer, or more shards |
| Code changes | None | The app must be stateless, and data must be partitioned or replicated |
| Ceiling | The largest instance type available | Practically unlimited for stateless tiers |
| Fault tolerance | One box is one point of failure | Losing one node removes 1/N of capacity |
| Cost curve | Gets steeper toward the largest sizes | Roughly linear, plus coordination overhead |
| Downtime to resize | Usually a restart or failover | None. Add nodes live. |
| Best for | Databases before sharding, quick relief, licence-bound software | Web and API tiers, workers, caches, anything stateless |

**When “just get a bigger instance” is right:** the bottleneck is clearly CPU or memory on one box, you’re far from the largest instance size, and you need relief this week. **When it’s wrong:** the bottleneck is elsewhere (a database, a lock, a downstream API), you already have a single point of failure you need to remove, or load is spiky and you’d pay for peak capacity all day.

## Stateless services

An app tier scales horizontally only if any instance can serve any request. That means no user state lives in an instance’s memory or on its local disk.

**State that usually hides in the app tier, and where to move it**

| State | Symptom when you add a second instance | Move it to |
| --- | --- | --- |
| HTTP sessions (Spring `HttpSession`, Express sessions) | Users get logged out at random as the load balancer alternates | A JWT signed with a key the instances share, or Redis or ElastiCache through Spring Session or connect-redis |
| Shopping carts and wizard progress | Items disappear between requests | A database or Redis, keyed by user ID |
| Uploaded files on local disk | Files show up on one instance only | S3, with presigned URLs for direct upload |
| In-memory caches | Each instance has its own stale copy, and hit rates drop | A shared cache (Redis), or accept per-node caches with short TTLs |
| Scheduled jobs (`@Scheduled`, cron) | The job runs N times | A single scheduler (EventBridge Scheduler), or a distributed lock such as ShedLock |
| WebSocket connections | Messages miss users connected to other nodes | Pub/sub fan-out (Redis pub/sub, API Gateway WebSockets) |

**Sticky sessions** (load balancer affinity) are a stopgap, not a fix. They spread load unevenly, lose sessions when a node dies, and fight autoscaling. Use them only to buy time.

## The scaling ladder

Most systems grow through the same steps. Take each step only when measurements show the current step’s bottleneck.

*Diagram: Climb one step at a time, only when a bottleneck forces it (scaling ladder · 6 steps and their triggers)*

Skipping steps is the classic over-engineering mistake. A product at 50 requests per second doesn’t need sharding, but it does need stateless instances and a managed database from day one.

## Scaling the database

The database is almost always the hardest tier to scale, because it holds state. Use the cheapest technique that removes the bottleneck, in this order.

1. **Fix the queries first.** Add the missing index, remove N+1 queries (JPA `@EntityGraph`, batch fetching), paginate with keysets instead of `OFFSET` (an `OFFSET` query still reads every row it skips, then throws them away; a keyset query starts after the last id the client saw), and run `EXPLAIN ANALYZE`. This often buys 10x for free.
2. **Pool connections.** Postgres connections are expensive. Ten app instances with 50 connections each will exhaust a mid-sized RDS instance. Use HikariCP sized sensibly, plus RDS Proxy or PgBouncer.
3. **Cache reads** (next section).
4. **Add read replicas** for read-heavy load. Replication is asynchronous, so expect lag. Send read-your-writes paths to the primary.
5. **Scale up the primary.** Writes still go to one node.
6. **Partition functionally.** Give each service its own database (orders, users, catalogue).
7. **Shard horizontally.** Split one table across many databases by a shard key.

**Choosing a shard key**

| Strategy | How it works | Good at | Watch out for |
| --- | --- | --- | --- |
| Hash of key | `hash(user_id) % N`, or consistent hashing | Spreading load evenly | Range queries hit every shard. Re-sharding moves data unless you use consistent hashing. |
| Range | `A–F` on shard 1, `G–M` on shard 2, or by date | Range scans, time-series data | Hot spots: every new write lands on the latest range |
| Directory or lookup | A table maps each key to its shard | Flexible moves, tenant isolation | The lookup service becomes a dependency |
| Geographic | EU users in eu-west, AU users in ap-southeast-2 | Data residency, latency | Users who move or travel |

**Hot keys** are the classic sharding failure: one celebrity, one viral post or one large tenant overloads a single shard. Fixes include splitting the key (`post:123#0`–`#9`), caching it aggressively, or giving it a dedicated shard. Cross-shard joins and transactions become your problem, so design access patterns before you choose the key.

## Caching

A cache trades freshness for speed and load. A 90% hit rate cuts database reads by 10x. The hard parts are invalidation and what happens when the cache misses all at once.

| Pattern | How it works | Use when | Risk |
| --- | --- | --- | --- |
| Cache-aside (lazy loading) | The app checks the cache. On a miss it reads the DB and fills the cache. | The default for read-heavy data | Stale until TTL expires or the entry is deleted. The first request after a miss is slow. |
| Read-through | The cache loads from the DB itself on a miss | You want loading logic in one place | Same staleness as cache-aside |
| Write-through | Writes go to the cache and the DB synchronously | Data that’s read immediately after being written | Slower writes. Rarely-read data fills the cache. |
| Write-behind (write-back) | Writes go to the cache and are flushed to the DB asynchronously | Very high write rates, such as counters | Data loss if the cache dies before flushing |

**Layers, from closest to the user outward:** browser cache, then CDN, then API gateway or reverse proxy, then in-process cache (Caffeine), then a distributed cache (Redis), then the database’s own buffer pool.

**Failure modes to name in interviews**

- **Cache stampede (thundering herd):** a hot key expires and 1,000 requests hit the database together. Fix it with request coalescing (one loader, the rest wait), early probabilistic refresh, or a lock per key.
- **Cache penetration:** requests for keys that don’t exist always miss. Cache the negative result briefly, or use a Bloom filter.
- **Avalanche:** many keys expire at the same moment. Add random jitter to TTLs.
- **Invalidation races:** if you update the DB and then delete the cache entry, a concurrent read can put the old value back. Short TTLs, versioned keys, or change data capture (CDC) for invalidation limit the damage.

## Asynchronous work

Anything the user doesn’t need to wait for should leave the request path. Queues turn a spike into a backlog: the API stays fast, and workers drain the backlog at the rate the database can handle.

**What to move off the request path:** sending emails and notifications, generating PDFs and resizing images, calling slow third parties, fanning out to followers, writing analytics events, and recalculating aggregates.

| Tool | Model | Pick it for |
| --- | --- | --- |
| SQS | Queue: each message goes to one consumer | Background jobs, smoothing spikes. Standard queues are at-least-once; FIFO queues add ordering. |
| SNS, EventBridge | Pub/sub: each message goes to many subscribers | Fanning out events to several services |
| Kafka, Kinesis | Log: consumers read at their own offset and can replay | High-volume event streams, ordering per partition, replay |
| RabbitMQ | Broker with routing | Complex routing rules, request/reply |

**Rules that keep async systems correct**

- **Make consumers idempotent.** Most queues deliver at least once, so the same message can arrive twice. Use an idempotency key or a processed-ID table, or design operations that are safe to repeat.
- **Apply backpressure.** Limit how fast workers consume (concurrency, batch size) so a backlog doesn’t overload the database. Autoscale workers on queue depth or the age of the oldest message.
- **Route poison messages to a dead-letter queue (DLQ)**, and alert on it, so one bad message doesn’t block the rest.
- **Use the outbox pattern** when you need to update the DB and publish an event together. Write the event to an outbox table in the same transaction, and have a relay (or CDC) publish it.

## Autoscaling and capacity planning

Autoscaling adds capacity when a metric crosses a target and removes it when load drops. It only works if instances are stateless, start fast, and the bottleneck is the tier being scaled.

| Policy type | How it works | Good for |
| --- | --- | --- |
| Target tracking | Keep a metric near a target, such as average CPU at 50% or 1,000 requests per target | Most web tiers, and the simplest option |
| Step scaling | Add N instances when a metric crosses each threshold | Spiky load that needs big jumps |
| Scheduled | Scale at known times, such as 8 am weekdays | Predictable daily or weekly peaks |
| Predictive | Forecasts from historical patterns | Repeating cycles longer than instance warm-up |
| Queue-based | Scale workers on queue depth divided by per-worker throughput | Async workers |

**Practical tips:** scale out fast and scale in slowly, with cooldowns, to avoid flapping. Allow for warm-up time, since JVMs need JIT and connection pools need to fill. Keep minimum capacity across at least two availability zones. Remember the database doesn’t autoscale with the app tier.

**Little’s law** links concurrency, throughput and latency, and it’s the most useful formula for sizing:

```latex
L = \lambda \times W
```

L is the number of requests in flight, λ is the arrival rate, and W is the time each request spends in the system.

**Worked example:** 2,000 requests per second, each taking 150 ms, means 2,000 × 0.15 = 300 requests in flight. If one Spring Boot instance handles about 50 concurrent requests comfortably, you need 6 instances at peak. Run 9, three in each of three zones. That keeps utilisation near 70%, and losing a zone still leaves the 6 you need. With 8, losing a zone can leave you with 5.

**Back-of-envelope numbers worth knowing:** 1 million requests a day averages about 12 per second (peak is often 2–5x that). A day has about 86,400 seconds. Reading memory takes nanoseconds, an SSD read about 100 µs, a round trip within one Region under 1 ms, and a round trip from Melbourne to US East about 200 ms.

## Interview playbook and self-check

**Answering “how would you scale this?”**

1. Ask for the numbers: daily active users, requests per second, read/write ratio, data size, latency target.
2. Estimate the load with back-of-envelope maths and say the result out loud.
3. Find the first bottleneck. It’s usually the database, not the app tier.
4. Climb the ladder one step at a time, giving the trigger for each step (“once reads pass X, add a cache”).
5. State the trade-offs: consistency (see the CAP doc), cost, and operational complexity.

**Traps:** sharding on day one, caching without an invalidation plan, autoscaling the app tier while the database is the bottleneck, quoting averages instead of p99, and forgetting connection limits.

- 1\. Your API times out at peak. App CPU is at 20% and RDS CPU is at 95%. What do you do, in order?

  Adding app instances won’t help, because the database is the bottleneck. In order: find the slow queries (Performance Insights, `pg_stat_statements`) and fix indexes and N+1 queries. Check connection counts and add pooling or RDS Proxy. Cache hot reads. Move read traffic to replicas. Scale the instance up. Shard only after all of that.
- 2\. You add a second instance and users get logged out at random. Why, and what are two fixes?

  Sessions live in each instance’s memory, so a request that lands on the other instance finds no session. Fix it by externalising sessions to Redis (Spring Session), or by moving to stateless JWTs. Sticky sessions only hide the problem.
- 3\. 5,000 requests per second at 200 ms each. How many requests are in flight, and how many instances do you need if each handles 100 concurrent requests?

  By Little’s law, L = 5,000 × 0.2 = 1,000 in flight, so at least 10 instances. Add headroom for about 70% utilisation and losing an availability zone, so run about 15 across three AZs.
- 4\. You shard orders by `created_at` month. What goes wrong?

  Every new write lands on the current month’s shard, so one shard is hot and the rest sit idle. Querying a customer’s history also hits every shard. A better key is a hash of `customer_id`, which spreads writes and keeps each customer’s orders together.
- 5\. A cached product page expires and the database spikes to 100% CPU for 10 seconds. Name the problem and two fixes.

  This is a cache stampede. Fix it with request coalescing (a lock per key, or a single loader), refreshing early before the TTL expires, or serving stale data while one request revalidates.
