import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "Indexing and query optimisation" and
 * "Connection pooling" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

const pods: FlowNode = { id: 'pods', name: '50 pods', sub: 'pool of 20 each', tone: 'blue' }
const pg = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'pg', name: 'Postgres', holds, tone })

const frames: Record<string, FlowFrame> = {
  'pool-trap': {
    title: 'The scaling trap',
    nodes: [pods, pg('1,000', 'rose')],
    arrows: [
      { from: 'pods', to: 'pg', label: 'pools of 20, times 50', tone: 'rose' },
      { from: 'pg', to: 'pods', label: 'too many connections', tone: 'rose' },
    ],
    caption: 'Autoscaling the app tier can take the database down without a single slow query.',
  },
  'two-layers': {
    title: 'Two layers of pooling',
    nodes: [pods, { id: 'bouncer', name: 'PgBouncer', sub: 'transaction mode', tone: 'paper' }, pg('few')],
    arrows: [
      { from: 'pods', to: 'bouncer', label: 'many client connections' },
      { from: 'bouncer', to: 'pg', label: 'a few server connections', tone: 'green' },
    ],
    caption: 'HikariCP reuses connections inside each pod; PgBouncer multiplexes all pods onto a few.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  'b-tree': {
    title: '10 million rows',
    scale: 'log',
    bars: [
      { id: 'scan', name: 'Full table scan', value: 10_000_000, label: 'O(n)', tone: 'rose' },
      { id: 'btree', name: 'B-tree lookup', value: 24, label: 'O(log n)', tone: 'green' },
    ],
    caption: 'A missing index is the cheapest win: seconds become milliseconds, with no new hardware.',
  },
  'n-plus-one': {
    title: 'Loading 100 orders',
    bars: [
      { id: 'lazy', name: 'Lazy ORM (N+1)', value: 101, label: '101 queries', tone: 'rose' },
      { id: 'join', name: 'JOIN FETCH', value: 1, label: '1 query', tone: 'green' },
    ],
    caption: 'One query for the orders, then one per customer. Fetch them together: JOIN FETCH, @EntityGraph or include.',
  },
})

const board = boardVisual({
  'index-types': {
    title: 'Index types',
    items: [
      { id: 'hash', name: 'Hash', detail: 'Exact equality only', tone: 'paper' },
      { id: 'composite', name: 'Composite', detail: '(tenant_id, status, created_at)', tone: 'blue' },
      { id: 'covering', name: 'Covering', detail: 'Answers from the index alone: INCLUDE', tone: 'blue' },
      { id: 'partial', name: 'Partial', detail: 'A hot subset: WHERE status = ‘OPEN’', tone: 'green' },
      { id: 'gin', name: 'GIN', detail: 'Arrays, JSONB, full-text', tone: 'violet' },
      { id: 'lsm', name: 'LSM-tree engines', detail: 'Cassandra, RocksDB: very high writes', tone: 'orange' },
    ],
    caption: 'B-trees are the default; each other type serves one query shape.',
  },
  'leftmost-prefix': {
    title: 'Index on (a, b, c)',
    items: [
      { id: 'a', name: 'WHERE a = ?', mark: 'USES IT', tone: 'green', markTone: 'green' },
      { id: 'ab', name: 'WHERE a = ? AND b = ?', mark: 'USES IT', tone: 'green', markTone: 'green' },
      { id: 'abc', name: 'WHERE a, b and c', mark: 'USES IT', tone: 'green', markTone: 'green' },
      { id: 'b', name: 'WHERE b = ?', detail: 'No leftmost column: the index can’t help', mark: 'SCAN', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Equality columns first, the range or sort column last. Every extra index slows writes.',
  },
  'pool-size': {
    title: 'Sizing the pool',
    items: [
      { id: 'start', name: 'Start small', detail: 'A small multiple of the DB’s CPU cores', mark: 'START', tone: 'green', markTone: 'green' },
      { id: 'bigger', name: 'Bigger isn’t faster', detail: 'Connections fight over CPU and locks', mark: 'TRAP', tone: 'rose', markTone: 'rose' },
      { id: 'watch', name: 'Watch the pool', detail: 'Wait time and active connections', tone: 'blue' },
      { id: 'lambda', name: 'Lambda bursts', detail: 'Thousands of connections: put RDS Proxy between', mark: 'PROXY', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Start small and tune with load tests, not intuition.',
  },
})

export const indexesAndPools: TechnicalTopic = {
  kind: 'technical',
  id: 'indexes-and-connection-pools',
  title: 'Indexes, Queries and Connection Pools',
  summary: 'B-trees, composite indexes, the N+1 problem, keyset pagination, and pooling connections.',
  steps: [
    {
      id: 'b-tree',
      heading: 'The cheapest win',
      explanation:
        'A missing index is the cheapest scaling win: a query scanning 10 million rows can drop from seconds to milliseconds, with no extra hardware.\n\nA **B-tree** is a sorted, balanced tree of keys pointing to rows: lookups cost **O(log n)** instead of O(n), and range queries work because the leaves are sorted and linked. Most relational indexes (Postgres, InnoDB) are B-trees.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'index-types',
      heading: 'Index types',
      explanation:
        '**Hash**: exact equality only. **Composite**: filters on several columns, like `(tenant_id, status, created_at)`. **Covering**: answers a query from the index alone (`INCLUDE (total)`). **Partial**: indexes a hot subset (`WHERE status = \'OPEN\'`). **GIN**: arrays, JSONB, full-text. **LSM-tree** storage engines (Cassandra, RocksDB): very high write throughput.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'leftmost-prefix',
      heading: 'The leftmost-prefix rule',
      explanation:
        'A composite index on `(a, b, c)` helps queries filtering on `a`, `a,b` or `a,b,c`. It does **not** help a query filtering only on `b`. Put equality columns first and the range or sort column last.\n\nIndexes aren’t free: every insert and update must update every index. Index your real query patterns, then drop unused ones.',
      callout: { kind: 'watch-out', text: 'Too many indexes slow writes and use memory.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'query-workflow',
      heading: 'Finding slow queries',
      explanation:
        '1 Find them: `pg_stat_statements`, the MySQL slow query log, RDS Performance Insights. 2 `EXPLAIN ANALYZE`: look for sequential scans on big tables, bad row estimates, nested loops over large sets. 3 Add or reshape an index, then measure again. 4 Rewrite when an index can’t help: no `SELECT *`, no functions on indexed columns, keyset instead of `OFFSET` pagination.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `-- Keyset pagination: stays fast on page 10,000
SELECT id, created_at, total
FROM orders
WHERE tenant_id = $1 AND (created_at, id) < ($2, $3)
ORDER BY created_at DESC, id DESC
LIMIT 50;`,
      },
    },
    {
      id: 'n-plus-one',
      heading: 'The N+1 problem',
      explanation:
        'An ORM loads 100 orders, then fires 100 more queries for each order’s customer. One of the most common real-world database problems.\n\nIn Spring Data JPA, fix it with `JOIN FETCH`, `@EntityGraph` or batch fetching. In Node with Prisma, use `include`.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'pool-trap',
      heading: 'Connections are expensive',
      explanation:
        'In Postgres every connection is a separate OS process using several MB of RAM, and performance usually degrades well before `max_connections`.\n\n**The scaling trap**: 50 app pods × a pool of 20 = 1,000 connections, more than many databases handle well.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'two-layers',
      heading: 'Two layers of pooling',
      explanation:
        '**In the app**: HikariCP (the Spring Boot default), `pg` Pool, Prisma’s pool. **In front of the DB**: PgBouncer, RDS Proxy, ProxySQL multiplex many clients onto a few server connections.\n\nPgBouncer **transaction mode** lends a connection only for a transaction’s length, the biggest win, but breaks session-level prepared statements and advisory locks. **Session mode** holds one per client session.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'pool-size',
      heading: 'Sizing the pool',
      explanation:
        'Start at a **small multiple of the database’s CPU cores**, then tune with load tests. A bigger pool isn’t faster: past a point, connections fight over CPU and locks. Watch pool wait time and active connections.\n\nLambda can open thousands of connections in a burst, so put RDS Proxy (or a data API) between them.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'idx-btree',
      prompt: 'What does a B-tree index change about a lookup’s cost?',
      options: ['O(n) becomes O(log n)', 'O(log n) becomes O(1)', 'O(1) becomes O(n)', 'Nothing; it only helps sorting'],
      answer: 'O(n) becomes O(log n)',
      explanation: 'It’s a sorted, balanced tree, and its linked leaves also make range queries work.',
      stepId: 'b-tree',
    },
    {
      id: 'idx-leftmost',
      prompt: 'An index on `(a, b, c)` exists. Which query can it NOT help?',
      options: ['One filtering only on b', 'One filtering on a', 'One filtering on a and b', 'One filtering on a, b and c'],
      answer: 'One filtering only on b',
      explanation: 'The leftmost-prefix rule: the index helps a, a,b and a,b,c.',
      stepId: 'leftmost-prefix',
    },
    {
      id: 'idx-partial',
      prompt: 'Which index type covers only a hot subset, like open orders?',
      options: ['Partial', 'Covering', 'Hash', 'GIN'],
      answer: 'Partial',
      explanation: 'For example `WHERE status = \'OPEN\'`.',
      stepId: 'index-types',
    },
    {
      id: 'idx-cost',
      prompt: 'What’s the cost of adding many indexes?',
      options: ['Slower writes and more memory', 'Slower reads', 'Lost data', 'Nothing'],
      answer: 'Slower writes and more memory',
      explanation: 'Every insert and update must update every index.',
      stepId: 'leftmost-prefix',
    },
    {
      id: 'idx-n-plus-one',
      prompt: 'An ORM loads 100 orders, then runs one query per order for its customer. How do you fix it in Spring Data JPA?',
      options: ['JOIN FETCH, @EntityGraph or batch fetching', 'A bigger connection pool', 'OFFSET pagination', 'A read replica'],
      answer: 'JOIN FETCH, @EntityGraph or batch fetching',
      explanation: 'That’s the N+1 problem. In Prisma, use include.',
      stepId: 'n-plus-one',
    },
    {
      id: 'idx-keyset',
      prompt: 'Why replace OFFSET pagination with keyset pagination?',
      options: [
        'Keyset stays fast on deep pages, like page 10,000',
        'OFFSET doesn’t work with indexes at all',
        'Keyset returns more rows per page',
        'OFFSET is not valid SQL in Postgres',
      ],
      answer: 'Keyset stays fast on deep pages, like page 10,000',
      explanation: 'It continues from the last row seen instead of counting past all the earlier ones.',
      stepId: 'query-workflow',
    },
    {
      id: 'idx-pool-trap',
      prompt: '50 pods each have a pool of 20 connections. What’s the danger?',
      options: [
        '1,000 connections, more than many databases handle well',
        'Too few connections for the load',
        'HikariCP refuses to start',
        'Nothing: pools always share connections across pods',
      ],
      answer: '1,000 connections, more than many databases handle well',
      explanation: 'Autoscaling the app tier can take the database down without a single slow query.',
      stepId: 'pool-trap',
    },
    {
      id: 'idx-transaction-mode',
      prompt: 'What does PgBouncer’s transaction mode break?',
      options: [
        'Session features such as session-level prepared statements and advisory locks',
        'Transactions',
        'SSL',
        'Read replicas',
      ],
      answer: 'Session features such as session-level prepared statements and advisory locks',
      explanation: 'It lends a connection only for one transaction, the biggest win, so check your driver.',
      stepId: 'two-layers',
    },
    {
      id: 'idx-pool-size',
      prompt: 'Where should a database connection pool’s size start?',
      options: [
        'A small multiple of the database’s CPU cores, tuned with load tests',
        'As large as max_connections allows',
        'One connection per user',
        'Exactly 100',
      ],
      answer: 'A small multiple of the database’s CPU cores, tuned with load tests',
      explanation: 'A bigger pool isn’t faster: past a point connections fight over CPU and locks.',
      stepId: 'pool-size',
    },
  ],
}
