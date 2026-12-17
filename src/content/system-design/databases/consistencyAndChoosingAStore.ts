import type { TechnicalTopic } from '../../../catalogue/types'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "Consistency models, CAP and PACELC" and
 * "Choosing a database: SQL vs NoSQL" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it. The CAP Theorem Module goes deeper on CAP.
 */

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
    },
    {
      id: 'spectrum',
      heading: 'Strongest to weakest',
      explanation:
        '**Linearizable**: behaves like one copy (balances, inventory, leader election). **Sequential**: everyone sees one order (replicated logs). **Causal**: cause before effect, like a reply after its comment (chat). **Read-your-writes**: you see your own writes (profile edits). **Monotonic reads**: never older after newer (feeds). **Eventual**: converge if writes stop (like counts).',
    },
    {
      id: 'acid-base',
      heading: 'ACID and BASE',
      explanation:
        '**ACID** (Atomicity, Consistency, Isolation, Durability) is the relational promise inside one database. **BASE** (Basically Available, Soft state, Eventually consistent) describes many NoSQL systems.\n\nThe C in ACID (constraints hold) is not the C in CAP (all replicas agree).',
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
    },
    {
      id: 'polyglot',
      heading: 'Polyglot persistence',
      explanation:
        'Real systems combine stores: Postgres as the source of truth for orders, Redis for sessions and carts, OpenSearch for search, S3 plus Redshift for analytics, kept in sync by CDC or events.\n\nNever run heavy analytics on your production primary. Replicate to a warehouse (ETL or CDC) so reports can’t slow checkout.',
    },
    {
      id: 'dynamodb',
      heading: 'DynamoDB in one paragraph',
      explanation:
        'Design for **access patterns first**, not entities. A high-cardinality **partition key**, a **sort key** for ranges, **GSIs** for secondary access patterns. **Single-table design** stores several entity types under shared keys so one query returns a whole aggregate.\n\nHot partitions are the main failure mode, though adaptive capacity softens them.',
    },
  ],
  questions: [
    {
      id: 'cst-per-data',
      prompt: 'At what level should you state a consistency choice?',
      options: ['For each kind of data', 'Once for the whole system', 'Per database vendor', 'Per region'],
      answer: 'For each kind of data',
      explanation: 'A balance and a like count need very different guarantees.',
      stepId: 'per-data',
    },
    {
      id: 'cst-causal',
      prompt: 'Which model guarantees a reply is never seen before the comment it answers?',
      options: ['Causal', 'Eventual', 'Monotonic reads', 'Read-your-writes'],
      answer: 'Causal',
      explanation: 'Cause is seen before effect: comment threads and chat.',
      stepId: 'spectrum',
    },
    {
      id: 'cst-eventual',
      prompt: 'Which consistency model suits like counts and view counts?',
      options: ['Eventual', 'Linearizable', 'Sequential', 'Serializable'],
      answer: 'Eventual',
      explanation: 'Replicas converge if writes stop, and a slightly stale count harms nobody.',
      stepId: 'spectrum',
    },
    {
      id: 'cst-acid-c',
      prompt: 'How does the C in ACID differ from the C in CAP?',
      options: [
        'ACID’s C means constraints hold; CAP’s C means all replicas agree',
        'They mean the same thing',
        'ACID’s C means caching; CAP’s means concurrency',
        'CAP has no C',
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
        'Serializable: nothing',
        'Repeatable read: write skew',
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
        'An atomic `UPDATE ... SET stock = stock - 1 WHERE stock > 0`',
        'Read the stock, subtract in code, then write it back',
        'Cache the stock in Redis with a TTL',
        'Use eventual consistency',
      ],
      answer: 'An atomic `UPDATE ... SET stock = stock - 1 WHERE stock > 0`',
      explanation: 'Optimistic locking (@Version) or SELECT ... FOR UPDATE also work.',
      stepId: 'isolation',
    },
    {
      id: 'cst-nosql-reason',
      prompt: 'Which is a valid reason to pick something other than Postgres?',
      options: [
        '200k writes per second keyed by device ID, with no joins',
        'NoSQL scales better',
        'It’s newer',
        'The team wants to try it',
      ],
      answer: '200k writes per second keyed by device ID, with no joins',
      explanation: 'Name an access pattern or a scale the relational default can’t serve.',
      stepId: 'default-postgres',
    },
    {
      id: 'cst-olap',
      prompt: 'Reports are slowing checkout on the production primary. What do you do?',
      options: [
        'Replicate to a warehouse with ETL or CDC and run reports there',
        'Run reports at night on the primary',
        'Add an index per report',
        'Cache the reports in the browser',
      ],
      answer: 'Replicate to a warehouse with ETL or CDC and run reports there',
      explanation: 'OLTP and OLAP belong on different stores.',
      stepId: 'polyglot',
    },
    {
      id: 'cst-dynamo',
      prompt: 'What does DynamoDB design start from?',
      options: ['Access patterns', 'Entities and their relationships', 'Normalised tables', 'Joins'],
      answer: 'Access patterns',
      explanation: 'Then a high-cardinality partition key, a sort key for ranges, and GSIs.',
      stepId: 'dynamodb',
    },
  ],
}
