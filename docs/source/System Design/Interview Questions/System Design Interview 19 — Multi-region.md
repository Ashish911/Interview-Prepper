# System Design Interview 19 — Multi-region

Dec 18, 2026 · @Ashish Dongol

Source Document for the Multi-Region Topic (System Design → Design Interviews → Multi-Region). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## The scenario and requirements

Typical prompt: “Our SaaS runs in one AWS region (ap-southeast-2). We’re expanding to Europe and the US, and a recent regional outage cost us a day of revenue. Design a multi-region architecture.” There are really three different goals hiding in that prompt, and they lead to different designs.

| Goal | What it needs |
| --- | --- |
| Disaster recovery (survive a region loss) | A second region that can take over, with defined RTO and RPO |
| Low latency for global users | Serve users from a nearby region, at least for reads |
| Data residency (EU data stays in the EU) | Users’ data pinned to a region by law or contract |

**Clarify first**

- RTO and RPO targets? (Say RTO 15 minutes, RPO under 1 minute.)
- Which operations must be fast globally: reads, writes, or both?
- Is any data legally bound to a region?
- Can a user’s data live in one “home” region?
- Budget? Multi-region active–active can cost roughly 2× or more and adds substantial engineering effort.

**Key principle:** cross-region round trips cost roughly 100–300 ms (Sydney–Frankfurt around 250 ms+). Anything that needs synchronous agreement across regions on every write will feel slow. Design so most requests stay inside one region.

## Topology options

Pick the simplest topology that meets the goals. Most SaaS companies land on “home region per tenant” plus a warm standby, not full active–active writes everywhere.

| Topology | How | Latency | RPO / RTO | Complexity |
| --- | --- | --- | --- | --- |
| Active–passive (warm standby) | One primary region serves all; second region has replicated data and scaled-down stack | Far users are slow | RPO seconds (async), RTO minutes | Low |
| Read local, write global | Reads from local replicas everywhere; writes go to one primary region | Fast reads, slow writes for far users | As above | Medium |
| Home region per tenant / user (partitioned) | Each tenant’s data and traffic live in one region; global directory routes them | Fast for most (users near their data) | Per-region DR pairs | Medium; residency comes for free |
| Active–active multi-writer | Every region accepts writes for any data and replicates to others | Fast everywhere | Near-zero RTO; conflicts possible | High: conflict resolution |
| Globally consistent database | Spanner, CockroachDB, Aurora DSQL across regions | Writes pay consensus latency | RPO 0 | Medium ops, higher cost and latency |

**Why “home region” wins so often.** A company in Germany mostly collaborates with colleagues in Germany. Putting its data in Frankfurt gives low latency, satisfies GDPR residency expectations, and avoids write conflicts because each tenant has exactly one writing region. A global layer only needs to know which region each tenant lives in.

## Reference architecture

Three full regional stacks (cells), a thin global layer for routing and identity, and asynchronous replication of each region’s data to a paired DR region.

```mermaid
flowchart TB
    U[Users worldwide] --> DNS[Route 53 latency routing\n+ Global Accelerator / CloudFront]
    DNS --> EDGE[Edge: auth check, find tenant's home region\nvia global directory]
    EDGE --> AP[ap-southeast-2 stack\nservices + Aurora + Redis + queues]
    EDGE --> EU[eu-central-1 stack]
    EDGE --> US[us-east-1 stack]
    GD[(Global directory\ntenant → home region\nDynamoDB global table)] --- EDGE
    ID[Identity provider\nmulti-region] --- EDGE
    AP -. async replication .-> AP2[(DR: ap-southeast-4)]
    EU -. async replication .-> EU2[(DR: eu-west-1)]
    US -. async replication .-> US2[(DR: us-west-2)]
```

**Request routing.** DNS or anycast sends a user to the nearest edge. The edge authenticates, looks up the tenant’s home region in the global directory (cached), and forwards the request there over the cloud backbone. Users travelling abroad still reach their own data, just with more latency.

**What’s global vs regional**

- **Global (replicated everywhere, rarely written):** tenant directory, user identities and login, plans and feature flags, static assets on the CDN.
- **Regional (owned by one region):** all tenant business data, queues, caches, search indexes.
- **Cross-region workflows** (a US tenant shares a document with an EU tenant) go through explicit APIs between regions, not shared databases.

**Deployment.** Identical infrastructure-as-code per region; deploy region by region (canary region first). Each region must be able to run independently if others are down.

## Data replication and conflicts

The hard part of multi-region is always the data. Decide, per data type, who may write it and how copies stay in sync.

| Data | Strategy | Notes |
| --- | --- | --- |
| Tenant business data | Single writer (home region), async replication to its DR pair | No conflicts; RPO = replication lag (usually under a second with Aurora Global Database) |
| Global directory, user accounts | Multi-region replicated (DynamoDB global tables) | Rarely written; last-writer-wins is acceptable |
| Counters, likes, presence | CRDT-style merges (counters that add across regions) | Convergent without coordination |
| Money, inventory, unique usernames | Single authoritative region per item, or a globally consistent DB | Never last-writer-wins for these |
| Files / blobs | S3 Cross-Region Replication | Async; versioned |
| Caches | Regional, never replicated | Rebuilt from regional data |

**Conflict resolution if you do allow multi-region writes**

- **Last-writer-wins:** simplest; silently drops concurrent updates. Acceptable for profile fields, dangerous for anything additive.
- **CRDTs:** counters, sets and text that merge automatically.
- **Application merge:** keep both versions and let business rules or the user decide (like Git).
- **Avoid conflicts by design:** route all writes for an entity to its owner region (the home-region model).

**Uniqueness across regions** (one username globally): reserve it through a single global authority, or a globally consistent table, before creating the account regionally.

## Failover, testing and trade-offs

**Regional failover runbook (home region fails)**

1. Detect: health checks and synthetic probes from other regions; human confirmation for a full regional failover (automated flapping is dangerous).
2. Promote the DR region’s database replicas to primary (Aurora Global Database managed failover is typically about a minute).
3. Scale up the DR stack (pre-provisioned warm standby speeds this up).
4. Update the global directory: tenants homed in the failed region now point to the DR region.
5. Accept the RPO: writes in the last second or so before the failure may be lost; reconcile them if the old region returns.
6. Fail back later, deliberately, after resyncing.

**Testing.** Regular regional evacuation drills, chaos experiments at region scope (AWS Fault Injection Service), and continuous checks that each region can run alone (no hidden calls to a “main” region).

**Hidden single-region dependencies to hunt for:** a global control plane or IAM call path, a CI/CD system, secrets stored only in one region, the DNS provider, a third-party API, or a “global” service actually running in us-east-1.

**Trade-offs to state**

- Latency vs consistency: synchronous cross-region writes give RPO 0 but slow every write.
- Cost vs RTO: active–active roughly doubles infrastructure; warm standby costs less but fails over in minutes.
- Simplicity vs global freedom: home regions avoid conflicts but make cross-region collaboration and user moves harder (moving a tenant is a data migration).

## Interview tips and follow-ups

Separate the three goals (DR, latency, residency) before drawing anything. Propose home regions per tenant with DR pairs, classify data by how it’s written, and be explicit about RPO, RTO and cost. Interviewers reward candidates who avoid active–active writes unless it’s truly needed.

**Likely follow-ups**

- [ ] What happens to writes in flight when a region fails? What’s your RPO?
- [ ] A user in London belongs to a Sydney tenant. Where are their requests served?
- [ ] How do you keep a username globally unique?
- [ ] When would you choose Spanner or CockroachDB instead?
- [ ] How do you move a tenant from one region to another?
- [ ] How do you prove each region can run without the others?

**Common mistakes:** synchronous cross-region calls on the hot path; last-writer-wins for money or inventory; forgetting global dependencies; claiming RPO 0 with async replication.

**Related docs:** Masterclass 6 (Failover and redundancy), Interview 16 (Sharding), Interview 24 (Famous outages).
