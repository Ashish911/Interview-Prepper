import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, section "Partitioning and sharding" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', tone: 'blue' }
const shard = (n: number, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: `s${n}`, name: `Shard ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'shard-key': {
    title: 'Shard by tenant_id',
    nodes: [app, shard(1, 'acme'), shard(2, 'globex'), shard(3, 'initech')],
    arrows: [{ from: 'app', to: 's2', label: 'tenant globex: one shard', tone: 'green' }],
    caption: 'The key matches the common query, so most queries touch exactly one shard.',
  },
  'scatter-gather': {
    title: 'Scatter–gather',
    nodes: [app, shard(1), shard(2), shard(3)],
    arrows: [
      { from: 'app', to: 's1', label: 'report: all tenants' },
      { from: 'app', to: 's2', label: 'report: all tenants' },
      { from: 'app', to: 's3', label: 'report: all tenants' },
    ],
    caption: 'A cross-shard join or aggregate fans out to every shard and is slow.',
  },
  rebalancing: {
    title: 'Hot shard',
    nodes: [app, shard(1, 'big co', 'rose'), shard(2), shard(3)],
    arrows: [{ from: 'app', to: 's1', label: '40% of all traffic', tone: 'rose' }],
    caption: 'One huge tenant overloads its shard. Give it a dedicated shard, or spread a hot key.',
  },
}

const flow = cacheFlowVisual(frames)

export const partitioningAndSharding: TechnicalTopic = {
  kind: 'technical',
  id: 'partitioning-and-sharding',
  title: 'Partitioning and Sharding',
  summary: 'Partitioning vs sharding, the five strategies, choosing a shard key, and what sharding costs.',
  steps: [
    {
      id: 'last-resort',
      heading: 'The most expensive step',
      explanation:
        'Sharding splits data across many databases so each holds only a slice. It’s the only way to scale **writes and storage** past one machine, and the most expensive step on the ladder. Delay it until the numbers force you.',
    },
    {
      id: 'partition-vs-shard',
      heading: 'Partitioning vs sharding',
      explanation:
        '**Partitioning** splits a table into pieces *inside one database* (Postgres declarative partitioning by month), so deleting old data and maintaining indexes get cheap. **Sharding** puts those pieces on *different machines*.\n\nA **vertical (functional) split** moves whole domains to their own databases: users, orders, payments, as microservices do. Always try it before a **horizontal** split, which spreads one table’s rows by a shard key.',
    },
    {
      id: 'strategies',
      heading: 'Five strategies',
      explanation:
        '**Range** (`user_id 1–1M` → shard 1): cheap range scans, but new rows hot-spot the last shard. **Hash** (`hash(key) mod N`): even spread, but changing N moves almost every row. **Consistent hashing**: adding a node moves about 1/N of keys. **Directory**: a lookup table maps key → shard; flexible, but it’s a dependency. **Geo**: by region, for latency and data residency, with uneven region sizes.',
    },
    {
      id: 'shard-key',
      heading: 'Choosing the shard key',
      explanation:
        'The decision that matters most. High **cardinality**. Even distribution of both data **and** traffic. Matches the most common query, so most queries hit one shard: for multi-tenant SaaS, usually `tenant_id`. **Immutable**, since changing it means moving the row. Avoid monotonically increasing keys (timestamps, auto-increment IDs) with range sharding.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scatter-gather',
      heading: 'What sharding costs',
      explanation:
        '**Cross-shard queries** fan out to every shard (scatter–gather): denormalise, or feed an analytics store. **Cross-shard transactions** need sagas or two-phase commit. **Global unique IDs**: auto-increment stops working, so use UUIDv7, ULID or Snowflake-style IDs (timestamp + machine ID + sequence), which also sort by time.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rebalancing',
      heading: 'Rebalancing and hot shards',
      explanation:
        '**Rebalancing** moves data while serving traffic. Plan for many more logical shards than physical nodes, for example **1,024 logical shards on 8 servers**, so you move whole logical shards instead of splitting.\n\n**Hot shards**: one huge tenant. Give big tenants dedicated shards, or add a suffix to spread a hot key. Tools that shard for you: Vitess (MySQL), Citus (Postgres), MongoDB sharded clusters, DynamoDB, Cassandra, CockroachDB, Spanner.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'shd-only-way',
      prompt: 'What can only sharding scale past one machine?',
      options: ['Writes and storage', 'Reads', 'Availability', 'Query speed for one row'],
      answer: 'Writes and storage',
      explanation: 'Replicas scale reads and availability; sharding is the only way past one machine for writes.',
      stepId: 'last-resort',
    },
    {
      id: 'shd-partition',
      prompt: 'How does partitioning differ from sharding?',
      options: [
        'Partitioning splits a table inside one database; sharding puts the pieces on different machines',
        'They’re the same thing',
        'Partitioning is for reads, sharding for writes',
        'Sharding happens inside one database',
      ],
      answer: 'Partitioning splits a table inside one database; sharding puts the pieces on different machines',
      explanation: 'Partitioning by month, for example, makes deleting old data cheap.',
      stepId: 'partition-vs-shard',
    },
    {
      id: 'shd-vertical-first',
      prompt: 'What should you try before horizontal sharding?',
      options: [
        'A vertical (functional) split: each domain gets its own database',
        'Range sharding by timestamp',
        'Multi-leader replication',
        'Removing all indexes',
      ],
      answer: 'A vertical (functional) split: each domain gets its own database',
      explanation: 'Users, orders and payments in separate databases, as microservices do.',
      stepId: 'partition-vs-shard',
    },
    {
      id: 'shd-hash-mod',
      prompt: 'What’s the weakness of `hash(key) mod N` sharding?',
      options: [
        'Changing N moves almost every row',
        'It spreads data unevenly',
        'Range scans become cheap',
        'It needs a directory service',
      ],
      answer: 'Changing N moves almost every row',
      explanation: 'Consistent hashing moves only about 1/N of keys when a node is added.',
      stepId: 'strategies',
    },
    {
      id: 'shd-key-saas',
      prompt: 'For a multi-tenant SaaS, what is usually the right shard key?',
      options: ['tenant_id', 'created_at', 'An auto-increment ID', 'The user’s IP address'],
      answer: 'tenant_id',
      explanation: 'It matches the most common query, so most queries hit one shard.',
      stepId: 'shard-key',
    },
    {
      id: 'shd-ids',
      prompt: 'Auto-increment IDs stop working across shards. What do you use?',
      options: ['UUIDv7, ULID or Snowflake-style IDs', 'A global sequence on shard 1', 'Timestamps alone', 'Random 32-bit integers'],
      answer: 'UUIDv7, ULID or Snowflake-style IDs',
      explanation: 'They’re unique without coordination and also sort by time.',
      stepId: 'scatter-gather',
    },
    {
      id: 'shd-logical',
      prompt: 'How do you make rebalancing easier later?',
      options: [
        'Plan many more logical shards than physical nodes, like 1,024 on 8 servers',
        'Start with exactly one shard per server',
        'Use range sharding by date',
        'Never add servers',
      ],
      answer: 'Plan many more logical shards than physical nodes, like 1,024 on 8 servers',
      explanation: 'Then you move whole logical shards instead of splitting them.',
      stepId: 'rebalancing',
    },
    {
      id: 'shd-hot-tenant',
      prompt: 'One tenant is 40% of all traffic. How do you shard around it?',
      options: [
        'Give it a dedicated shard, or spread its hot keys with a suffix',
        'Range shard by tenant name',
        'Rate limit it to zero',
        'Add read replicas only',
      ],
      answer: 'Give it a dedicated shard, or spread its hot keys with a suffix',
      explanation: 'A hot shard is the classic sharding failure.',
      stepId: 'rebalancing',
    },
  ],
}
