import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "Consistency models, CAP and PACELC" and
 * "Choosing a database: SQL vs NoSQL" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it. The CAP Theorem Module goes deeper on CAP.
 */

const compare = compareVisual({
  'per-data': {
    title: 'During a partition',
    sides: [{ name: 'CP', holds: 'C', tone: 'blue' }, { name: 'AP', holds: 'A', tone: 'green' }],
    rows: [
      { id: 'does', label: 'What it does', values: ['Refuses some requests', 'Answers, maybe stale'] },
      { id: 'examples', label: 'Examples', values: ['etcd, ZooKeeper, Spanner', 'Cassandra, Couchbase'] },
      { id: 'more', label: 'Also', values: ['HBase, Mongo majority', 'DynamoDB default reads'] },
    ],
    caption: 'Decide how stale a read may be for each kind of data, not once for the whole system.',
  },
  'acid-base': {
    title: 'ACID and BASE',
    sides: [{ name: 'ACID', holds: 'SQL', tone: 'blue' }, { name: 'BASE', holds: 'NoSQL', tone: 'orange' }],
    rows: [
      { id: 'stands', label: 'Stands for', values: ['Atomic, Consistent, Isolated, Durable', 'Basically Available, Soft state, Eventual'] },
      { id: 'where', label: 'Found in', values: ['One relational database', 'Many NoSQL systems'] },
      { id: 'c', label: 'Its “C” means', values: ['Constraints hold', 'Eventually consistent'] },
    ],
    caption: 'The C in ACID (constraints hold) is not the C in CAP (all replicas agree).',
  },
})

const stack = stackVisual({
  spectrum: {
    title: 'Consistency models',
    layers: [
      { id: 'eventual', name: 'Eventual', note: 'Like counts', tone: 'paper' },
      { id: 'monotonic', name: 'Monotonic reads', note: 'Feeds: never older after newer', tone: 'paper' },
      { id: 'ryw', name: 'Read-your-writes', note: 'Profile edits', tone: 'green' },
      { id: 'causal', name: 'Causal', note: 'Chat: reply after its comment', tone: 'green' },
      { id: 'sequential', name: 'Sequential', note: 'Replicated logs: one order', tone: 'blue' },
      { id: 'linearizable', name: 'Linearizable', note: 'Balances, inventory, elections', tone: 'violet', focus: true },
    ],
    caption: 'Stronger models cost latency and availability. Pick the weakest each kind of data can live with.',
  },
})

const board = boardVisual({
  'default-postgres': {
    title: 'Beyond Postgres',
    items: [
      { id: 'kv', name: 'Key–value', detail: 'DynamoDB, Redis: access by key at scale', tone: 'orange' },
      { id: 'document', name: 'Document', detail: 'MongoDB: read one aggregate, loose schema', tone: 'green' },
      { id: 'wide', name: 'Wide-column', detail: 'Cassandra: write-heavy time series', tone: 'blue' },
      { id: 'graph', name: 'Graph', detail: 'Neo4j: deep relationship traversal', tone: 'violet' },
      { id: 'search', name: 'Search', detail: 'OpenSearch: never the source of truth', tone: 'paper' },
      { id: 'olap', name: 'OLAP', detail: 'Redshift, BigQuery: billions of rows', tone: 'paper' },
    ],
    caption: 'Default to Postgres; switch only when you can name the access pattern it can’t serve.',
  },
  dynamodb: {
    title: 'DynamoDB design',
    items: [
      { id: 'patterns', name: 'Access patterns first', detail: 'Not entities', holds: '1', tone: 'violet' },
      { id: 'pk', name: 'Partition key', detail: 'High cardinality, so load spreads', holds: 'PK', tone: 'blue' },
      { id: 'sk', name: 'Sort key', detail: 'Ranges within one partition', holds: 'SK', tone: 'blue' },
      { id: 'gsi', name: 'GSIs', detail: 'Secondary access patterns', tone: 'green' },
      { id: 'hot', name: 'Hot partitions', detail: 'The main failure mode', mark: 'WATCH', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Single-table design stores several entity types under shared keys, so one query returns an aggregate.',
  },
})

const flow = cacheFlowVisual({
  polyglot: {
    title: 'Polyglot persistence',
    nodes: [
      { id: 'app', name: 'App', tone: 'violet' },
      { id: 'redis', name: 'Redis', holds: 'carts', tone: 'orange' },
      { id: 'pg', name: 'Postgres', holds: 'orders', tone: 'blue' },
      { id: 'search', name: 'Search', sub: 'OpenSearch', tone: 'green' },
      { id: 'warehouse', name: 'Warehouse', sub: 'Redshift', tone: 'paper' },
    ],
    arrows: [
      { from: 'app', to: 'redis', label: 'session' },
      { from: 'app', to: 'pg', label: 'write order' },
      { from: 'pg', to: 'search', label: 'CDC', later: true },
      { from: 'pg', to: 'warehouse', label: 'CDC / ETL', later: true },
    ],
    caption: 'Postgres stays the source of truth; the rest are fed from it, so reports never slow checkout.',
  },
})

export const consistencyAndChoosingAStore: TechnicalTopic = {
  kind: 'technical',
  id: 'consistency-and-choosing-a-store',
  title: 'Consistency and Choosing a Store',
  summary: 'The consistency spectrum, ACID and isolation levels, and when to pick something other than Postgres.',
  steps: [
    {
      id: 'per-data',
      heading: 'How stale may a read be?',
      explanation:
        'Once data lives on more than one node, decide how stale a read may be, **for each kind of data**, not once for the whole system.\n\nDuring a partition it’s CP or AP. **CP**: HBase, ZooKeeper, etcd, Spanner, MongoDB with majority writes refuse some requests. **AP**: Cassandra, DynamoDB’s default reads, Couchbase answer with possibly stale data. **PACELC** adds the everyday trade: latency or consistency.',
      callout: { kind: 'key-idea', text: 'The CAP Theorem Module goes deeper on CAP and PACELC.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'spectrum',
      heading: 'Strongest to weakest',
      explanation:
        '**Linearizable**: behaves like one copy (balances, inventory, leader election). **Sequential**: everyone sees one order (replicated logs). **Causal**: cause before effect, like a reply after its comment (chat). **Read-your-writes**: you see your own writes (profile edits). **Monotonic reads**: never older after newer (feeds). **Eventual**: converge if writes stop (like counts).',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'acid-base',
      heading: 'ACID and BASE',
      explanation:
        '**ACID** (Atomicity, Consistency, Isolation, Durability) is the relational promise inside one database. **BASE** (Basically Available, Soft state, Eventually consistent) describes many NoSQL systems.\n\nThe C in ACID (constraints hold) is not the C in CAP (all replicas agree).',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'isolation',
      heading: 'Isolation levels',
      explanation:
        '**Read committed** (the Postgres default) prevents dirty reads, but allows non-repeatable reads and lost updates. **Repeatable read** (the MySQL InnoDB default) prevents non-repeatable reads, but allows write skew. **Serializable** prevents everything, at a cost in throughput and retries.\n\nFor counters and stock, use an atomic update, optimistic locking (`@Version`) or `SELECT ... FOR UPDATE`.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `-- Atomic: never sells stock you don't have
UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock > 0;`,
      },
    },
    {
      id: 'default-postgres',
      heading: 'Default to relational',
      explanation:
        'Default to Postgres. Pick something else only when you can name the access pattern or scale it can’t serve. “NoSQL scales better” isn’t an argument; “200k writes per second keyed by device ID, with no joins” is.\n\n**Key–value** (DynamoDB, Redis): known access by key at huge scale. **Document** (MongoDB): flexible schema, read as one aggregate. **Wide-column** (Cassandra): write-heavy time series. **Graph** (Neo4j): deep relationship traversal. **Search** (OpenSearch): full-text, never the source of truth. **OLAP** (Redshift, BigQuery): aggregates over billions of rows.',
      callout: { kind: 'watch-out', text: '“NoSQL scales better” is not a reason. Name the access pattern.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'polyglot',
      heading: 'Polyglot persistence',
      explanation:
        'Real systems combine stores: Postgres as the source of truth for orders, Redis for sessions and carts, OpenSearch for search, S3 plus Redshift for analytics, kept in sync by CDC or events.\n\nNever run heavy analytics on your production primary. Replicate to a warehouse (ETL or CDC) so reports can’t slow checkout.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dynamodb',
      heading: 'DynamoDB in one paragraph',
      explanation:
        'Design for **access patterns first**, not entities. A high-cardinality **partition key**, a **sort key** for ranges, **GSIs** for secondary access patterns. **Single-table design** stores several entity types under shared keys so one query returns a whole aggregate.\n\nHot partitions are the main failure mode, though adaptive capacity softens them.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'cst-per-data',
      prompt: 'At what level should you state a consistency choice?',
      options: ['Per database vendor', 'Once for the whole system', 'For each kind of data', 'Per region'],
      answer: 'For each kind of data',
      explanation: 'A balance and a like count need very different guarantees.',
      stepId: 'per-data',
    },
    {
      id: 'cst-causal',
      prompt: 'Which model guarantees a reply is never seen before the comment it answers?',
      options: ['Monotonic reads', 'Eventual', 'Read-your-writes', 'Causal'],
      answer: 'Causal',
      explanation: 'Cause is seen before effect: comment threads and chat.',
      stepId: 'spectrum',
    },
    {
      id: 'cst-eventual',
      prompt: 'Which consistency model suits like counts and view counts?',
      options: ['Sequential', 'Serializable', 'Linearizable', 'Eventual'],
      answer: 'Eventual',
      explanation: 'Replicas converge if writes stop, and a slightly stale count harms nobody.',
      stepId: 'spectrum',
    },
    {
      id: 'cst-acid-c',
      prompt: 'How does the C in ACID differ from the C in CAP?',
      options: [
        'They mean the same thing',
        'CAP has no C',
        'ACID’s C means constraints hold; CAP’s C means all replicas agree',
        'ACID’s C means caching; CAP’s means concurrency',
      ],
      answer: 'ACID’s C means constraints hold; CAP’s C means all replicas agree',
      explanation: 'A system can be ACID on one node without being consistent across replicas.',
      stepId: 'acid-base',
    },
    {
      id: 'cst-pg-default',
      prompt: 'What is Postgres’s default isolation level, and what does it still allow?',
      options: [
        'Read committed: non-repeatable reads and lost updates',
        'Repeatable read: write skew',
        'Serializable: nothing',
        'Read uncommitted: dirty reads',
      ],
      answer: 'Read committed: non-repeatable reads and lost updates',
      explanation: 'MySQL InnoDB defaults to repeatable read.',
      stepId: 'isolation',
    },
    {
      id: 'cst-stock',
      prompt: 'How do you decrement stock safely under concurrency?',
      options: [
        'Use eventual consistency',
        'Read the stock, subtract in code, then write it back',
        'An atomic `UPDATE ... SET stock = stock - 1 WHERE stock > 0`',
        'Cache the stock in Redis with a TTL',
      ],
      answer: 'An atomic `UPDATE ... SET stock = stock - 1 WHERE stock > 0`',
      explanation: 'Optimistic locking (@Version) or SELECT ... FOR UPDATE also work.',
      stepId: 'isolation',
    },
    {
      id: 'cst-nosql-reason',
      prompt: 'Which is a valid reason to pick something other than Postgres?',
      options: [
        'The team wants to try it',
        '200k writes per second keyed by device ID, with no joins',
        'It’s newer',
        'NoSQL scales better',
      ],
      answer: '200k writes per second keyed by device ID, with no joins',
      explanation: 'Name an access pattern or a scale the relational default can’t serve.',
      stepId: 'default-postgres',
    },
    {
      id: 'cst-olap',
      prompt: 'Reports are slowing checkout on the production primary. What do you do?',
      options: [
        'Cache the reports in the browser',
        'Run reports at night on the primary',
        'Replicate to a warehouse with ETL or CDC and run reports there',
        'Add an index per report',
      ],
      answer: 'Replicate to a warehouse with ETL or CDC and run reports there',
      explanation: 'OLTP and OLAP belong on different stores.',
      stepId: 'polyglot',
    },
    {
      id: 'cst-dynamo',
      prompt: 'What does DynamoDB design start from?',
      options: ['Joins', 'Normalised tables', 'Entities and their relationships', 'Access patterns'],
      answer: 'Access patterns',
      explanation: 'Then a high-cardinality partition key, a sort key for ranges, and GSIs.',
      stepId: 'dynamodb',
    },
  ],
}
