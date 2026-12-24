import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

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

const stack = stackVisual({
  'last-resort': {
    title: 'The top rung',
    layers: [
      { id: 'queries', name: 'Indexes', dim: true },
      { id: 'pooling', name: 'Pooling', dim: true },
      { id: 'cache', name: 'Cache', dim: true },
      { id: 'replicas', name: 'Read replicas', dim: true },
      { id: 'partition', name: 'Partition, split', dim: true },
      { id: 'shard', name: 'Shard', note: 'Writes + storage past one box', focus: true, tone: 'rose' },
    ],
    caption: 'Sharding is the only way past one machine for writes and storage, and the costliest. Wait for the numbers.',
  },
})

const compare = compareVisual({
  'partition-vs-shard': {
    title: 'Same split, new place',
    sides: [{ name: 'Partitioning', holds: '1 DB', tone: 'green' }, { name: 'Sharding', holds: 'N DBs', tone: 'rose' }],
    rows: [
      { id: 'where', label: 'Where the pieces live', values: ['Inside one database', 'On different machines'] },
      { id: 'example', label: 'Example', values: ['Postgres, by month', 'Rows by shard key'] },
      { id: 'buys', label: 'Buys you', values: ['Cheap deletes, index upkeep', 'Write and storage scale'] },
      { id: 'cost', label: 'Complexity', values: ['Low', 'High: last resort'], win: 0 },
    ],
    caption: 'Try a vertical split by domain (users, orders, payments) before spreading one table’s rows.',
  },
})

const board = boardVisual({
  strategies: {
    title: 'Five shard strategies',
    items: [
      { id: 'range', name: 'Range', detail: 'Cheap range scans; new rows hot-spot one shard', tone: 'blue' },
      { id: 'hash', name: 'Hash mod N', detail: 'Even spread; changing N moves almost every row', tone: 'orange' },
      { id: 'consistent', name: 'Consistent hashing', detail: 'A new node moves only about 1/N of keys', tone: 'green' },
      { id: 'directory', name: 'Directory', detail: 'Lookup table key → shard; a dependency', tone: 'violet' },
      { id: 'geo', name: 'Geo', detail: 'By region: latency, residency; uneven sizes', tone: 'paper' },
    ],
    caption: 'Every strategy trades spread, range queries and how much moves when you add a shard.',
  },
})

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
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'partition-vs-shard',
      heading: 'Partitioning vs sharding',
      explanation:
        '**Partitioning** splits a table into pieces *inside one database* (Postgres declarative partitioning by month), so deleting old data and maintaining indexes get cheap. **Sharding** puts those pieces on *different machines*.\n\nA **vertical (functional) split** moves whole domains to their own databases: users, orders, payments, as microservices do. Always try it before a **horizontal** split, which spreads one table’s rows by a shard key.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'strategies',
      heading: 'Five strategies',
      explanation:
        '**Range** (`user_id 1–1M` → shard 1): cheap range scans, but new rows hot-spot the last shard. **Hash** (`hash(key) mod N`): even spread, but changing N moves almost every row. **Consistent hashing**: adding a node moves about 1/N of keys. **Directory**: a lookup table maps key → shard; flexible, but it’s a dependency. **Geo**: by region, for latency and data residency, with uneven region sizes.',
      illustration: { kind: 'visual', visual: board },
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
      options: ['Reads', 'Writes and storage', 'Query speed for one row', 'Availability'],
      answer: 'Writes and storage',
      explanation: 'Replicas scale reads and availability; sharding is the only way past one machine for writes.',
      stepId: 'last-resort',
    },
    {
      id: 'shd-partition',
      prompt: 'How does partitioning differ from sharding?',
      options: [
        'Partitioning is for reads, sharding for writes',
        'Sharding happens inside one database',
        'Partitioning splits a table inside one database; sharding puts the pieces on different machines',
        'They’re the same thing',
      ],
      answer: 'Partitioning splits a table inside one database; sharding puts the pieces on different machines',
      explanation: 'Partitioning by month, for example, makes deleting old data cheap.',
      stepId: 'partition-vs-shard',
    },
    {
      id: 'shd-vertical-first',
      prompt: 'What should you try before horizontal sharding?',
      options: [
        'Range sharding by timestamp',
        'Removing all indexes',
        'A vertical (functional) split: each domain gets its own database',
        'Multi-leader replication',
      ],
      answer: 'A vertical (functional) split: each domain gets its own database',
      explanation: 'Users, orders and payments in separate databases, as microservices do.',
      stepId: 'partition-vs-shard',
    },
    {
      id: 'shd-hash-mod',
      prompt: 'What’s the weakness of `hash(key) mod N` sharding?',
      options: [
        'It spreads data unevenly',
        'It needs a directory service',
        'Changing N moves almost every row',
        'Range scans become cheap',
      ],
      answer: 'Changing N moves almost every row',
      explanation: 'Consistent hashing moves only about 1/N of keys when a node is added.',
      stepId: 'strategies',
    },
    {
      id: 'shd-key-saas',
      prompt: 'For a multi-tenant SaaS, what is usually the right shard key?',
      options: ['The user’s IP address', 'An auto-increment ID', 'created_at', 'tenant_id'],
      answer: 'tenant_id',
      explanation: 'It matches the most common query, so most queries hit one shard.',
      stepId: 'shard-key',
    },
    {
      id: 'shd-ids',
      prompt: 'Auto-increment IDs stop working across shards. What do you use?',
      options: ['Timestamps alone', 'Random 32-bit integers', 'UUIDv7, ULID or Snowflake-style IDs', 'A global sequence on shard 1'],
      answer: 'UUIDv7, ULID or Snowflake-style IDs',
      explanation: 'They’re unique without coordination and also sort by time.',
      stepId: 'scatter-gather',
    },
    {
      id: 'shd-logical',
      prompt: 'How do you make rebalancing easier later?',
      options: [
        'Start with exactly one shard per server',
        'Never add servers',
        'Use range sharding by date',
        'Plan many more logical shards than physical nodes, like 1,024 on 8 servers',
      ],
      answer: 'Plan many more logical shards than physical nodes, like 1,024 on 8 servers',
      explanation: 'Then you move whole logical shards instead of splitting them.',
      stepId: 'rebalancing',
    },
    {
      id: 'shd-hot-tenant',
      prompt: 'One tenant is 40% of all traffic. How do you shard around it?',
      options: [
        'Range shard by tenant name',
        'Rate limit it to zero',
        'Add read replicas only',
        'Give it a dedicated shard, or spread its hot keys with a suffix',
      ],
      answer: 'Give it a dedicated shard, or spread its hot keys with a suffix',
      explanation: 'A hot shard is the classic sharding failure.',
      stepId: 'rebalancing',
    },
  ],
}
