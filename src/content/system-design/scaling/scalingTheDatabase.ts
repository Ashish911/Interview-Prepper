import type { TechnicalTopic } from '../../../catalogue/types'
import { scalingArt } from '../../../visuals/scene/scalingMap'
import { databaseScene } from '../../../visuals/scene/scalingScenes'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "The scaling ladder" and "Scaling the database" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 *
 * Its Steps, interactive scene, tile glyphs and Questions follow docs/Design
 * ("Interview-Prepper Scaling").
 */

const scene = { kind: 'visual', visual: databaseScene } as const

export const scalingTheDatabase: TechnicalTopic = {
  kind: 'technical',
  id: 'scaling-the-database',
  title: 'Scaling the Database',
  summary: 'The cheapest fix first: queries, pools, replicas, then sharding and its hot keys.',
  art: scalingArt.database,
  steps: [
    {
      id: 'scaling-ladder',
      heading: 'Climb one step at a time',
      explanation:
        'Most systems grow through the same steps. Take each step only when measurements show the current step’s bottleneck.\n\nSkipping steps is the classic over-engineering mistake. A product at 50 requests per second doesn’t need sharding, but it does need **stateless instances and a managed database** from day one.',
      callout: { kind: 'watch-out', text: 'Sharding on day one is a trap. Climb only when a bottleneck forces it.' },
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M14 42v-8h9v8Z' },
        { tone: 'side', d: 'M26 42v-15h9v15Z' },
        { tone: 'side', d: 'M38 42v-22h9v22Z' },
        { tone: 'side', d: 'M50 42v-29h9v29Z' },
        { tone: 'side', d: 'M62 42v-36h9v36Z' },
      ],
    },
    {
      id: 'cheapest-first',
      heading: 'The hardest tier',
      explanation:
        'The database is almost always the hardest tier to scale, because it holds state. Use the cheapest technique that removes the bottleneck, in this order:\n\n1. fix the queries\n2. pool connections\n3. cache reads\n4. add read replicas\n5. scale up the primary\n6. partition functionally\n7. shard horizontally',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M8 42v-7h9v7Z' },
        { tone: 'side', d: 'M18 42v-12h9v12Z' },
        { tone: 'side', d: 'M28 42v-17h9v17Z' },
        { tone: 'side', d: 'M38 42v-22h9v22Z' },
        { tone: 'side', d: 'M48 42v-27h9v27Z' },
        { tone: 'side', d: 'M58 42v-32h9v32Z' },
        { tone: 'lit', d: 'M68 42v-38h9v38Z' },
      ],
    },
    {
      id: 'fix-queries',
      heading: 'Fix the queries first',
      explanation:
        'Add the missing index, remove **N+1 queries** (JPA `@EntityGraph`, batch fetching), paginate with **keysets** instead of `OFFSET`, and run `EXPLAIN ANALYZE`. This often buys 10x for free.',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M14 12h30M14 22h18M14 32h12' },
        { tone: 'line-lit', d: 'M52 15a10 10 0 1 0 .1 0M59 32l8 9' },
      ],
    },
    {
      id: 'pool-connections',
      heading: 'Pool connections',
      explanation:
        'Postgres connections are expensive. Ten app instances with 50 connections each will exhaust a mid-sized RDS instance.\n\nUse **HikariCP** sized sensibly, plus **RDS Proxy** or **PgBouncer** in front of the database.',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M12 10L38 24M12 20L38 25M12 30L38 26M12 40L38 27' },
        { tone: 'line-lit', d: 'M40 25.500h12' },
        { tone: 'side', d: 'M53 18v16a13 5.98 0 0 0 26 0v-16a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M53 17a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
      ],
    },
    {
      id: 'read-replicas',
      heading: 'Cache, then read replicas',
      explanation:
        'Cache hot reads next. Then add **read replicas** for read-heavy load.\n\nReplication is asynchronous, so expect **lag**: a read from a replica can return the value from before your write.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M11 14v18a13 5.98 0 0 0 26 0v-18a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M11 13a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
        { tone: 'side', d: 'M49 14v16a13 5.98 0 0 0 26 0v-16a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M49 13a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
        { tone: 'line', d: 'M40 26h7' },
      ],
    },
    {
      id: 'read-your-writes',
      heading: 'Writes still go to one node',
      explanation:
        'Send **read-your-writes** paths, like a user viewing what they just saved, to the primary.\n\nWrites still go to one node, so next you **scale up the primary**, then **partition functionally**: each service gets its own database (orders, users, catalogue).',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M26 9v18a16 7.36 0 0 0 32 0v-18a16 7.36 0 0 1 -32 0Z' },
        { tone: 'top', d: 'M26 8a16 7.36 0 1 0 32 0a16 7.36 0 1 0 -32 0Z' },
        { tone: 'lit', d: 'M26 9v18a16 7.36 0 0 0 32 0v-18a16 7.36 0 0 1 -32 0Z' },
        { tone: 'top', d: 'M26 8a16 7.36 0 1 0 32 0a16 7.36 0 1 0 -32 0Z' },
      ],
    },
    {
      id: 'shard-key',
      heading: 'Choosing a shard key',
      explanation:
        'Sharding splits one table across many databases by a **shard key**.\n\n**Hash** (`hash(user_id) % N`, or consistent hashing) spreads load evenly, but range queries hit every shard, and re-sharding moves data unless you use consistent hashing. **Range** (`A–F`, or by date) is good for range scans and time series, but every new write lands on the latest range.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M6 18v16a10 4.6000000000000005 0 0 0 20 0v-16a10 4.6000000000000005 0 0 1 -20 0Z' },
        { tone: 'top', d: 'M6 17a10 4.6000000000000005 0 1 0 20 0a10 4.6000000000000005 0 1 0 -20 0Z' },
        { tone: 'lit', d: 'M32 18v18a10 4.6000000000000005 0 0 0 20 0v-18a10 4.6000000000000005 0 0 1 -20 0Z' },
        { tone: 'top', d: 'M32 17a10 4.6000000000000005 0 1 0 20 0a10 4.6000000000000005 0 1 0 -20 0Z' },
        { tone: 'side', d: 'M58 18v16a10 4.6000000000000005 0 0 0 20 0v-16a10 4.6000000000000005 0 0 1 -20 0Z' },
        { tone: 'top', d: 'M58 17a10 4.6000000000000005 0 1 0 20 0a10 4.6000000000000005 0 1 0 -20 0Z' },
      ],
    },
    {
      id: 'directory-geo',
      heading: 'Directory and geographic keys',
      explanation:
        '**Directory or lookup**: a table maps each key to its shard. Moves are flexible and tenants are isolated, but the lookup service becomes a dependency.\n\n**Geographic**: EU users in eu-west, AU users in ap-southeast-2. Good for data residency and latency; watch out for users who move or travel.',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M12 11h26v28h-26ZM12 20h26M12 29.500h26M24 11v28' },
        { tone: 'line-lit', d: 'M64 11a14 14 0 1 0 .1 0M50 25h28M64 11c-9 9 -9 19 0 28M64 11c9 9 9 19 0 28' },
      ],
    },
    {
      id: 'hot-keys',
      heading: 'Hot keys',
      explanation:
        'The classic sharding failure: one celebrity, one viral post or one large tenant overloads a single shard.\n\nSplit the key (`post:123#0`–`#9`), cache it aggressively, or give it a dedicated shard. Cross-shard joins and transactions become your problem, so design access patterns **before** you choose the key.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M6 24v16a10 4.6000000000000005 0 0 0 20 0v-16a10 4.6000000000000005 0 0 1 -20 0Z' },
        { tone: 'top', d: 'M6 23a10 4.6000000000000005 0 1 0 20 0a10 4.6000000000000005 0 1 0 -20 0Z' },
        { tone: 'lit', d: 'M30 10v18a12 5.5200000000000005 0 0 0 24 0v-18a12 5.5200000000000005 0 0 1 -24 0Z' },
        { tone: 'top', d: 'M30 9a12 5.5200000000000005 0 1 0 24 0a12 5.5200000000000005 0 1 0 -24 0Z' },
        { tone: 'lit', d: 'M30 20v18a12 5.5200000000000005 0 0 0 24 0v-18a12 5.5200000000000005 0 0 1 -24 0Z' },
        { tone: 'top', d: 'M30 19a12 5.5200000000000005 0 1 0 24 0a12 5.5200000000000005 0 1 0 -24 0Z' },
        { tone: 'side', d: 'M58 24v16a10 4.6000000000000005 0 0 0 20 0v-16a10 4.6000000000000005 0 0 1 -20 0Z' },
        { tone: 'top', d: 'M58 23a10 4.6000000000000005 0 1 0 20 0a10 4.6000000000000005 0 1 0 -20 0Z' },
      ],
    },
  ],
  questions: [
    {
      id: 'db-ladder',
      prompt: 'A new product serves 50 requests per second. What does it need from day one?',
      options: [
        'A multi-Region active-active database',
        'Stateless instances and a managed database',
        'Horizontal sharding',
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
        'Add app instances',
        'Move to a multi-Region setup',
        'Shard the busiest table',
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
        'Replicas only hold indexes, not rows',
        'The primary rejected the write',
        'The cache key was wrong',
        'Replication is asynchronous, so the replica lags behind the write',
      ],
      answer: 'Replication is asynchronous, so the replica lags behind the write',
      explanation: 'Send read-your-writes paths like this one to the primary.',
      stepId: 'read-your-writes',
    },
    {
      id: 'db-functional',
      prompt: 'What does partitioning functionally mean?',
      options: [
        'Running stored procedures instead of app code',
        'Splitting one table across many databases by a key',
        'Giving each service its own database: orders, users, catalogue',
        'Adding a read replica per function',
      ],
      answer: 'Giving each service its own database: orders, users, catalogue',
      explanation: 'Splitting one table by a key is horizontal sharding, the step after this one.',
      stepId: 'read-your-writes',
      setup: { split: true },
    },
    {
      id: 'db-hash-weakness',
      prompt: 'What’s the main weakness of hash-based sharding?',
      options: [
        'Range queries hit every shard, and re-sharding moves data unless you use consistent hashing',
        'It needs a lookup service',
        'It can’t spread load evenly',
        'Every new write lands on the same shard',
      ],
      answer: 'Range queries hit every shard, and re-sharding moves data unless you use consistent hashing',
      explanation: 'Hashing is good at spreading load. Hot spots on the latest range are the weakness of range sharding.',
      stepId: 'shard-key',
      setup: { ask: 'range' },
    },
    {
      id: 'db-shard-month',
      prompt: 'You shard orders by created_at month. What goes wrong?',
      options: [
        'Nothing; it spreads load evenly',
        'Data residency rules are broken',
        'Every new write lands on the current month’s shard, and a customer’s history hits every shard',
        'Range scans become impossible',
      ],
      answer: 'Every new write lands on the current month’s shard, and a customer’s history hits every shard',
      explanation: 'A hash of customer_id spreads writes and keeps each customer’s orders together.',
      stepId: 'shard-key',
      setup: { key: 'range' },
    },
    {
      id: 'db-geo',
      prompt: 'EU users’ data must stay in the EU. Which shard key strategy fits?',
      options: [
        'Geographic',
        'Round robin',
        'Range by signup date',
        'Hash of user ID',
      ],
      answer: 'Geographic',
      explanation: 'EU users in eu-west, AU users in ap-southeast-2. Watch out for users who move or travel.',
      stepId: 'directory-geo',
      setup: { m: 'geo' },
    },
    {
      id: 'db-hot-key',
      prompt: 'One celebrity’s posts overload a single shard. Which is a fix?',
      options: [
        'Add more shards and keep the same key',
        'Switch to range sharding by date',
        'Turn off replication for that shard',
        'Split the key (post:123#0–#9), cache it aggressively, or give it a dedicated shard',
      ],
      answer: 'Split the key (post:123#0–#9), cache it aggressively, or give it a dedicated shard',
      explanation: 'More shards don’t help: the hot key still maps to one of them.',
      stepId: 'hot-keys',
      setup: { fix: 'more' },
    },
  ],
}
