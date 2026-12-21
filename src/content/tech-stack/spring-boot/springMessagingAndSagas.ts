import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 9, sections 9.5–9.8, with Questions from its
 * interview bank, Q127–132 and Q135 (ADR-0001). Nothing here may contradict
 * them; new facts go back into them.
 */

const compare = compareVisual({
  'sync-async': {
    title: 'Call or message',
    sides: [{ name: 'Sync call', holds: 'REST', tone: 'blue' }, { name: 'Async message', holds: 'MQ', tone: 'green' }],
    rows: [
      { id: 'answer', label: 'Answer', values: ['Immediate', 'Later'] },
      { id: 'coupling', label: 'Both must be up?', values: ['Yes', 'No'], win: 1 },
      { id: 'spikes', label: 'Traffic spikes', values: ['Hit the callee', 'Broker absorbs them'], win: 1 },
      { id: 'cost', label: 'Costs', values: ['Failures propagate', 'Duplicates, ordering'] },
    ],
    caption: 'Most systems use both: calls for queries and immediate commands, events to announce what happened.',
  },
  sagas: {
    title: 'Choreography or orchestration',
    sides: [{ name: 'Choreography', holds: 'EV', tone: 'violet' }, { name: 'Orchestration', holds: 'SF', tone: 'orange' }],
    rows: [
      { id: 'how', label: 'How', values: ['React to events', 'A coordinator commands'] },
      { id: 'coupling', label: 'Coupling', values: ['Loose', 'Central'], win: 0 },
      { id: 'visible', label: 'The whole flow', values: ['Hard to see', 'Explicit in one place'], win: 1 },
      { id: 'suits', label: 'Suits', values: ['2–3 steps', 'Complex processes'] },
    ],
    caption: 'Step Functions, Temporal or a state machine can orchestrate. Each step’s failure triggers compensations.',
  },
})

const flow = cacheFlowVisual({
  kafka: {
    title: 'Keys, partitions, groups',
    nodes: [
      { id: 'producer', name: 'Orders', sub: 'key = orderId', tone: 'blue' },
      { id: 'p0', name: 'Partition 0', holds: 'o-7', tone: 'violet' },
      { id: 'p1', name: 'Partition 1', holds: 'o-9', tone: 'violet' },
      { id: 'group', name: 'Inventory', sub: 'consumer grp', tone: 'green' },
    ],
    arrows: [
      { from: 'producer', to: 'p0', label: 'every o-7 event, in order' },
      { from: 'producer', to: 'p1', label: 'every o-9 event, in order' },
      { from: 'p0', to: 'group', label: 'one member per partition' },
    ],
    caption: 'Order is kept per partition only. A group’s parallelism is capped by the partition count.',
  },
  outbox: {
    title: 'The transactional outbox',
    nodes: [
      { id: 'service', name: 'Orders', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'order + outbox', holds: '1 tx', tone: 'green' },
      { id: 'relay', name: 'Relay', sub: 'poll or CDC', tone: 'violet' },
      { id: 'broker', name: 'Broker', tone: 'orange' },
    ],
    arrows: [
      { from: 'service', to: 'db', label: 'save order and event together' },
      { from: 'relay', to: 'db', label: 'read outbox rows', later: true },
      { from: 'relay', to: 'broker', label: 'publish (maybe twice)', later: true },
    ],
    caption: 'Both commit or neither does, so no order goes unannounced. Debezium reads the transaction log for CDC.',
  },
})

const board = boardVisual({
  delivery: {
    title: 'Delivery guarantees',
    items: [
      { id: 'most', name: 'At-most-once', detail: 'Commit offset, then process: a crash loses it', tone: 'rose' },
      { id: 'least', name: 'At-least-once', detail: 'Process, then commit: a crash repeats it', mark: 'NORMAL', markTone: 'green', tone: 'green' },
      { id: 'exactly', name: 'Exactly-once', detail: 'Only within Kafka; not across a DB or API', tone: 'violet' },
      { id: 'dlt', name: 'Dead-letter topic', detail: 'Retry, then park the poison message', tone: 'orange' },
    ],
    caption: 'The practical goal: at-least-once delivery with idempotent consumers.',
  },
  'order-flow': {
    title: 'Data across services',
    items: [
      { id: 'composition', name: 'API composition', detail: 'Call several services and join', tone: 'blue' },
      { id: 'cqrs', name: 'CQRS read models', detail: 'Built from events for one query', tone: 'violet' },
      { id: 'analytics', name: 'Analytics', detail: 'Stream changes to a lake or warehouse', tone: 'green' },
      { id: 'copy', name: 'Copy into the event', detail: '“The price when ordered”', tone: 'orange' },
      { id: 'tables', name: 'Read their tables', detail: 'Recreates the coupling', mark: 'NO', markTone: 'rose', tone: 'paper', dim: true },
    ],
    caption: 'Each service owns its data; others reach it only through its API or events.',
  },
})

export const springMessagingAndSagas: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-messaging-and-sagas',
  title: 'Messaging, Sagas and the Outbox',
  summary: 'Sync calls against messages, Kafka and delivery guarantees, sagas, the outbox, and data across services.',
  steps: [
    {
      id: 'sync-async',
      heading: 'Calls and messages',
      explanation:
        'A synchronous call couples two services **in time**: both must be up, and failures propagate straight back. A message through Kafka, SQS or RabbitMQ decouples them, at the price of **eventual consistency**, duplicates, out-of-order messages and harder tracing.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'kafka',
      heading: 'Kafka',
      explanation:
        'Kafka stores **topics** as append-only logs, split into **partitions**. The record’s **key** picks the partition, so all events for one order stay **in order**; there is no order across partitions. Each partition is read by one member of a **consumer group**; separate groups each get every message. Offsets record progress, and retention allows replay.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'delivery',
      heading: 'Delivery guarantees',
      explanation:
        'Kafka’s transactions give exactly-once **within Kafka**, but as soon as a consumer writes to a database or calls an API, you’re back to at-least-once. Make consumers idempotent: record each event id under a unique constraint in the same transaction, or make the operation naturally idempotent.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'kafka-code',
      heading: 'Producing and consuming',
      explanation: 'Key by order id to keep one order’s events in sequence. A failing record is retried with backoff, then sent to a dead-letter topic so the partition keeps moving.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `kafka.send("orders.placed", order.id().toString(),
           new OrderPlaced(order.id(), order.total()));

@KafkaListener(topics = "orders.placed", groupId = "inventory")
void reserveStock(OrderPlaced event) {
    inventory.reserve(event);   // idempotent: safe to run twice
}`,
      },
    },
    {
      id: 'sagas',
      heading: 'Sagas',
      explanation:
        'With a database per service there’s no transaction spanning orders, payments and inventory, and two-phase commit across services is slow and fragile. A **saga** is a sequence of local transactions where a failure triggers **compensating actions**: refund the payment, release the stock.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'outbox',
      heading: 'The dual write and the outbox',
      explanation:
        'Save the order, then publish? A crash between leaves an order nobody hears about. Publish first? You may announce an order never saved. The **transactional outbox** writes the event row in the **same local transaction**, and a relay publishes it. The relay can publish twice, so consumers stay idempotent.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'order-flow',
      heading: 'The whole order flow',
      explanation:
        'The client posts with an idempotency key; the order saves as `PENDING` with an outbox row, and returns 202. The saga reserves stock, then charges, passing the key on. Success confirms the order; failure compensates in reverse.\n\nFor queries across services, compose APIs or build **CQRS** read models from events; never read another service’s tables.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'spring-msg-coupling',
      prompt: 'What does an asynchronous message give you that a synchronous call doesn’t?',
      options: ['The producer carries on even if the consumer is down', 'An immediate answer', 'Exactly-once delivery', 'Simpler tracing'],
      answer: 'The producer carries on even if the consumer is down',
      explanation: 'The broker also absorbs spikes.',
      stepId: 'sync-async',
    },
    {
      id: 'spring-msg-key',
      prompt: 'How do you keep one order’s events in order in Kafka?',
      options: ['Use the order id as the record key', 'Use one topic per order', 'Set a high priority', 'Kafka orders every topic globally'],
      answer: 'Use the order id as the record key',
      explanation: 'The key picks the partition, and order holds within a partition.',
      stepId: 'kafka',
    },
    {
      id: 'spring-msg-parallel',
      prompt: 'A topic has 6 partitions. How many members of one consumer group can read in parallel?',
      options: ['6', 'Unlimited', '1', '12'],
      answer: '6',
      explanation: 'Each partition is read by one group member at a time.',
      stepId: 'kafka',
    },
    {
      id: 'spring-msg-at-least',
      prompt: 'Offsets are committed after processing. What happens on a crash between the two?',
      options: ['The message is processed again: at-least-once', 'It is lost', 'Exactly-once is preserved', 'The topic stops'],
      answer: 'The message is processed again: at-least-once',
      explanation: 'So consumers must be idempotent.',
      stepId: 'delivery',
    },
    {
      id: 'spring-msg-exactly',
      prompt: 'Does Kafka’s exactly-once cover a consumer that writes to Postgres?',
      options: ['No: only within Kafka', 'Yes', 'Only with transactions on', 'Only for one partition'],
      answer: 'No: only within Kafka',
      explanation: 'Writing to a database brings you back to at-least-once.',
      stepId: 'delivery',
    },
    {
      id: 'spring-msg-dlt',
      prompt: 'A message fails every time. Why send it to a dead-letter topic?',
      options: ['So it stops blocking its partition, and can be replayed once fixed', 'To delete it', 'To speed up retries', 'Kafka requires it'],
      answer: 'So it stops blocking its partition, and can be replayed once fixed',
      explanation: 'Monitor the dead-letter topic.',
      stepId: 'kafka-code',
    },
    {
      id: 'spring-msg-saga',
      prompt: 'How does a saga undo a payment when stock reservation later fails?',
      options: ['A compensating action refunds it', 'Two-phase commit rolls it back', 'The database rolls back both', 'It can’t'],
      answer: 'A compensating action refunds it',
      explanation: 'Each step is a local transaction.',
      stepId: 'sagas',
    },
    {
      id: 'spring-msg-dual-write',
      prompt: 'What problem does the transactional outbox solve?',
      options: ['The dual write: saving data and publishing its event atomically', 'Slow queries', 'Message ordering', 'Consumer scaling'],
      answer: 'The dual write: saving data and publishing its event atomically',
      explanation: 'The event row commits in the same transaction as the change.',
      stepId: 'outbox',
    },
    {
      id: 'spring-msg-read-tables',
      prompt: 'Reporting wants another service’s data. Why not just read its tables?',
      options: ['It recreates the coupling the split was meant to remove', 'It is slower', 'SQL can’t join across schemas', 'It’s fine'],
      answer: 'It recreates the coupling the split was meant to remove',
      explanation: 'Use APIs, events, read models, or an analytics pipeline.',
      stepId: 'order-flow',
    },
  ],
}
