import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "The mental model: why the database
 * breaks first" and "Vertical vs horizontal scaling" (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', sub: 'stateless', tone: 'blue' }
const cache: FlowNode = { id: 'cache', name: 'Cache', sub: 'Redis', holds: 'hot', tone: 'violet' }
const pooler: FlowNode = { id: 'pooler', name: 'Pooler', sub: 'PgBouncer', tone: 'paper' }
const shard = (n: number): FlowNode => ({ id: `s${n}`, name: `Shard ${n}`, sub: 'primary + replica', tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'breaks-first': {
    title: 'A shielded data tier',
    nodes: [app, cache, pooler, shard(1), shard(2)],
    arrows: [
      { from: 'app', to: 'cache', label: 'hot reads' },
      { from: 'app', to: 'pooler', label: 'misses and writes' },
      { from: 'pooler', to: 's1', label: 'keys A–M' },
      { from: 'pooler', to: 's2', label: 'keys N–Z' },
    ],
    caption: 'The cache absorbs hot reads, the pooler caps connections, and each shard takes its slice.',
  },
  replication: {
    title: 'Replication',
    nodes: [app, { id: 'primary', name: 'Primary', holds: 'all', tone: 'green' }, { id: 'r1', name: 'Replica', holds: 'all', tone: 'paper' }, { id: 'r2', name: 'Replica', holds: 'all', tone: 'paper' }],
    arrows: [
      { from: 'app', to: 'primary', label: 'every write' },
      { from: 'primary', to: 'r1', label: 'copy', later: true },
      { from: 'primary', to: 'r2', label: 'copy', later: true },
      { from: 'app', to: 'r2', label: 'reads', tone: 'green' },
    ],
    caption: 'The same data on every node: reads and availability scale, writes don’t.',
  },
  sharding: {
    title: 'Sharding',
    nodes: [app, { id: 'sa', name: 'Shard 1', holds: 'A–M', tone: 'green' }, { id: 'sb', name: 'Shard 2', holds: 'N–Z', tone: 'green' }],
    arrows: [
      { from: 'app', to: 'sa', label: 'write user “Ann”' },
      { from: 'app', to: 'sb', label: 'write user “Zoe”' },
    ],
    caption: 'Different data on each node: writes and storage scale, but cross-shard queries get costly.',
  },
}

const flow = cacheFlowVisual(frames)

export const databaseScalingLadder: TechnicalTopic = {
  kind: 'technical',
  id: 'database-scaling-ladder',
  title: 'The Database Scaling Ladder',
  summary: 'Why the database breaks first, the eight-step ladder, and replication vs sharding.',
  steps: [
    {
      id: 'breaks-first',
      heading: 'Why the database breaks first',
      explanation:
        'App servers are stateless, so you add copies behind a load balancer. The database is **stateful**: every copy has to agree on the same data. That’s why it’s almost always the first real bottleneck, and why most of system design is about protecting it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'four-limits',
      heading: 'Four limits',
      explanation:
        '**CPU**: slow queries, high load. Fix with indexes, tuning, caching. **Memory**: the working set no longer fits in RAM. Fix with a bigger instance or a cache. **Disk I/O**: high IOPS, climbing write latency. Fix with faster storage, batching, partitioning. **Connections**: “too many connections”. Fix with pooling (PgBouncer, RDS Proxy).',
    },
    {
      id: 'ladder',
      heading: 'Climb in order',
      explanation:
        '1 fix queries and indexes · 2 connection pooling · 3 scale vertically · 4 cache hot reads · 5 read replicas · 6 partition large tables · 7 split by domain · 8 shard horizontally.\n\nEach step costs more complexity than the last, so never jump ahead without evidence.',
      callout: { kind: 'key-idea', text: 'Justify every rung with a number. Interviewers grade the reasoning.' },
    },
    {
      id: 'read-vs-write',
      heading: 'Read-heavy or write-heavy?',
      explanation:
        'Ask this first. Most consumer apps read **10 to 100 times more** than they write, so caching and replicas solve a lot. Write-heavy systems (logging, IoT, payments ledgers) can’t hide behind a cache, and push you toward partitioning, sharding or write-optimised stores sooner.\n\nRough numbers: one tuned Postgres or MySQL node handles thousands to low tens of thousands of simple queries per second; RAM ~100 ns, SSD ~100 µs, cross-region 50–150 ms.',
    },
    {
      id: 'vertical-first',
      heading: 'Vertical first',
      explanation:
        'Scale vertically first: it changes no code, and one big node avoids every distributed-systems problem. Its ceiling is the largest instance, it’s a single point of failure without a standby, and it gets expensive fast at the top end.\n\nGo horizontal when one machine can’t keep up, or when you need fault tolerance across machines. Then consistency gets hard: copies must agree.',
    },
    {
      id: 'replication',
      heading: 'Replication: same data',
      explanation:
        '**Replication** copies the *same* data to several nodes. It scales **reads and availability**, not writes.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sharding',
      heading: 'Sharding: different data',
      explanation:
        '**Sharding** splits *different* data across nodes. It scales **writes and storage**, at the cost of cross-shard queries. Most real systems use both: each shard is itself a primary with replicas.\n\nManaged options blur the line: **Aurora** shares one storage volume among up to 15 replicas; **DynamoDB, Spanner, CockroachDB and Cassandra** shard for you. Good answers, if you can explain what they do underneath.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'dbl-breaks-first',
      prompt: 'Why is the database usually the first real bottleneck?',
      options: [
        'It’s stateful: every copy must agree on the same data, so you can’t just add copies',
        'Databases are written in slower languages',
        'Load balancers can’t reach databases',
        'Databases can’t use SSDs',
      ],
      answer: 'It’s stateful: every copy must agree on the same data, so you can’t just add copies',
      explanation: 'Stateless app servers scale by adding copies; the stateful tier can’t.',
      stepId: 'breaks-first',
    },
    {
      id: 'dbl-connections',
      prompt: 'The database reports “too many connections”. What’s the first fix?',
      options: ['Connection pooling (PgBouncer, RDS Proxy)', 'Sharding', 'A bigger disk', 'Read replicas'],
      answer: 'Connection pooling (PgBouncer, RDS Proxy)',
      explanation: 'Connections are one of the four limits, and pooling is its first fix.',
      stepId: 'four-limits',
    },
    {
      id: 'dbl-ladder-first',
      prompt: 'What is the first rung of the database scaling ladder?',
      options: ['Fix queries and add the right indexes', 'Add read replicas', 'Shard horizontally', 'Split by domain'],
      answer: 'Fix queries and add the right indexes',
      explanation: 'It’s the cheapest step. Sharding is the last and most expensive.',
      stepId: 'ladder',
    },
    {
      id: 'dbl-write-heavy',
      prompt: 'Why do write-heavy systems reach partitioning and sharding sooner?',
      options: [
        'Writes can’t hide behind a cache or read replicas',
        'Writes are always smaller than reads',
        'Caches only work for writes',
        'Replicas multiply write capacity',
      ],
      answer: 'Writes can’t hide behind a cache or read replicas',
      explanation: 'Caches and replicas help reads. Every write still lands on the primary.',
      stepId: 'read-vs-write',
    },
    {
      id: 'dbl-vertical',
      prompt: 'Why scale a database vertically first?',
      options: [
        'It changes no code and avoids every distributed-systems problem',
        'It has no ceiling',
        'It removes the single point of failure',
        'It’s cheapest at the top end',
      ],
      answer: 'It changes no code and avoids every distributed-systems problem',
      explanation: 'It does have a ceiling, stays a single point of failure without a standby, and gets expensive at the top end.',
      stepId: 'vertical-first',
    },
    {
      id: 'dbl-replication',
      prompt: 'What does replication scale?',
      options: ['Reads and availability, not writes', 'Writes and storage', 'Only storage', 'Cross-shard joins'],
      answer: 'Reads and availability, not writes',
      explanation: 'Every write still has to land on every copy.',
      stepId: 'replication',
    },
    {
      id: 'dbl-sharding',
      prompt: 'What does sharding scale, and what does it cost?',
      options: [
        'Writes and storage, at the cost of cross-shard queries',
        'Reads only, at the cost of replication lag',
        'Availability, at the cost of a standby',
        'Nothing; it’s only for compliance',
      ],
      answer: 'Writes and storage, at the cost of cross-shard queries',
      explanation: 'Each shard holds different data, so queries spanning shards must fan out.',
      stepId: 'sharding',
    },
  ],
}
