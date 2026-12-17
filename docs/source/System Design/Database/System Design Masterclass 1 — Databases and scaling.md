# System Design Masterclass 1 — Databases and scaling

Dec 17, 2026 · @Ashish Dongol

Source Document for the Databases Module (System Design → Databases). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: The Database Scaling Ladder (mental model, vertical vs horizontal), Indexes, Queries and Connection Pools, Caching and Read Replicas, Partitioning and Sharding, Consistency and Choosing a Store, and Transactions Across Services (with the interview playbook). The personal-story prompt at the end stays out of the site.

## The mental model: why the database breaks first

Application servers are stateless, so you scale them by adding copies behind a load balancer. The database is stateful: every copy has to agree on the same data. That is why it is almost always the first real bottleneck, and why most of system design is about protecting it.

A database hits one of four limits as load grows:

| Limit | Symptom | First fix |
| --- | --- | --- |
| CPU | Slow queries, high load average | Indexes, query tuning, caching |
| Memory | Working set no longer fits in RAM, cache hit ratio drops | Bigger instance, cache layer |
| Disk I/O | High IOPS, write latency climbs | Faster storage (gp3/io2), batching, partitioning |
| Connections | “too many connections”, threads waiting | Connection pooling (PgBouncer, RDS Proxy) |

**The scaling ladder.** Climb it in order. Each step costs more complexity than the last, so never jump ahead without evidence.

1. Fix queries and add the right indexes.
2. Add connection pooling.
3. Scale vertically (bigger instance).
4. Add a cache in front of hot reads.
5. Add read replicas for read-heavy traffic.
6. Partition large tables inside one database.
7. Split by domain (each service owns its own database).
8. Shard horizontally across many database nodes.

**Read-heavy vs write-heavy.** Ask this before anything else. Most consumer apps read 10 to 100 times more than they write, so caching and replicas solve a lot. Write-heavy systems (logging, IoT, payments ledgers) can’t hide behind a cache and push you toward partitioning, sharding or write-optimised stores sooner.

**Back-of-envelope numbers worth knowing.** A well-tuned single Postgres or MySQL node on modern hardware commonly handles thousands to low tens of thousands of simple queries per second. A RAM read is around 100 ns, an SSD read around 100 µs, and a cross-region round trip 50 to 150 ms. Use these as rough orders of magnitude in interviews, not as benchmarks.

*Diagram: Each layer shields the database: cache, pooler, router, shards (scaled data tier · cache, pooler, router, two replicated shards)*

The cache absorbs hot reads, the pooler caps connections, the router picks a shard, and each shard’s primary takes writes while its replica serves reads.

## Vertical vs horizontal scaling

Scale vertically first. It changes no code, and one big node avoids every distributed-systems problem. Go horizontal only when one machine can’t keep up, or when you need fault tolerance across machines.

|  | Vertical (scale up) | Horizontal (scale out) |
| --- | --- | --- |
| What | Bigger CPU, RAM, faster disk | More nodes sharing the load |
| Code changes | None | Routing, replication, sometimes the data model |
| Ceiling | Largest instance available (for example db.r7i.48xlarge) | Practically unlimited |
| Failure | Single point of failure unless you add a standby | Survives node loss |
| Cost curve | Gets expensive fast at the top end | Roughly linear, but more people and ops time |
| Consistency | Trivial: one copy | Hard: copies must agree |

**Horizontal comes in two flavours, and interviewers check you know the difference:**

- **Replication** copies the *same* data to several nodes. It scales reads and availability, not writes.
- **Sharding** splits *different* data across nodes. It scales writes and storage, at the cost of cross-shard queries.

Most real systems use both: each shard is itself a primary with replicas.

**Managed options that blur the line.** Aurora separates compute from a distributed storage layer, so up to 15 replicas share one storage volume. DynamoDB, Spanner, CockroachDB and Cassandra shard for you. These are good answers in an interview, as long as you can still explain what they do underneath.

## Indexing and query optimisation

The cheapest scaling win is a missing index. A query that scans 10 million rows can drop from seconds to milliseconds with one index, and no extra hardware.

**How a B-tree index works.** It is a sorted, balanced tree of keys pointing to rows. A lookup costs O(log n) instead of O(n). Range queries work because the leaves are sorted and linked. Most relational indexes (Postgres, MySQL InnoDB) are B-trees.

**Index types to know**

| Type | Good for | Example |
| --- | --- | --- |
| B-tree | Equality, ranges, sorting | `WHERE created_at > ?` |
| Hash | Exact equality only | Key lookups |
| Composite | Filters on several columns | `(tenant_id, status, created_at)` |
| Covering | Answering a query from the index alone | `INCLUDE (total)` in Postgres |
| Partial | Indexing a hot subset | `WHERE status = 'OPEN'` |
| GIN / inverted | Arrays, JSONB, full-text | Tags, search |
| LSM-tree (storage engine) | Very high write throughput | Cassandra, RocksDB |

**The leftmost-prefix rule.** A composite index on `(a, b, c)` helps queries filtering on `a`, `a,b` or `a,b,c`. It does not help a query filtering only on `b`. Put equality columns first and the range or sort column last.

**Indexes are not free.** Every insert and update must also update every index. Too many indexes slow writes and use memory. Index for your real query patterns, then drop the unused ones.

**Query optimisation workflow**

1. Find slow queries: `pg_stat_statements`, MySQL slow query log, or RDS Performance Insights.
2. Run `EXPLAIN ANALYZE` and look for sequential scans on big tables, bad row estimates and nested loops over large sets.
3. Add or reshape an index, then measure again.
4. Rewrite the query when an index can’t help: avoid `SELECT *`, avoid functions on indexed columns, replace `OFFSET` pagination with keyset pagination.

**The N+1 problem.** An ORM loads 100 orders, then fires 100 more queries for each order’s customer. In Spring Data JPA, fix it with `JOIN FETCH`, `@EntityGraph` or batch fetching. In Node with Prisma, use `include`. This is one of the most common real-world database problems, and a good story to tell in an interview.

```sql
-- Keyset pagination: stays fast on page 10,000
SELECT id, created_at, total
FROM orders
WHERE tenant_id = $1 AND (created_at, id) < ($2, $3)
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

## Connection pooling

Opening a database connection is expensive, so reuse them. In Postgres every connection is a separate OS process using several MB of RAM, and performance usually degrades well before `max_connections` is reached.

**The scaling trap.** 50 app pods × a pool of 20 connections each = 1,000 connections. That is more than many databases handle well. Autoscaling the app tier can take down the database without a single slow query.

**Two layers of pooling**

| Layer | Tool | What it does |
| --- | --- | --- |
| In the app | HikariCP (Spring Boot default), `pg` Pool, Prisma pool | Reuses connections inside one process |
| In front of the DB | PgBouncer, RDS Proxy, ProxySQL | Multiplexes many client connections onto a few server connections |

**PgBouncer modes.** Session mode gives each client a server connection for the whole session. Transaction mode lends a server connection only for the length of a transaction, which gives the biggest win. Transaction mode breaks session features such as session-level prepared statements and advisory locks, so check your driver.

**Sizing rule of thumb.** A good starting point for pool size is a small multiple of the database’s CPU cores, then tune with load tests. A bigger pool is not faster: past a point, connections fight over CPU and locks. Watch pool wait time and active connections.

**Serverless note.** Lambda functions can open thousands of connections during a burst. Put RDS Proxy (or a data API) in between.

## Caching in front of the database

A cache takes repeat reads off the database. If 90% of reads hit Redis, the database sees one tenth of the read load. Caching is the highest-leverage move for read-heavy systems, and also the easiest place to introduce stale-data bugs.

**Where caches live:** browser and CDN (CloudFront) → API gateway → in-process (Caffeine in Java, an LRU map in Node) → distributed cache (Redis, Memcached, ElastiCache) → the database’s own buffer pool.

**Caching patterns**

| Pattern | How it works | Trade-off |
| --- | --- | --- |
| Cache-aside (lazy loading) | App reads the cache; on a miss it reads the DB and fills the cache | Most common. The first read is slow and data can be stale |
| Read-through | The cache library loads from the DB on a miss | Cleaner code, same staleness |
| Write-through | Write to cache and DB together | Cache always fresh, slower writes |
| Write-behind (write-back) | Write to cache, flush to DB later | Fast writes, risk of losing data |
| Write-around | Write only to DB; cache fills on read | Avoids caching data nobody reads |

**Invalidation, the hard part.** Pick one strategy and be explicit:

- **TTL:** simple. Data is at most N seconds stale.
- **Delete on write:** update the DB, then delete the cache key. Delete rather than update, so two concurrent writers can’t leave an old value in the cache.
- **Change data capture:** stream DB changes (Debezium, DynamoDB Streams) to invalidate keys. The most reliable option at scale.

**Failure modes interviewers love**

- **Cache stampede (thundering herd):** a hot key expires and 10,000 requests hit the DB at once. Fix with a per-key lock (single flight), early probabilistic refresh, or serving stale while one request refreshes.
- **Cache penetration:** requests for keys that don’t exist always miss. Cache the “not found” result briefly, or use a Bloom filter.
- **Hot key:** one key (a celebrity profile) overloads one Redis node. Replicate the key, add a local in-process cache, or split the key.
- **Cold start:** after a cache flush the DB takes full load. Warm the cache before shifting traffic.

```java
// Cache-aside in Spring Boot
@Cacheable(value = "products", key = "#id")
public Product getProduct(Long id) { return repo.findById(id).orElseThrow(); }

@CacheEvict(value = "products", key = "#p.id")
public Product update(Product p) { return repo.save(p); }
```

## Replication and read replicas

Replication keeps copies of the same data on several nodes. It buys read throughput and survival when a node dies. It does not increase write capacity, because every write still lands on every copy.

**Topologies**

| Topology | How it works | Used by | Main risk |
| --- | --- | --- | --- |
| Single leader (primary–replica) | All writes go to one primary; replicas copy its log | Postgres, MySQL, RDS, Aurora | Primary is a write bottleneck and needs failover |
| Multi-leader | Several nodes accept writes and sync with each other | Multi-region setups, offline-first apps | Write conflicts need resolving |
| Leaderless | Client writes to and reads from several nodes; quorums decide | Cassandra, DynamoDB-style stores | Tunable but subtle consistency |

**Synchronous vs asynchronous**

- **Synchronous:** the primary waits for a replica to confirm. No data loss on failover, but higher write latency, and writes stall if the replica is slow.
- **Asynchronous:** the primary confirms immediately. Fast, but replicas lag, and you can lose the last few writes on failover.
- **Semi-synchronous:** wait for at least one replica. The common middle ground (RDS Multi-AZ standby is synchronous; read replicas are asynchronous).

**Replication lag and its bugs.** A user updates their profile, the page reloads from a replica that hasn’t caught up, and the old name appears. Know these fixes:

- **Read-your-writes:** route a user’s reads to the primary for a few seconds after they write, or track the write’s log position and read from a replica that has reached it.
- **Monotonic reads:** pin a user to one replica so they never see time go backwards.
- **Critical reads on the primary:** balances, inventory, anything checked before a write.

**Quorums in leaderless systems.** With N replicas, a write waits for W acknowledgements and a read queries R nodes. If W + R > N, every read overlaps at least one node with the latest write. N=3, W=2, R=2 is the classic setting.

**Routing reads in Spring Boot.** Use `AbstractRoutingDataSource` to send `@Transactional(readOnly = true)` methods to a replica pool, or use the Aurora reader endpoint.

## Partitioning and sharding

Sharding splits data across many databases so each holds only a slice. It is the only way to scale writes and storage past one machine. It is also the most expensive step on the ladder, so delay it until the numbers force you.

**Partitioning vs sharding.** Partitioning splits a table into pieces *inside one database* (Postgres declarative partitioning by month, for example). It makes old-data deletion and index maintenance cheap. Sharding puts those pieces on *different machines*.

**Vertical vs horizontal splits**

- **Vertical (functional) split:** move whole tables or domains to their own databases, such as users, orders and payments. This is what microservices do. Always try it before horizontal sharding.
- **Horizontal split:** the same table’s rows are spread across shards by a shard key.

**Sharding strategies**

| Strategy | How rows are placed | Good | Bad |
| --- | --- | --- | --- |
| Range | `user_id 1–1M` → shard 1, and so on | Range scans are cheap | Hot spots (all new rows land on the last shard) |
| Hash | `hash(key) mod N` | Even spread | Changing N moves almost every row |
| Consistent hashing | Keys and nodes on a hash ring, with virtual nodes | Adding a node moves about 1/N of keys | More complex routing |
| Directory / lookup | A table maps key → shard | Total flexibility, easy moves | The directory is a dependency and must be fast and available |
| Geo | By region or tenant location | Low latency, data residency rules | Uneven region sizes |

**Choosing a shard key: the decision that matters most**

- High cardinality, so the data can spread out.
- Even distribution of both data *and* traffic.
- Matches your most common query, so most queries hit one shard. For a multi-tenant SaaS, `tenant_id` is usually the answer.
- Immutable. Changing a row’s shard key means moving the row.
- Avoid monotonically increasing keys (timestamps, auto-increment IDs) with range sharding.

**What sharding costs you**

- **Cross-shard queries:** joins and aggregates fan out to every shard (scatter–gather) and are slow. Denormalise, or feed a separate analytics store.
- **Cross-shard transactions:** need sagas or two-phase commit (see the transactions section).
- **Global unique IDs:** auto-increment stops working. Use UUIDv7, ULID or Snowflake-style IDs (timestamp + machine ID + sequence), which also sort by time.
- **Rebalancing:** moving data while serving traffic. Plan for many more logical shards than physical nodes, for example 1,024 logical shards on 8 servers, so you move whole logical shards instead of splitting.
- **Hot shards:** one huge tenant. Give big tenants dedicated shards, or add a suffix to spread a hot key.

**Tools that do it for you:** Vitess (MySQL, used by YouTube and Slack), Citus (Postgres), MongoDB sharded clusters, and natively distributed databases such as DynamoDB, Cassandra, CockroachDB and Spanner.

## Consistency models, CAP and PACELC

Once data lives on more than one node, you must decide how stale a read may be. State that choice for each kind of data in your design, not once for the whole system.

**CAP, stated correctly.** During a network partition (P), a distributed system must choose between consistency (C: every read sees the latest write, or errors) and availability (A: every request gets a non-error answer). Partitions will happen, so the real choice is CP or AP *while a partition is happening*. “CA” isn’t a real option for a distributed system.

- **CP examples:** HBase, ZooKeeper, etcd, Spanner, MongoDB with majority writes. They refuse some requests during a partition.
- **AP examples:** Cassandra, DynamoDB (default eventually consistent reads), Couchbase. They answer, possibly with stale data, and reconcile later.

**PACELC, the better framing.** If there’s a Partition, choose A or C; Else (normal operation), choose Latency or Consistency. This captures the everyday trade-off: even with no failure, waiting for replicas to agree costs milliseconds on every request.

**Consistency spectrum, strongest to weakest**

| Model | Guarantee | Example use |
| --- | --- | --- |
| Linearizable (strong) | Behaves like one copy; reads see the latest committed write | Bank balance, inventory, leader election |
| Sequential | Everyone sees operations in the same order | Replicated logs |
| Causal | Cause is seen before effect (a reply after its comment) | Comment threads, chat |
| Read-your-writes | You always see your own writes | Profile edits |
| Monotonic reads | You never see older data after newer | Feeds |
| Eventual | Replicas converge if writes stop | Like counts, view counts, recommendations |

**ACID vs BASE.** ACID (Atomicity, Consistency, Isolation, Durability) is the relational promise inside one database. BASE (Basically Available, Soft state, Eventually consistent) describes many NoSQL systems. Note that the C in ACID (constraints hold) is different from the C in CAP (all replicas agree).

**Isolation levels, a common interview follow-up**

| Level | Prevents | Still allows |
| --- | --- | --- |
| Read committed (Postgres default) | Dirty reads | Non-repeatable reads, lost updates |
| Repeatable read (MySQL InnoDB default) | Non-repeatable reads | Write skew |
| Serializable | Everything | Nothing, but costs throughput and causes retries |

For counters and stock levels, use an atomic update (`UPDATE ... SET stock = stock - 1 WHERE stock > 0`), optimistic locking (a `@Version` column in JPA) or `SELECT ... FOR UPDATE`.

## Choosing a database: SQL vs NoSQL

Default to a relational database such as Postgres. Pick something else only when you can name the access pattern or scale it can’t serve. “NoSQL scales better” is not an argument. “We need 200k writes per second keyed by device ID, with no joins” is.

| Family | Examples | Model | Pick it when | Avoid when |
| --- | --- | --- | --- | --- |
| Relational | Postgres, MySQL, Aurora | Tables, joins, ACID | Relationships, transactions, ad-hoc queries | Massive write scale with simple access |
| Key–value | DynamoDB, Redis | Key → value | Known access by key, huge scale, sessions, carts | You need ad-hoc queries or joins |
| Document | MongoDB, DynamoDB, Firestore | JSON documents | Flexible schema, data read as one aggregate | Many-to-many relationships |
| Wide-column | Cassandra, ScyllaDB, Bigtable | Partition key + clustering columns | Write-heavy time series, messages, IoT | Needing strong consistency or joins |
| Graph | Neo4j, Neptune | Nodes and edges | Deep relationship traversal (fraud rings, social graphs) | Simple CRUD |
| Search | Elasticsearch, OpenSearch | Inverted index | Full-text search, faceting, logs | Being the source of truth |
| Time series | TimescaleDB, InfluxDB, Timestream | Time-ordered points | Metrics, sensor data, downsampling | General OLTP |
| Analytical (OLAP) | Redshift, BigQuery, Snowflake, ClickHouse | Columnar | Aggregates over billions of rows | Low-latency single-row writes |

**Polyglot persistence.** Real systems combine stores. A typical e-commerce design uses Postgres as the source of truth for orders, Redis for sessions and carts, OpenSearch for product search, and S3 plus Redshift for analytics. CDC or events keep the copies in sync.

**DynamoDB design in one paragraph.** Design for access patterns first, not entities. Choose a partition key with high cardinality. Use a sort key for ranges. Use GSIs for secondary access patterns. Single-table design stores several entity types under shared keys so one query returns a whole aggregate. Hot partitions are the main failure mode, though adaptive capacity softens them.

**OLTP vs OLAP.** Never run heavy analytics on your production primary. Replicate to a warehouse (ETL or CDC into Redshift or Snowflake) so reports can’t slow checkout.

## Transactions across services and shards

Once data spans several databases, one ACID transaction can’t cover it. You have three tools, and in practice the answer is usually a saga plus the outbox pattern.

**Two-phase commit (2PC).** A coordinator asks every participant to *prepare*, then tells all of them to *commit*. It gives atomicity, but participants hold locks while they wait, and a coordinator crash can leave them blocked. It is fine inside one database cluster (Spanner, CockroachDB do a version of it internally) and is avoided between microservices.

**Sagas.** Split the business transaction into local transactions. Each step has a *compensating action* that undoes it. Example: reserve stock → charge card → create shipment. If the shipment fails, refund the card and release the stock.

| Style | How | Good | Bad |
| --- | --- | --- | --- |
| Choreography | Each service reacts to the previous service’s event | No central brain, loosely coupled | Hard to see and debug the whole flow |
| Orchestration | A coordinator (AWS Step Functions, Temporal, Camunda) tells each service what to do | Flow is explicit and observable | The orchestrator is another component to run |

Sagas give eventual consistency, not isolation. Other requests can see the half-finished state, so design for it with states such as `PENDING_PAYMENT`.

**The dual-write problem.** Code that saves to the database and then publishes to Kafka has a gap. If it crashes in between, the DB and the event stream disagree forever.

**The transactional outbox fixes it.** In the same local transaction as the business change, insert the event into an `outbox` table. A separate relay (a poller, or CDC with Debezium) reads the outbox and publishes to the broker. Consumers must be idempotent, because the relay may publish twice.

```sql
BEGIN;
  UPDATE orders SET status = 'PAID' WHERE id = 42;
  INSERT INTO outbox (aggregate_id, type, payload)
  VALUES (42, 'OrderPaid', '{"orderId":42,"amount":99.50}');
COMMIT;
-- Debezium tails the WAL and publishes OrderPaid to Kafka
```

**Related patterns:** CQRS (a write model in Postgres and read models built from events in Elasticsearch or Redis) and event sourcing (store the events as the source of truth and rebuild state from them). Both are covered in the events masterclass.

## Interview playbook and cheat sheet

In an interview, walk the scaling ladder out loud and justify each step with a number. The interviewer is grading your reasoning, not the size of the system you draw.

**A five-step script for the database part of any design**

1. **Estimate:** daily active users → requests per second → read:write ratio → data size per year.
2. **Model the data:** the main entities, the top three queries, which need strong consistency.
3. **Pick the store:** relational by default; justify anything else by access pattern.
4. **Scale reads:** indexes → cache (say the invalidation strategy) → replicas (say how you handle lag).
5. **Scale writes:** partitioning → sharding (name the shard key and why) → async writes through a queue.

**Questions to practise**

- [ ] Design the database for a URL shortener handling 100M new links a month.
- [ ] Your Postgres primary is at 90% CPU. Walk through what you check, in order.
- [ ] How would you shard a multi-tenant SaaS where one tenant is 40% of all traffic?
- [ ] A user updates their address and still sees the old one. Why, and how do you fix it?
- [ ] Place an order across inventory, payment and shipping services without 2PC.
- [ ] When would you pick DynamoDB over Aurora? When not?
- [ ] How do you add a column to a 2-billion-row table with no downtime?

**Zero-downtime schema changes (the last question).** Use expand and contract. Add the new nullable column, deploy code that writes both, backfill in small batches, switch reads, then drop the old column in a later release. Tools: Flyway or Liquibase for migrations, gh-ost or pt-online-schema-change for MySQL.

**Cheat sheet**

| Problem | Reach for |
| --- | --- |
| Slow query | `EXPLAIN ANALYZE`, composite or covering index |
| Too many connections | HikariCP sizing, PgBouncer, RDS Proxy |
| Read-heavy load | Redis cache-aside + read replicas |
| Stale reads after a write | Read-your-writes routing to the primary |
| Write-heavy load | Batching, queue buffering, partitioning, sharding |
| Huge table, old data | Time-based partitioning, archive to S3 |
| Cross-service consistency | Saga + transactional outbox |
| Unique IDs across shards | UUIDv7, ULID, Snowflake IDs |
| Analytics slowing production | CDC to a warehouse |
| Hot key or hot shard | Local cache, key splitting, a dedicated shard |

**A story from your own experience.** If you’ve hit an N+1 query, a missing index or a connection pool limit at Cedar Gate, tell it with numbers: the symptom, how you found it, the fix and the before/after latency. Only use incidents you can defend in detail.
