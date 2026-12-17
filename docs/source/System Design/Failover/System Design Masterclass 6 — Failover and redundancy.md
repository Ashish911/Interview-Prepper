# System Design Masterclass 6 — Failover and redundancy

Dec 17, 2026 · @Ashish Dongol

Source Document for the Failover and Redundancy Module (System Design → Failover and Redundancy). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Availability and Nines, Redundancy and Failover Mechanics, Multi-AZ and Multi-Region, and Failover Pitfalls and Testing (with the interview playbook).

## Availability vocabulary

Redundancy means having spare copies of everything that can fail. Failover is the act of switching to a spare when the primary fails. Together they turn component failures, which are guaranteed, into non-events for users.

**Availability in nines**

| Availability | Downtime per year | Downtime per month | Typical for |
| --- | --- | --- | --- |
| 99% | about 3.65 days | about 7.3 hours | Internal tools |
| 99.9% | about 8.8 hours | about 43.8 minutes | Many SaaS products |
| 99.95% | about 4.4 hours | about 21.9 minutes | Single-region cloud services |
| 99.99% | about 53 minutes | about 4.4 minutes | Payments, core platforms |
| 99.999% | about 5.3 minutes | about 26 seconds | Telecoms, critical infrastructure |

Each extra nine costs roughly an order of magnitude more effort. Choose the target the business needs.

**Availability compounds.** Components in *series* multiply: an app at 99.9% calling a database at 99.9% gives about 99.8%. Redundant components in *parallel* combine: two independent 99% instances give 1 − 0.01² = 99.99%. That formula is why redundancy works, and also why it only works when failures are *independent*.

**Key terms**

- **SPOF (single point of failure):** any component whose failure takes down the system. Finding them is step one.
- **MTBF / MTTR:** mean time between failures and mean time to recovery. Availability ≈ MTBF / (MTBF + MTTR). Cutting MTTR (fast detection and automatic failover) is usually cheaper than raising MTBF.
- **RPO (Recovery Point Objective):** how much data you can lose, measured in time. RPO 0 means no committed write may be lost.
- **RTO (Recovery Time Objective):** how long recovery may take.
- **Fault domain:** a set of things that fail together: a host, a rack, an availability zone, a region, a cloud provider, a deployment.
- **High availability vs disaster recovery:** HA handles small, frequent failures automatically within a region. DR handles rare, large ones (losing a region) and may involve a human decision.

## Redundancy patterns

Redundant copies are either all serving traffic (active–active) or waiting to take over (active–passive). Active–active gives better utilisation and near-instant failover; active–passive is simpler, especially for stateful components like databases.

| Pattern | How it works | Failover time | Cost | Main challenge |
| --- | --- | --- | --- | --- |
| Active–active | All copies serve traffic; the load balancer drops a failed one | Seconds | Efficient (no idle copies) | Each copy needs spare headroom; state must be shared or replicated |
| Active–passive, hot standby | Standby runs and is kept in sync, ready instantly | Seconds to a minute | Paying for an idle copy | Detecting failure and promoting safely |
| Warm standby | Scaled-down copy running, scaled up on failover | Minutes | Moderate | Scale-up time under pressure |
| Cold standby / backup and restore | Infrastructure created and data restored when needed | Hours | Cheapest | Long RTO, larger RPO |

**N+1 and N+2.** If you need N instances to carry peak load, run N+1 so losing one is harmless, or N+2 so you can lose one during a deploy or maintenance. Across three availability zones, size each zone to survive losing another: with 3 AZs, run at about 67% of total capacity or less.

**Redundancy rules**

- **Independent failure domains.** Two replicas on the same host, rack or AZ are not really redundant. Spread across AZs at minimum.
- **Stateless where possible.** Stateless services are trivially redundant: run copies behind a load balancer. Push state into replicated stores.
- **Redundant data, not just compute:** replicas, multi-AZ storage (S3 and DynamoDB do this automatically), and backups in another account and region.
- **Avoid shared dependencies hiding behind redundancy:** a single config service, DNS provider, NAT gateway or secrets store can take down an otherwise redundant fleet.
- **Diversity for the worst risks:** a bad deploy or a poisoned config hits every copy at once. Staged rollouts and cell-based architecture limit how far one mistake spreads.

## Failover mechanics

Every failover is three steps: detect the failure, decide who takes over, and redirect traffic. Each step has a classic way to go wrong.

**1. Detect**

- **Health checks:** *liveness* (is the process alive? restart it if not) and *readiness* (can it serve traffic now? stop routing to it if not). Keep readiness checks cheap and don’t let them fail just because a non-critical dependency is down.
- **Heartbeats:** nodes ping each other or a coordinator; missing N heartbeats marks a node as dead.
- **The trade-off:** aggressive timeouts fail over fast but cause false alarms during a GC pause or network blip. Conservative timeouts are stable but slow. Typical: several missed checks over 10–30 s.

**2. Decide (leader election)**

- For stateful systems only one node may act as primary. Use a consensus system (etcd, ZooKeeper, Consul, built-in Raft in CockroachDB and Kafka KRaft) or a managed service that does it for you (RDS Multi-AZ, Aurora).
- **Quorum:** a majority must agree, so use an odd number of voters (3 or 5). With 3 voters the cluster tolerates 1 failure; with 5, it tolerates 2.

**3. Redirect**

- **Load balancer** removes the unhealthy target (seconds).
- **DNS** points the name at the new endpoint (RDS flips its endpoint’s CNAME; Route 53 failover records). Clients that cache DNS beyond the TTL keep hitting the dead node, so use short TTLs and make sure clients (including the JVM DNS cache) respect them.
- **Virtual IP / floating IP** moves to the new node (on-premises style).
- **Client-side:** drivers that know the cluster topology reconnect to the new primary (the AWS JDBC wrapper for Aurora fails over faster than DNS).

**Split brain, the scariest failure.** A network partition makes two nodes each believe they’re primary, both accept writes, and the data diverges. Prevent it with quorum (a minority side can’t elect a leader), *fencing tokens* (each new leader gets a higher epoch number and storage rejects writes from older epochs), and STONITH (“shoot the other node in the head”): cut the old primary off before promoting a new one.

**Failback.** Once the old primary recovers, don’t switch straight back. It must first resync as a replica. Many teams simply make it the new standby.

## Redundancy layer by layer

Walk the request path from the user to the disk and remove every single point of failure. This table is a good structure for answering “how would you make this highly available?” in an interview.

| Layer | Single point of failure | Redundant design (AWS example) | Failover time |
| --- | --- | --- | --- |
| DNS | One DNS provider | Route 53 (globally anycast), health-checked failover records | Seconds to TTL |
| Edge | One origin | CloudFront with origin groups (primary + secondary origin) | Seconds |
| Load balancer | One LB node | ALB/NLB spanning 3 AZs (managed redundancy) | Automatic |
| App servers | One instance or one AZ | Auto Scaling group or ECS/EKS across 3 AZs, min healthy count | Seconds (LB) + minutes (replace) |
| Cache | One Redis node | ElastiCache with replicas and Multi-AZ automatic failover | Tens of seconds |
| Relational DB | One instance | RDS Multi-AZ (synchronous standby) or Aurora (6 copies across 3 AZs, replica promotion) | About 30 s to 2 min (Aurora usually faster) |
| NoSQL / object store | — | DynamoDB and S3 replicate across AZs by default | Transparent |
| Queues | One broker | SQS (multi-AZ by design); MSK across 3 AZs, replication factor 3, min in-sync replicas 2 | Transparent to seconds |
| Networking | One NAT gateway | One NAT gateway per AZ | — |
| Secrets / config | One config server | Managed (Secrets Manager, Parameter Store) plus a local cache in the app | — |
| Region | One region | Multi-region (next section) | Minutes to hours |

*Diagram: Lose any one availability zone and the other two keep serving (multi-AZ deployment · three zones, primary, sync standby, async replica)*

App capacity is spread across three zones behind one load balancer; the synchronous standby gives RPO 0 on a primary failure, and the async replica adds read capacity.

**Graceful degradation.** Redundancy isn’t the only defence. When a non-critical dependency fails, keep the core working: show cached recommendations, hide the reviews widget, queue the email for later. Decide in advance which features are critical and which can switch off (feature flags, fallbacks, circuit breakers).

**Kubernetes specifics.** Use replicas ≥ 2 per deployment, pod anti-affinity or topology spread constraints across zones, PodDisruptionBudgets so node maintenance can’t evict all replicas at once, and readiness probes so traffic only reaches ready pods.

## Multi-region and disaster recovery

Most systems should be multi-AZ, and only some need multi-region. Going multi-region multiplies cost and complexity, so justify it with an RTO/RPO requirement, a regulation or global latency needs.

**The four AWS DR strategies**

| Strategy | What runs in the DR region | RPO | RTO | Cost |
| --- | --- | --- | --- | --- |
| Backup and restore | Backups only (AWS Backup, S3 cross-region replication) | Hours | Hours to a day | Lowest |
| Pilot light | Data replicated; core infrastructure defined but off or minimal | Minutes | Tens of minutes to hours | Low |
| Warm standby | Full stack running at reduced size | Seconds to minutes | Minutes | Medium |
| Multi-site active–active | Full stack serving traffic in every region | Near zero | Near zero | Highest |

**Data is the hard part.** Compute is easy to copy; data must be replicated with a consistency choice.

- **Asynchronous cross-region replication** (Aurora Global Database, DynamoDB global tables, S3 CRR) adds little write latency, but a region loss can drop the last second or so of writes (RPO > 0).
- **Synchronous cross-region** writes give RPO 0 but add a cross-region round trip (tens to hundreds of ms) to every write. Spanner and CockroachDB make this practical with consensus.
- **Active–active writes** in several regions need conflict handling: last-writer-wins (DynamoDB global tables), CRDTs, or *homing* each user or tenant to one write region.

**Routing users between regions.** Route 53 latency-based or geolocation routing with health checks, or AWS Global Accelerator (anycast IPs, faster failover than DNS). Make region failover a tested, ideally one-click, decision. Automatic cross-region failover on a flaky health check can cause more outages than it prevents.

**Cell-based architecture.** Split the system into independent cells, each a full stack serving a slice of customers. A bad deploy or overload hits one cell, not everyone. AWS itself uses this pattern widely. It limits the *blast radius*, which redundancy alone can’t do.

**Backups are part of redundancy.** Replication copies mistakes too: a `DELETE` without a `WHERE` replicates instantly. You still need point-in-time recovery, immutable backups in a separate account, and regular restore tests.

## Pitfalls and testing

An untested failover is a hope, not a plan. Most real outages involving redundancy happen because the failover path itself was broken, too slow, or set off a cascade.

**Classic pitfalls**

- **Cascading failure:** one of three nodes dies, the other two absorb its traffic, overload, and die too. Fix with headroom (N+1 sizing), load shedding and rate limits.
- **Retry storms during failover:** every client retries at once against the new primary. Fix with backoff, jitter and retry budgets (see the timeouts and retries masterclass).
- **Thundering herd on recovery:** caches are cold and connection pools reconnect all at once. Warm up gradually.
- **Stale DNS** keeps clients on a dead endpoint long after failover.
- **Health checks that lie:** a deep check that fails whenever any dependency is slow takes every instance out at once. A shallow one keeps routing to a process that can’t actually serve.
- **Hidden shared dependencies:** both “redundant” paths use the same auth service, the same certificate, or the same expired credential.
- **Bimodal behaviour:** the system behaves differently in failure mode (a cold path rarely executed). Prefer designs where the failure path is exercised constantly, as in active–active.
- **Correlated deploys:** pushing the same bad config to every AZ at once. Deploy one AZ or one cell at a time, with automatic rollback.

**How to test**

1. **Game days:** scheduled exercises where the team deliberately fails something and watches the response.
2. **Chaos engineering:** inject failures in a controlled way, ideally in production with a small blast radius. Tools: AWS Fault Injection Service, Chaos Monkey, Gremlin, LitmusChaos.
3. **Database failover drills:** RDS has a “reboot with failover” action. Measure the real RTO your application sees, including reconnects.
4. **Regional evacuation tests:** shift traffic away from a region on purpose.
5. **Restore tests:** restore a backup into a fresh environment on a schedule.

Record the measured RTO and RPO from each drill and compare them with the targets.

## Interview playbook and cheat sheet

When asked to make a design highly available, state the target (nines, RTO, RPO), walk the request path layer by layer naming each SPOF and its fix, then say how you’d prove it works.

**Questions to practise**

- [ ] Your Postgres primary dies at 3 am. Walk through exactly what happens, second by second, with RDS Multi-AZ.
- [ ] Design a payment service for 99.99% availability with RPO 0.
- [ ] Active–active vs active–passive across regions for a global e-commerce site?
- [ ] What is split brain and how do you prevent it?
- [ ] Why do redundant systems still have outages? Give three reasons.
- [ ] How would you test that your DR plan actually works?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Survive an instance failure | Stateless app, N+1, health checks behind a load balancer |
| Survive an AZ failure | Spread everything across 3 AZs; size to lose one |
| Survive a DB failure | Multi-AZ standby or Aurora replicas, automatic promotion |
| Survive a region failure | Pilot light / warm standby / active–active by RTO and RPO |
| No data loss | Synchronous replication (RPO 0), at a latency cost |
| Avoid split brain | Quorum (odd voters), fencing tokens |
| Limit blast radius | Cells, staged deploys, per-AZ rollouts |
| Protect against mistakes | Point-in-time recovery, immutable cross-account backups |
| Prove it | Game days, chaos experiments, restore drills |
