import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 16 — Sharding.md, its Source Document (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', tone: 'violet' }
const router: FlowNode = { id: 'router', name: 'Router', sub: 'library', tone: 'orange' }
const map = (holds: string): FlowNode => ({ id: 'map', name: 'Shard map', sub: 'cached', holds, tone: 'paper' })
const cluster = (n: number, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: `c${n}`, name: `Cluster ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  routing: {
    title: 'Route by logical shard',
    nodes: [app, router, map('#907→5'), cluster(5, 't42')],
    arrows: [
      { from: 'app', to: 'router', label: 'run for tenant 42' },
      { from: 'router', to: 'map', label: 'hash(42) → shard 907' },
      { from: 'router', to: 'c5', label: 'query', tone: 'green' },
    ],
    caption: 'Tenants hash to one of 4,096 logical shards; a small map says which cluster holds each.',
  },
  'catch-up': {
    title: 'Move shard 907: copy and catch up',
    nodes: [router, map('#907→5'), cluster(5, 'source', 'blue'), cluster(9, 'copy')],
    arrows: [
      { from: 'router', to: 'c5', label: 'reads + writes' },
      { from: 'c5', to: 'c9', label: 'snapshot, then CDC', later: true },
    ],
    caption: 'Bulk copy, then stream changes until the target lags only seconds behind.',
  },
  cutover: {
    title: 'Move shard 907: cut over',
    nodes: [router, map('#907→9'), cluster(5, 'old', 'muted'), cluster(9, 'live')],
    arrows: [
      { from: 'router', to: 'c5', label: 'block writes, seconds' },
      { from: 'c5', to: 'c9', label: 'drain CDC to zero' },
      { from: 'router', to: 'map', label: 'flip 907 → cluster 9' },
      { from: 'router', to: 'c9', label: 'unblock', tone: 'green' },
    ],
    caption: 'Each cut-over is one small slice: seconds long, pausable, and reversible.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  scenario: {
    title: 'Cheaper options first',
    items: [
      { id: 'tune', name: 'Queries, indexes, pools', mark: 'DONE', tone: 'green', markTone: 'green' },
      { id: 'cache', name: 'Caching, replicas', mark: 'DONE', tone: 'green', markTone: 'green' },
      { id: 'archive', name: 'Archive, partition tables', mark: 'DONE', tone: 'green', markTone: 'green' },
      { id: 'split', name: 'Warehouse, domain splits', mark: 'DONE', tone: 'green', markTone: 'green' },
      { id: 'still', name: '25k writes/s, 8 TB +300/mo', detail: 'Still beyond one node', mark: 'SHARD', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Prove the cheap rungs are exhausted. Then: one shard per request, zero downtime, whales contained.',
  },
  key: {
    title: 'Choosing the key',
    items: [
      { id: 'tenant', name: 'tenant_id', detail: 'Queries stay on one shard; whales uneven', mark: 'BEST', tone: 'green', markTone: 'green' },
      { id: 'project', name: 'project_id', detail: 'Tenant-wide views fan out', tone: 'orange' },
      { id: 'user', name: 'user_id', detail: 'Shared data belongs to many', tone: 'orange' },
      { id: 'hash', name: 'Hash of row ID', detail: 'Every relationship crosses shards', tone: 'rose' },
      { id: 'time', name: 'created_at range', detail: 'All writes hit the newest shard', tone: 'rose' },
    ],
    caption: 'Denormalise the key into every sharded table, so any row routes without a lookup.',
  },
  'hot-spots': {
    title: 'Hot spots, global needs',
    items: [
      { id: 'whales', name: 'Whales', detail: 'Dedicated clusters; sub-shard by project', tone: 'violet' },
      { id: 'uneven', name: 'Uneven shards', detail: 'Move logical shards', tone: 'blue' },
      { id: 'search', name: 'Admin search, reports', detail: 'OpenSearch / warehouse via CDC', tone: 'green' },
      { id: 'email', name: 'Unique email', detail: 'A global table or service', tone: 'orange' },
      { id: 'tx', name: 'Cross-shard transactions', detail: 'Avoid; saga if you must', tone: 'rose' },
    ],
    caption: 'Hot rows aren’t fixed by sharding. Migrations run on every cluster, expand-and-contract.',
  },
  tips: {
    title: 'Four decisions aloud',
    items: [
      { id: 'key', name: 'The key', holds: '1', tone: 'blue' },
      { id: 'logical', name: 'Logical vs physical', holds: '2', tone: 'violet' },
      { id: 'routing', name: 'Where routing lives', holds: '3', tone: 'orange' },
      { id: 'migrate', name: 'Migrating with no downtime', detail: 'Where most candidates are vague', holds: '4', tone: 'green' },
    ],
    caption: 'Mistake: hash mod N straight to nodes, so adding one reshuffles everything.',
  },
})

export const sharding: TechnicalTopic = {
  kind: 'technical',
  id: 'sharding',
  title: 'Sharding',
  summary: 'Shard a Postgres at its limits: prove the need, pick the key, logical shards, routing, and migrating with zero downtime.',
  steps: [
    {
      id: 'scenario',
      heading: 'The scenario, and cheaper options first',
      explanation:
        'A multi-tenant project-management SaaS on one Postgres primary: **8 TB**, growing 300 GB a month, **25k writes/s** at peak with CPU above 80%, replicas already absorbing reads, a few huge enterprise tenants.\n\nFirst prove you’ve exhausted the cheaper options: query and index tuning, pooling, caching, replicas, archiving, partitioning big tables, analytics to a warehouse, and splitting off whole domains. Only if writes or storage still exceed one node do you shard.\n\nGoals: most requests hit one shard; capacity without another big migration; zero downtime; whales can’t swamp small tenants; cross-tenant queries still possible, if slower.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'key',
      heading: 'Choosing the shard key',
      explanation:
        '**`tenant_id`**: nearly every app query is scoped to one tenant, so it stays on one shard with full SQL, joins and transactions. Uneven (whales), but best. **`project_id`**: tenant-wide views fan out. **`user_id`**: shared data belongs to many users. **Hash of row ID**: perfect spread, but every relationship crosses shards. **`created_at` range**: all writes hit the newest shard.\n\n**Denormalise the key everywhere**: every sharded table carries `tenant_id` in its primary key and indexes, so any row routes without a lookup.',
      callout: { kind: 'key-idea', text: 'The shard key decides everything that follows.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'routing',
      heading: 'Logical shards and routing',
      explanation:
        'Don’t map tenants straight to databases. Hash `tenant_id` into one of **4,096 logical shards**; a small map assigns logical shards to physical clusters (8 clusters, ~512 each). Adding capacity moves whole logical shards: a metadata change plus a copy, not a rehash. **Directory overrides** pin whale tenants to dedicated clusters.\n\nRouting lives in one place: an app library (no extra hop, every service must use it), a proxy (Vitess, Citus, ProxySQL), or distributed SQL (CockroachDB, YugabyteDB, Spanner, Aurora Limitless). **Global tables** (plans, flags, the tenant directory) live in a small separate database, joined in the application.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'catch-up',
      heading: 'Migration: prepare, copy, catch up',
      explanation:
        '1 **Prepare the app**: `tenant_id` on every table and query, all access through the router (still pointing at the old database). Ship that on its own. 2 **Bulk copy** a snapshot of the logical shards being moved. 3 **Catch up with CDC** (logical replication or Debezium) until the target lags seconds behind. 4 **Verify** row counts and checksums per tenant; optionally shadow-read and compare.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cutover',
      heading: 'Migration: cut over and clean up',
      explanation:
        '5 **Cut over one logical shard at a time**: block its writes for seconds, drain CDC to zero, flip the map, unblock. (Dual writes also work but are harder to get right.) 6 **Keep the old copy** read-only for a rollback window, with reverse replication. 7 **Clean up** the source.\n\nThe same procedure works for the first split and for every later move. Vitess and Citus automate much of it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hot-spots',
      heading: 'Hot spots and cross-shard needs',
      explanation:
        '**Whales**: dedicated clusters; a tenant that outgrows a cluster is sharded within by a secondary key like `project_id`. **Uneven shards**: rebalance by moving logical shards. **Hot rows**: sharding doesn’t help; split or batch counters.\n\nAdmin search → scatter–gather with limits, or OpenSearch fed by CDC. Reporting → warehouse via CDC, never fan analytics out to OLTP shards. **Globally unique email** → a global table or uniqueness service. Cross-shard transactions → avoid; saga or 2PC if unavoidable. IDs → Snowflake or UUIDv7.\n\nOne cluster failing hits only its tenants. Schema migrations run on every cluster: automated, expand-and-contract, version tracked per cluster.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tips',
      heading: 'Interview tips',
      explanation:
        'Show you’d avoid sharding until necessary, then make four decisions aloud: **the key**, **logical vs physical shards**, **where routing lives**, and **how to migrate with zero downtime**. The migration is where most candidates are vague.\n\n**Common mistakes**: `hash(key) mod N` straight to physical nodes (adding one reshuffles everything); a key most queries can’t use; forgetting global tables and analytics; describing the end state without the migration.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-shard-first',
      prompt: 'What should you show before proposing sharding?',
      options: [
        'That the database is more than a year old',
        'Nothing; shard early',
        'That cheaper options (tuning, caching, replicas, partitioning, splitting domains) are exhausted',
        'That the team wants microservices',
      ],
      answer: 'That cheaper options (tuning, caching, replicas, partitioning, splitting domains) are exhausted',
      explanation: 'Only shard if writes or storage still exceed one node.',
      stepId: 'scenario',
    },
    {
      id: 'di-shard-key',
      prompt: 'Why is tenant_id the natural shard key for multi-tenant SaaS?',
      options: [
        'Nearly every query is scoped to one tenant, so it stays on one shard with joins and transactions',
        'It never changes size',
        'It’s the shortest column',
        'It spreads data perfectly evenly',
      ],
      answer: 'Nearly every query is scoped to one tenant, so it stays on one shard with joins and transactions',
      explanation: 'Its unevenness is handled with directory overrides for whales.',
      stepId: 'key',
    },
    {
      id: 'di-shard-rowid',
      prompt: 'What’s wrong with sharding by a hash of the row ID?',
      options: [
        'All writes hit one shard',
        'Every relationship crosses shards, destroying joins and transactions',
        'It’s uneven',
        'It can’t be hashed',
      ],
      answer: 'Every relationship crosses shards, destroying joins and transactions',
      explanation: 'Perfect spread, wrong access pattern.',
      stepId: 'key',
    },
    {
      id: 'di-shard-logical',
      prompt: 'Why hash tenants into 4,096 logical shards rather than straight onto physical clusters?',
      options: [
        'Adding capacity moves whole logical shards with a map change, not a full rehash',
        'Postgres requires it',
        'It uses less disk',
        'It removes the need for routing',
      ],
      answer: 'Adding capacity moves whole logical shards with a map change, not a full rehash',
      explanation: '`hash mod N` onto nodes reshuffles everything when N changes.',
      stepId: 'routing',
    },
    {
      id: 'di-shard-whale',
      prompt: 'One tenant is 30% of all data. What do you do?',
      options: [
        'Ignore it',
        'Shard everyone by row ID instead',
        'Pin it to a dedicated cluster via a directory override, sharding within it by a secondary key if needed',
        'Delete old data',
      ],
      answer: 'Pin it to a dedicated cluster via a directory override, sharding within it by a secondary key if needed',
      explanation: 'A directory gives flexibility; hashing gives the default.',
      stepId: 'hot-spots',
    },
    {
      id: 'di-shard-cdc',
      prompt: 'After the bulk copy, how does the target cluster catch up?',
      options: ['A second bulk copy every hour', 'It doesn’t need to', 'Clients write to both', 'CDC streams changes since the snapshot'],
      answer: 'CDC streams changes since the snapshot',
      explanation: 'Logical replication or Debezium, until lag is seconds.',
      stepId: 'catch-up',
    },
    {
      id: 'di-shard-cutover',
      prompt: 'How long are writes blocked when one logical shard cuts over?',
      options: ['Not at all, ever', 'Hours', 'A whole maintenance weekend', 'Seconds, while CDC drains to zero and the map flips'],
      answer: 'Seconds, while CDC drains to zero and the map flips',
      explanation: 'Each cut-over is a small slice that can be paused or reversed.',
      stepId: 'cutover',
    },
    {
      id: 'di-shard-email',
      prompt: 'How do you enforce a globally unique email address across shards?',
      options: ['Client-side checks', 'A global table or a dedicated uniqueness service', 'A unique index on each shard', 'You can’t'],
      answer: 'A global table or a dedicated uniqueness service',
      explanation: 'Per-shard unique indexes only see their own shard.',
      stepId: 'hot-spots',
    },
  ],
}
