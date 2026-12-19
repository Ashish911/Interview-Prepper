# System Design Interview 16 — Sharding

Dec 18, 2026 · @Ashish Dongol

Source Document for the Sharding Topic (System Design → Design Interviews → Sharding). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## The scenario and requirements

This question is usually framed as: “Your single Postgres database is at its limits. Design how you’d shard it, and migrate without downtime.” Treat it as a real migration: prove sharding is needed, pick the key, design routing, then move the data safely.

**Example scenario.** A multi-tenant project-management SaaS (tenants are companies). One Postgres primary on the largest practical instance: 8 TB of data, growing 300 GB a month, 25k writes/s at peak with the primary’s CPU above 80%. Read replicas already absorb reads. Several enterprise tenants are much larger than the rest.

**First, check you’ve exhausted the cheaper options** (from Masterclass 1): query and index tuning, connection pooling, caching, read replicas, archiving old data, partitioning big tables, moving analytics to a warehouse, and splitting off whole domains (for example moving audit logs and notifications into their own stores). Only if writes or storage still exceed one node do you shard.

**Requirements for the sharded system**

- Most requests touch one shard (no fan-out for common paths).
- Can add capacity without another big migration.
- Zero downtime and no data loss during migration.
- Large tenants can’t overwhelm small ones.
- Cross-tenant admin and analytics queries still possible (slower is fine).

## Choosing the shard key

The shard key decides everything that follows. For multi-tenant SaaS the natural choice is `tenant_id`: almost every query is scoped to one tenant, so it stays on one shard with full SQL, joins and transactions.

**Evaluate candidate keys**

| Candidate | Single-shard queries? | Even spread? | Verdict |
| --- | --- | --- | --- |
| `tenant_id` | Yes, nearly all app queries | Uneven: huge tenants | Best, with special handling for big tenants |
| `project_id` | Only within a project; tenant-wide views fan out | Better | Breaks tenant dashboards and cross-project joins |
| `user_id` | No: shared data belongs to many users | Good | Poor fit for collaborative data |
| Row ID / hash of ID | No: every relationship crosses shards | Perfect | Destroys joins and transactions |
| `created_at` range | No, and all writes hit the newest shard | Terrible for writes | Only for time-series archives |

**Mapping keys to shards: use logical shards.** Don’t map tenants straight to physical databases. Instead:

1. Hash `tenant_id` into one of, say, 4,096 *logical* shards.
2. Keep a small mapping table: logical shard → physical database cluster (start with 8 clusters, \~512 logical shards each).
3. Adding capacity means moving whole logical shards to a new cluster, a metadata change plus a data copy, not a rehash of everything.

**Directory overrides for whales.** Keep an explicit directory entry for very large tenants that pins them to a dedicated cluster. A directory gives flexibility; hashing gives a sensible default. Many real systems combine both.

**Denormalise the key everywhere.** Every sharded table carries `tenant_id` and includes it in its primary key and indexes, so any row can be routed without a lookup.

## Routing architecture

Something has to turn “tenant 42” into “cluster 5”. Put that logic in one place, a routing library or proxy, so application code just says “run this for tenant 42”.

```mermaid
flowchart LR
    APP[App services] --> RT[Shard router\nlibrary or proxy]
    RT --> MAP[(Shard map\nlogical shard → cluster\n+ tenant overrides, cached)]
    RT --> C1[(Cluster 1\nprimary + replicas)]
    RT --> C2[(Cluster 2)]
    RT --> CN[(Cluster N)]
    RT --> WH[(Whale cluster\nbig tenants)]
    C1 & C2 & CN & WH -->|CDC| DW[(Warehouse\ncross-tenant analytics)]
    GT[(Global tables\nusers, plans, tenant directory)] --- APP
```

**Where routing lives**

| Option | Examples | Trade-off |
| --- | --- | --- |
| Application library | A data-access layer, `AbstractRoutingDataSource` in Spring | No extra hop; every service must use the library |
| Proxy | Vitess (MySQL), Citus coordinator (Postgres), ProxySQL rules | Transparent to apps; another tier to run |
| Distributed SQL | CockroachDB, YugabyteDB, Spanner, Aurora Limitless | Sharding built in; migration and cost considerations |

**Global data.** Tables that aren’t tenant-scoped (plans, feature flags, the tenant directory itself) live in a separate small global database, replicated and heavily cached. Avoid joining them with sharded tables in SQL; join in the application.

**Shard map caching.** Routers cache the map and refresh on change (watch etcd, poll, or push). During a move, the map must say where writes for a logical shard go at every moment; see the next section.

## Migrating and resharding without downtime

The same procedure works both for the first split (one database → many) and for later moves of a logical shard to a new cluster: copy, catch up, verify, switch, clean up.

**Step by step**

1. **Prepare the app.** Add `tenant_id` to every table and query; route all data access through the shard router (initially pointing everything at the old database). Ship this first, on its own.
2. **Bulk copy.** Snapshot the data for the logical shards being moved and load it into the target cluster.
3. **Catch up with CDC.** Stream changes since the snapshot (logical replication or Debezium) until the target lags only seconds behind.
4. **Verify.** Compare row counts and checksums per tenant; optionally shadow-read from the target and compare results.
5. **Cut over, one logical shard at a time.** Briefly block writes for that shard (seconds), let CDC drain to zero lag, flip the shard map to the new cluster, unblock. Reads follow the map. Alternatively, dual-write with careful ordering, which is harder to get right.
6. **Keep the old copy** read-only for a rollback window, with reverse replication if you need to fail back.
7. **Clean up** the moved data from the source.

**Why logical shards make this safe.** Each cut-over is small (one of 4,096 slices), takes seconds, and can be paused or reversed. Problems affect a few tenants, not everyone.

**Tooling.** Vitess and Citus automate much of this (resharding workflows, shard moves). Postgres logical replication, AWS DMS and Debezium are the usual building blocks for a custom approach.

## Hot spots, cross-shard queries and failures

**Hot spots**

- **Whale tenants:** pin them to dedicated clusters via directory overrides. If one tenant outgrows a whole cluster, shard *within* that tenant by a secondary key (such as `project_id`).
- **Uneven logical shards:** monitor load per logical shard and rebalance by moving shards between clusters.
- **Hot rows** (a counter everyone updates): sharding doesn’t help; use counter splitting or batching.

**Cross-shard operations**

| Need | Approach |
| --- | --- |
| Admin search across all tenants | Scatter–gather with limits, or a search index (OpenSearch) fed by CDC |
| Global reporting | Warehouse fed by CDC; never fan out analytics to OLTP shards |
| Unique constraints across shards (globally unique email) | A global table or a dedicated uniqueness service |
| Moving data between tenants (mergers) | Rare, offline workflow |
| Transactions across shards | Avoid by design; if unavoidable, saga or 2PC (Citus supports distributed transactions at a cost) |
| IDs | Globally unique IDs (Snowflake / UUIDv7), not per-shard sequences |

**Failure modes**

- One cluster fails → only its tenants are affected (smaller blast radius than one big DB). Each cluster has its own replicas and failover.
- Shard map service unavailable → routers keep using cached maps; block only shard moves.
- Schema migrations must run on every cluster: automate them, make them backward compatible (expand and contract), and track the schema version per cluster.

## Interview tips and follow-ups

Start by showing you’d avoid sharding until it’s necessary. Then make four decisions out loud: the shard key, logical vs physical shards, where routing lives, and the zero-downtime migration. The migration is where most candidates are vague, so be concrete.

**Likely follow-ups**

- [ ] Why `tenant_id` and not a hash of the row ID?
- [ ] One tenant is 30% of all data. What do you do?
- [ ] Walk through moving one tenant to a new cluster with zero downtime.
- [ ] How do you enforce a globally unique email address?
- [ ] How do you run a schema migration across 40 clusters?
- [ ] Hash vs range vs directory sharding: when would you use each?

**Common mistakes:** `hash(key) mod N` straight to physical nodes (adding a node reshuffles everything); a shard key that most queries can’t use; ignoring global tables and analytics; describing the end state without the migration.

**Related docs:** Masterclass 1 (Databases and scaling), Interview 10 (Unique IDs), Interview 19 (Multi-region).
