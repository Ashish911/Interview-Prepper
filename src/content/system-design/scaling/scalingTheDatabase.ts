import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "The scaling ladder" and "Scaling the database" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', sub: 'Spring Boot', tone: 'blue' }
const primary: FlowNode = { id: 'primary', name: 'Primary', sub: 'writes', holds: 'v2', tone: 'green' }
const replica: FlowNode = { id: 'replica', name: 'Replica', sub: 'async copy', holds: 'v1', tone: 'paper' }
const shard = (n: number, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({
  id: `s${n}`,
  name: `Shard ${n}`,
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  'read-replicas': {
    title: 'Read replicas',
    nodes: [app, primary, replica],
    arrows: [
      { from: 'app', to: 'primary', label: 'write v2' },
      { from: 'primary', to: 'replica', label: 'replicate', later: true },
      { from: 'app', to: 'replica', label: 'read: still v1', tone: 'orange' },
    ],
    caption: 'Replication is asynchronous, so a read from the replica can lag behind the write.',
  },
  'read-your-writes': {
    title: 'Read-your-writes',
    nodes: [app, primary, replica],
    arrows: [
      { from: 'app', to: 'primary', label: 'write v2' },
      { from: 'app', to: 'primary', label: 'read own write', tone: 'green' },
      { from: 'app', to: 'replica', label: 'everyone else’s reads' },
    ],
    caption: 'Send read-your-writes paths to the primary. Other reads can go to replicas.',
  },
  'shard-key': {
    title: 'Hash sharding',
    nodes: [app, shard(0), shard(1, 'user 42'), shard(2)],
    arrows: [{ from: 'app', to: 's1', label: 'hash(user_id) % 3 = 1' }],
    caption: 'The hash spreads users evenly, but a range query has to ask every shard.',
  },
  'hot-keys': {
    title: 'Hot key',
    nodes: [app, shard(0), shard(1, 'hot key', 'rose'), shard(2)],
    arrows: [
      { from: 'app', to: 's1', label: 'viral post reads', tone: 'rose' },
      { from: 'app', to: 's1', label: 'likes on the post', tone: 'rose' },
    ],
    caption: 'One viral post overloads a single shard while the others sit idle.',
  },
  'pool-connections': {
    title: 'Pool connections',
    nodes: [
      { id: 'apps', name: 'App tier', sub: '10 × 50', tone: 'blue' },
      { id: 'proxy', name: 'RDS Proxy', sub: 'or PgBouncer', tone: 'orange' },
      { id: 'pg', name: 'Postgres', holds: 'calm', tone: 'green' },
    ],
    arrows: [
      { from: 'apps', to: 'proxy', label: '500 connections' },
      { from: 'proxy', to: 'pg', label: 'a few, reused', tone: 'green' },
    ],
    caption: 'Connections are expensive. Size HikariCP sensibly and put a pooler in front of the database.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  'scaling-ladder': {
    title: 'The scaling ladder',
    layers: [
      { id: 'base', name: 'Stateless + managed DB', note: 'From day one, even at 50 req/s', focus: true },
      { id: 'queries', name: 'Fix the queries', note: 'When measurements say so', dim: true },
      { id: 'cache', name: 'Cache reads', dim: true },
      { id: 'replicas', name: 'Read replicas', dim: true },
      { id: 'shard', name: 'Shard', note: 'Last: only when forced', dim: true, tone: 'rose' },
    ],
    caption: 'Take each rung only when the current one’s bottleneck shows up in measurements.',
  },
  'cheapest-first': {
    title: 'Cheapest first',
    layers: [
      { id: 'queries', name: '1 Fix the queries', tone: 'green' },
      { id: 'pool', name: '2 Pool connections', tone: 'green' },
      { id: 'cache', name: '3 Cache reads', tone: 'green' },
      { id: 'replicas', name: '4 Read replicas', tone: 'blue' },
      { id: 'scale-up', name: '5 Scale up primary', tone: 'blue' },
      { id: 'functional', name: '6 Split by function', tone: 'orange' },
      { id: 'shard', name: '7 Shard', tone: 'rose' },
    ],
    caption: 'The database holds state, so it’s the hardest tier. Use the cheapest step that removes the bottleneck.',
  },
})

const compare = compareVisual({
  'directory-geo': {
    title: 'Two shard keys',
    sides: [{ name: 'Directory', holds: 'map' }, { name: 'Geographic', holds: 'geo', tone: 'green' }],
    rows: [
      { id: 'how', label: 'How it routes', values: ['A table maps key → shard', 'By region: EU, AU…'] },
      { id: 'good', label: 'Good for', values: ['Flexible moves, isolated tenants', 'Data residency, latency'], win: 0 },
      { id: 'watch', label: 'Watch out for', values: ['The lookup is a dependency', 'Users who move or travel'] },
    ],
    caption: 'A directory buys flexibility with a dependency; geography buys residency and latency.',
  },
})

export const scalingTheDatabase: TechnicalTopic = {
  kind: 'technical',
  id: 'scaling-the-database',
  title: 'Scaling the Database',
  summary: 'The cheapest fix first: queries, pools, replicas, then sharding and its hot keys.',
  steps: [
    {
      id: 'scaling-ladder',
      heading: 'Climb one step at a time',
      explanation:
        'Most systems grow through the same steps. Take each step only when measurements show the current step’s bottleneck.\n\nSkipping steps is the classic over-engineering mistake. A product at 50 requests per second doesn’t need sharding, but it does need **stateless instances and a managed database** from day one.',
      callout: { kind: 'watch-out', text: 'Sharding on day one is a trap. Climb only when a bottleneck forces it.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'cheapest-first',
      heading: 'The hardest tier',
      explanation:
        'The database is almost always the hardest tier to scale, because it holds state. Use the cheapest technique that removes the bottleneck, in this order:\n\n1 fix the queries · 2 pool connections · 3 cache reads · 4 add read replicas · 5 scale up the primary · 6 partition functionally · 7 shard horizontally.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'fix-queries',
      heading: 'Fix the queries first',
      explanation:
        'Add the missing index, remove **N+1 queries** (JPA `@EntityGraph`, batch fetching), paginate with **keysets** instead of `OFFSET`, and run `EXPLAIN ANALYZE`. This often buys 10x for free.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `-- OFFSET reads every skipped row, then throws it away
SELECT * FROM orders ORDER BY id LIMIT 20 OFFSET 100000;

-- Keyset: start after the last id the client saw
SELECT * FROM orders WHERE id > :lastId ORDER BY id LIMIT 20;`,
      },
    },
    {
      id: 'pool-connections',
      heading: 'Pool connections',
      explanation:
        'Postgres connections are expensive. Ten app instances with 50 connections each will exhaust a mid-sized RDS instance.\n\nUse **HikariCP** sized sensibly, plus **RDS Proxy** or **PgBouncer** in front of the database.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-replicas',
      heading: 'Cache, then read replicas',
      explanation:
        'Cache hot reads next. Then add **read replicas** for read-heavy load.\n\nReplication is asynchronous, so expect **lag**: a read from a replica can return the value from before your write.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-your-writes',
      heading: 'Writes still go to one node',
      explanation:
        'Send **read-your-writes** paths, like a user viewing what they just saved, to the primary.\n\nWrites still go to one node, so next you **scale up the primary**, then **partition functionally**: each service gets its own database (orders, users, catalogue).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'shard-key',
      heading: 'Choosing a shard key',
      explanation:
        'Sharding splits one table across many databases by a **shard key**.\n\n**Hash** (`hash(user_id) % N`, or consistent hashing) spreads load evenly, but range queries hit every shard, and re-sharding moves data unless you use consistent hashing. **Range** (`A–F`, or by date) is good for range scans and time series, but every new write lands on the latest range.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'directory-geo',
      heading: 'Directory and geographic keys',
      explanation:
        '**Directory or lookup**: a table maps each key to its shard. Moves are flexible and tenants are isolated, but the lookup service becomes a dependency.\n\n**Geographic**: EU users in eu-west, AU users in ap-southeast-2. Good for data residency and latency; watch out for users who move or travel.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'hot-keys',
      heading: 'Hot keys',
      explanation:
        'The classic sharding failure: one celebrity, one viral post or one large tenant overloads a single shard.\n\nSplit the key (`post:123#0`–`#9`), cache it aggressively, or give it a dedicated shard. Cross-shard joins and transactions become your problem, so design access patterns **before** you choose the key.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'db-ladder',
      prompt: 'A new product serves 50 requests per second. What does it need from day one?',
      options: [
        'Stateless instances and a managed database',
        'Horizontal sharding',
        'A multi-Region active-active database',
        'A dedicated shard per tenant',
      ],
      answer: 'Stateless instances and a managed database',
      explanation: 'Sharding at 50 RPS is the classic over-engineering mistake. Climb only when a bottleneck forces it.',
      stepId: 'scaling-ladder',
    },
    {
      id: 'db-first-step',
      prompt: 'RDS CPU is at 95% at peak. What’s the first thing to try?',
      options: [
        'Find and fix the slow queries: missing indexes and N+1 queries',
        'Shard the busiest table',
        'Add app instances',
        'Move to a multi-Region setup',
      ],
      answer: 'Find and fix the slow queries: missing indexes and N+1 queries',
      explanation: 'Query fixes are the cheapest step and often buy 10x for free.',
      stepId: 'fix-queries',
    },
    {
      id: 'db-connections',
      prompt: 'Ten app instances each open 50 Postgres connections. What’s the risk, and the fix?',
      options: [
        'They can exhaust a mid-sized RDS instance; pool with HikariCP plus RDS Proxy or PgBouncer',
        'No risk: Postgres connections are cheap',
        'The load balancer runs out of ports; use an NLB',
        'Replication lag grows; add a replica',
      ],
      answer: 'They can exhaust a mid-sized RDS instance; pool with HikariCP plus RDS Proxy or PgBouncer',
      explanation: 'Postgres connections are expensive. A pool in front shares a few real connections among many clients.',
      stepId: 'pool-connections',
    },
    {
      id: 'db-replica-lag',
      prompt: 'A user saves their profile, reloads, and sees the old value. Reads go to a replica. Why?',
      options: [
        'Replication is asynchronous, so the replica lags behind the write',
        'The primary rejected the write',
        'The cache key was wrong',
        'Replicas only hold indexes, not rows',
      ],
      answer: 'Replication is asynchronous, so the replica lags behind the write',
      explanation: 'Send read-your-writes paths like this one to the primary.',
      stepId: 'read-your-writes',
    },
    {
      id: 'db-functional',
      prompt: 'What does partitioning functionally mean?',
      options: [
        'Giving each service its own database: orders, users, catalogue',
        'Splitting one table across many databases by a key',
        'Adding a read replica per function',
        'Running stored procedures instead of app code',
      ],
      answer: 'Giving each service its own database: orders, users, catalogue',
      explanation: 'Splitting one table by a key is horizontal sharding, the step after this one.',
      stepId: 'read-your-writes',
    },
    {
      id: 'db-hash-weakness',
      prompt: 'What’s the main weakness of hash-based sharding?',
      options: [
        'Range queries hit every shard, and re-sharding moves data unless you use consistent hashing',
        'Every new write lands on the same shard',
        'It needs a lookup service',
        'It can’t spread load evenly',
      ],
      answer: 'Range queries hit every shard, and re-sharding moves data unless you use consistent hashing',
      explanation: 'Hashing is good at spreading load. Hot spots on the latest range are the weakness of range sharding.',
      stepId: 'shard-key',
    },
    {
      id: 'db-shard-month',
      prompt: 'You shard orders by `created_at` month. What goes wrong?',
      options: [
        'Every new write lands on the current month’s shard, and a customer’s history hits every shard',
        'Range scans become impossible',
        'Data residency rules are broken',
        'Nothing; it spreads load evenly',
      ],
      answer: 'Every new write lands on the current month’s shard, and a customer’s history hits every shard',
      explanation: 'A hash of `customer_id` spreads writes and keeps each customer’s orders together.',
      stepId: 'shard-key',
    },
    {
      id: 'db-geo',
      prompt: 'EU users’ data must stay in the EU. Which shard key strategy fits?',
      options: ['Geographic', 'Hash of user ID', 'Range by signup date', 'Round robin'],
      answer: 'Geographic',
      explanation: 'EU users in eu-west, AU users in ap-southeast-2. Watch out for users who move or travel.',
      stepId: 'directory-geo',
    },
    {
      id: 'db-hot-key',
      prompt: 'One celebrity’s posts overload a single shard. Which is a fix?',
      options: [
        'Split the key (post:123#0–#9), cache it aggressively, or give it a dedicated shard',
        'Add more shards and keep the same key',
        'Turn off replication for that shard',
        'Switch to range sharding by date',
      ],
      answer: 'Split the key (post:123#0–#9), cache it aggressively, or give it a dedicated shard',
      explanation: 'More shards don’t help: the hot key still maps to one of them.',
      stepId: 'hot-keys',
    },
  ],
}
