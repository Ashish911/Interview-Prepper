import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "Transactions across services and shards"
 * and "Interview playbook and cheat sheet" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const svc = (id: string, name: string, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id, name, holds, tone })

const frames: Record<string, FlowFrame> = {
  saga: {
    title: 'Saga with compensation',
    nodes: [svc('stock', 'Inventory', 'held'), svc('pay', 'Payment', 'charged'), svc('ship', 'Shipping', 'failed', 'rose')],
    arrows: [
      { from: 'stock', to: 'pay', label: 'stock held, now charge' },
      { from: 'pay', to: 'ship', label: 'create shipment' },
      { from: 'ship', to: 'pay', label: 'failed: refund card', tone: 'rose' },
      { from: 'pay', to: 'stock', label: 'release stock', tone: 'rose' },
    ],
    caption: 'Each step has a compensating action that undoes it when a later step fails.',
  },
  'dual-write': {
    title: 'The dual-write gap',
    nodes: [svc('app', 'App'), svc('db', 'Database', 'PAID', 'green'), svc('kafka', 'Kafka', 'nothing', 'rose')],
    arrows: [
      { from: 'app', to: 'db', label: 'commit: order PAID' },
      { from: 'app', to: 'kafka', label: 'crash before publish', tone: 'rose' },
    ],
    caption: 'The app crashed between the two writes, so the database and the stream disagree forever.',
  },
  'outbox-flow': {
    title: 'Transactional outbox',
    nodes: [svc('app', 'App'), svc('db', 'Database', 'both', 'green'), svc('cdc', 'Debezium', undefined, 'paper'), svc('kafka', 'Kafka', 'event', 'orange')],
    arrows: [
      { from: 'app', to: 'db', label: 'order + outbox row, one tx' },
      { from: 'cdc', to: 'db', label: 'tail the WAL', later: true },
      { from: 'cdc', to: 'kafka', label: 'publish OrderPaid', later: true },
    ],
    caption: 'The event commits with the change. The relay may publish twice, so consumers must be idempotent.',
  },
  'two-phase-commit': {
    title: 'Two-phase commit',
    nodes: [
      { id: 'coord', name: 'Coordinator', tone: 'violet' },
      { id: 'orders', name: 'Orders DB', holds: 'locked', tone: 'orange' },
      { id: 'payments', name: 'Pay DB', holds: 'locked', tone: 'orange' },
    ],
    arrows: [
      { from: 'coord', to: 'orders', label: 'prepare' },
      { from: 'coord', to: 'payments', label: 'prepare' },
      { from: 'coord', to: 'orders', label: 'commit', tone: 'green' },
      { from: 'coord', to: 'payments', label: 'commit', tone: 'green' },
    ],
    caption: 'Atomic, but both hold locks while they wait, and a coordinator crash can leave them blocked.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'no-acid': {
    title: 'Three tools',
    items: [
      { id: '2pc', name: 'Two-phase commit', detail: 'Atomic, but blocking between services', mark: 'AVOID', tone: 'rose', markTone: 'rose' },
      { id: 'saga', name: 'Saga', detail: 'Local steps, with compensations', mark: 'USUAL', tone: 'green', markTone: 'green' },
      { id: 'outbox', name: 'Outbox', detail: 'Change and event in one local commit', mark: 'USUAL', tone: 'green', markTone: 'green' },
    ],
    caption: 'One ACID transaction can’t span databases. The usual answer is a saga plus the outbox pattern.',
  },
  'interview-script': {
    title: 'The database script',
    items: [
      { id: 'estimate', name: 'Estimate', detail: 'Users → RPS → read:write → data per year', holds: '1', tone: 'blue' },
      { id: 'model', name: 'Model', detail: 'Entities, top 3 queries, what needs strong', holds: '2', tone: 'blue' },
      { id: 'store', name: 'Pick the store', detail: 'Relational by default', holds: '3', tone: 'green' },
      { id: 'reads', name: 'Scale reads', detail: 'Indexes → cache → replicas (say the lag)', holds: '4', tone: 'orange' },
      { id: 'writes', name: 'Scale writes', detail: 'Partition → shard (name the key) → queue', holds: '5', tone: 'rose' },
    ],
    caption: 'Schema changes without downtime: expand and contract, one release at a time.',
  },
})

const timeline = timelineVisual({
  'saga-isolation': {
    title: 'Visible in between',
    ends: ['order placed', 'confirmed'],
    events: [
      { id: 'created', at: 0.05, label: 'order created', tone: 'blue' },
      { id: 'peek', at: 0.4, label: 'others read it', detail: 'half-finished', tone: 'rose' },
      { id: 'paid', at: 0.7, label: 'payment ok', tone: 'green' },
      { id: 'done', at: 0.95, label: 'CONFIRMED', tone: 'green' },
    ],
    ranges: [{ id: 'pending', from: 0.05, to: 0.7, label: 'PENDING_PAYMENT', tone: 'orange' }],
    caption: 'Sagas give eventual consistency, not isolation. Model the in-between state so others can handle it.',
  },
})

export const transactionsAcrossServices: TechnicalTopic = {
  kind: 'technical',
  id: 'transactions-across-services',
  title: 'Transactions Across Services',
  summary: 'Why 2PC is avoided, sagas and compensation, the dual-write problem, and the outbox.',
  steps: [
    {
      id: 'no-acid',
      heading: 'One ACID transaction can’t cover it',
      explanation:
        'Once data spans several databases, one ACID transaction can’t cover it. You have three tools, and in practice the answer is usually **a saga plus the outbox pattern**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'two-phase-commit',
      heading: 'Two-phase commit',
      explanation:
        'A coordinator asks every participant to **prepare**, then tells them all to **commit**. It gives atomicity, but participants hold locks while they wait, and a coordinator crash can leave them blocked.\n\nFine inside one database cluster (Spanner and CockroachDB do a version of it internally); avoided between microservices.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'saga',
      heading: 'Sagas',
      explanation:
        'Split the business transaction into **local transactions**, each with a **compensating action** that undoes it. Reserve stock → charge card → create shipment; if the shipment fails, refund the card and release the stock.\n\n**Choreography**: each service reacts to the previous event; loosely coupled, but hard to see the whole flow. **Orchestration**: a coordinator (Step Functions, Temporal, Camunda) directs each step; explicit and observable, but one more component.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'saga-isolation',
      heading: 'No isolation',
      explanation:
        'Sagas give **eventual consistency, not isolation**. Other requests can see the half-finished state, so design for it with states such as `PENDING_PAYMENT`.',
      callout: { kind: 'watch-out', text: 'A saga’s half-finished state is visible. Model it explicitly.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'dual-write',
      heading: 'The dual-write problem',
      explanation:
        'Code that saves to the database and then publishes to Kafka has a gap. If it crashes in between, the DB and the event stream disagree forever.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'outbox',
      heading: 'The transactional outbox',
      explanation:
        'In the **same local transaction** as the business change, insert the event into an `outbox` table. A separate relay (a poller, or CDC with Debezium) reads the outbox and publishes. Consumers must be **idempotent**, because the relay may publish twice.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `BEGIN;
  UPDATE orders SET status = 'PAID' WHERE id = 42;
  INSERT INTO outbox (aggregate_id, type, payload)
  VALUES (42, 'OrderPaid', '{"orderId":42,"amount":99.50}');
COMMIT;
-- Debezium tails the WAL and publishes OrderPaid to Kafka`,
      },
    },
    {
      id: 'outbox-flow',
      heading: 'Related patterns',
      explanation:
        'Related patterns: **CQRS** (a write model in Postgres, read models built from events) and **event sourcing** (events as the source of truth). The Events and Pub/Sub Module covers both.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'interview-script',
      heading: 'The database interview script',
      explanation:
        '1 **Estimate**: users → requests per second → read:write ratio → data per year. 2 **Model**: main entities, top three queries, which need strong consistency. 3 **Pick the store**: relational by default. 4 **Scale reads**: indexes → cache (say the invalidation) → replicas (say how you handle lag). 5 **Scale writes**: partitioning → sharding (name the key) → async writes through a queue.\n\nZero-downtime schema change: **expand and contract**. Add a nullable column, write both, backfill in batches, switch reads, drop the old column in a later release.',
      callout: { kind: 'key-idea', text: 'Walk the ladder out loud, and justify each step with a number.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'txn-default',
      prompt: 'Data spans several services’ databases. What’s the usual answer for a business transaction?',
      options: ['A saga plus the transactional outbox', 'Two-phase commit across services', 'One shared database', 'Serializable isolation'],
      answer: 'A saga plus the transactional outbox',
      explanation: 'One ACID transaction can’t span the databases, and 2PC is avoided between microservices.',
      stepId: 'no-acid',
    },
    {
      id: 'txn-2pc',
      prompt: 'Why is two-phase commit avoided between microservices?',
      options: [
        'Participants hold locks while waiting, and a coordinator crash can leave them blocked',
        'It doesn’t give atomicity',
        'It only works on MySQL',
        'It needs eventual consistency',
      ],
      answer: 'Participants hold locks while waiting, and a coordinator crash can leave them blocked',
      explanation: 'It’s fine inside one database cluster such as Spanner or CockroachDB.',
      stepId: 'two-phase-commit',
    },
    {
      id: 'txn-compensate',
      prompt: 'In a saga, the shipment step fails after the card was charged. What happens?',
      options: [
        'Compensating actions run: refund the card and release the stock',
        'Everything rolls back automatically, like a database transaction',
        'The saga retries forever',
        'Nothing; the customer is charged anyway',
      ],
      answer: 'Compensating actions run: refund the card and release the stock',
      explanation: 'Each local transaction has a compensating action that undoes it.',
      stepId: 'saga',
    },
    {
      id: 'txn-orchestration',
      prompt: 'What’s the advantage of an orchestrated saga over choreography?',
      options: [
        'The flow is explicit and observable in one place',
        'There’s no extra component to run',
        'Services are more loosely coupled',
        'It gives isolation',
      ],
      answer: 'The flow is explicit and observable in one place',
      explanation: 'The cost is one more component to run (Step Functions, Temporal, Camunda).',
      stepId: 'saga',
    },
    {
      id: 'txn-isolation',
      prompt: 'Other requests can see a saga’s half-finished state. How do you design for it?',
      options: [
        'Model it with explicit states such as PENDING_PAYMENT',
        'Use serializable isolation across services',
        'Lock every service until the saga ends',
        'Hide it with a cache',
      ],
      answer: 'Model it with explicit states such as PENDING_PAYMENT',
      explanation: 'Sagas give eventual consistency, not isolation.',
      stepId: 'saga-isolation',
    },
    {
      id: 'txn-dual-write',
      prompt: 'An app commits to the database, then crashes before publishing to Kafka. What fixes this gap?',
      options: [
        'The transactional outbox: write the event in the same transaction, relay it later',
        'Publish first, then commit',
        'Retry the publish in a finally block',
        'Use two-phase commit with Kafka',
      ],
      answer: 'The transactional outbox: write the event in the same transaction, relay it later',
      explanation: 'A poller or CDC (Debezium) publishes from the outbox table.',
      stepId: 'outbox',
    },
    {
      id: 'txn-relay-dupes',
      prompt: 'Why must consumers of outbox events be idempotent?',
      options: ['The relay may publish an event twice', 'Kafka reorders all events', 'The outbox loses events', 'CDC drops transactions'],
      answer: 'The relay may publish an event twice',
      explanation: 'At-least-once publishing means duplicates are possible.',
      stepId: 'outbox',
    },
    {
      id: 'txn-expand-contract',
      prompt: 'How do you add a column to a 2-billion-row table with no downtime?',
      options: [
        'Expand and contract: add a nullable column, write both, backfill in batches, switch reads, drop the old later',
        'ALTER TABLE during a quiet hour',
        'Copy the table, then swap names in one deploy',
        'Shard the table first',
      ],
      answer: 'Expand and contract: add a nullable column, write both, backfill in batches, switch reads, drop the old later',
      explanation: 'Tools: Flyway or Liquibase; gh-ost or pt-online-schema-change for MySQL.',
      stepId: 'interview-script',
    },
  ],
}
