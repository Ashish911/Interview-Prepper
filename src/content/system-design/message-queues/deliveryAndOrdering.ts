import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Message Queues/System Design
 * Masterclass 3 — Message queues.md, sections "Delivery guarantees" and
 * "Ordering and scaling consumers" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const producer: FlowNode = { id: 'producer', name: 'Producer', sub: 'key = orderId', tone: 'blue' }
const partition = (n: number, holds: string): FlowNode => ({ id: `p${n}`, name: `Partition ${n}`, holds, tone: 'orange' })

const frames: Record<string, FlowFrame> = {
  'per-key': {
    title: 'Ordering per key',
    nodes: [producer, partition(0, '#42'), partition(1, '#77'), { id: 'c', name: 'Consumers', sub: 'one per partition', tone: 'green' }],
    arrows: [
      { from: 'producer', to: 'p0', label: 'order 42 events' },
      { from: 'producer', to: 'p1', label: 'order 77 events' },
      { from: 'p0', to: 'c', label: 'in order' },
      { from: 'p1', to: 'c', label: 'in parallel' },
    ],
    caption: 'Every event for one order lands on one partition, in sequence; different orders run in parallel.',
  },
  'head-of-line': {
    title: 'Head-of-line blocking',
    nodes: [partition(0, 'poison'), { id: 'c', name: 'Consumer', holds: 'stuck', tone: 'rose' }],
    arrows: [
      { from: 'p0', to: 'c', label: 'poison message fails', tone: 'rose' },
      { from: 'p0', to: 'c', label: 'everything behind it waits', later: true },
    ],
    caption: 'One failing message blocks every message behind it with the same key, until it’s moved aside.',
  },
  'scaling-consumers': {
    title: '3 partitions, 4 consumers',
    nodes: [
      { id: 'topic', name: 'Topic', holds: '3 parts', tone: 'orange' },
      { id: 'c1', name: 'C1', tone: 'green' },
      { id: 'c2', name: 'C2', tone: 'green' },
      { id: 'c3', name: 'C3', tone: 'green' },
      { id: 'c4', name: 'C4', holds: 'idle', tone: 'rose' },
    ],
    arrows: [
      { from: 'topic', to: 'c1', label: 'p0' },
      { from: 'topic', to: 'c2', label: 'p1' },
      { from: 'topic', to: 'c3', label: 'p2' },
    ],
    caption: 'Consumers beyond the partition count sit idle. Autoscale on lag or oldest-message age, not CPU.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  guarantees: {
    title: 'Delivery guarantees',
    items: [
      { id: 'most', name: 'At-most-once', detail: 'Ack first: a crash loses it', mark: 'LOSES', tone: 'rose', markTone: 'rose' },
      { id: 'least', name: 'At-least-once', detail: 'Ack after: duplicates happen', mark: 'DUPES', tone: 'orange', markTone: 'orange' },
      { id: 'exactly', name: 'Exactly-once', detail: 'Dedup or transactions; limited scope', mark: 'COSTLY', tone: 'violet', markTone: 'violet' },
      { id: 'answer', name: 'At-least-once + idempotent', detail: 'Exactly-once in effect', mark: 'ANSWER', tone: 'green', markTone: 'green' },
    ],
    caption: 'At-least-once delivery plus an idempotent consumer is the answer interviewers want.',
  },
})

const timeline = timelineVisual({
  'why-hard': {
    title: 'Crash before the ack',
    events: [
      { id: 'receive', at: 0.04, label: 'receive', tone: 'blue' },
      { id: 'work', at: 0.28, label: 'DB write done', tone: 'green' },
      { id: 'crash', at: 0.5, label: 'crash', detail: 'before acking', tone: 'rose' },
      { id: 'redeliver', at: 0.74, label: 'redeliver', tone: 'orange' },
      { id: 'again', at: 0.95, label: 'write again?', tone: 'rose' },
    ],
    ranges: [{ id: 'unknown', from: 0.04, to: 0.5, label: 'no ack yet', tone: 'orange' }],
    caption: 'The broker can’t know the work happened. Kafka transactions stop at Kafka; SQS FIFO dedups for 5 minutes.',
  },
})

const bars = barsVisual({
  sizing: {
    title: 'At 50 ms a message',
    bars: [
      { id: 'one', name: '1 consumer', value: 20, label: '20/s', tone: 'orange' },
      { id: 'hundred', name: '100 consumers', value: 2000, label: '2,000/s', tone: 'green' },
    ],
    caption: 'To drain 2,000 a second you need about 100 concurrent consumers, plus headroom for spikes and retries.',
  },
})

export const deliveryAndOrdering: TechnicalTopic = {
  kind: 'technical',
  id: 'delivery-and-ordering',
  title: 'Delivery Guarantees and Ordering',
  summary: 'At-least-once plus idempotent consumers, per-key ordering, and scaling consumers on lag.',
  steps: [
    {
      id: 'guarantees',
      heading: 'Three guarantees',
      explanation:
        '**At-most-once**: ack before processing, so a crash loses the message. **At-least-once**: ack after processing, so duplicates happen. **Exactly-once**: the effect happens once, via dedup or end-to-end transactions; costly and limited in scope.\n\nIn practice: **at-least-once delivery plus idempotent consumers**. That behaves like exactly-once for your business logic, and it’s the answer interviewers want.',
      callout: { kind: 'key-idea', text: 'At-least-once + idempotent consumer = exactly-once in effect.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'why-hard',
      heading: 'Why exactly-once is hard',
      explanation:
        'A consumer processes a message, then crashes before acknowledging. The broker can’t know whether the work happened, so it must redeliver or risk losing it.\n\n**Kafka** transactions give exactly-once *within Kafka* (read, process, write, commit offsets atomically), not for side effects like a database write or an email. **SQS FIFO** dedups the same deduplication ID within a **5-minute window** only.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'idempotent-consumers',
      heading: 'Idempotent consumers',
      explanation:
        '**Dedup table**: store each processed message ID with a unique constraint, in the same transaction as the business change. **Natural idempotency**: `SET status = \'SHIPPED\'` is safe to repeat; `balance = balance - 10` isn’t. **Conditional writes**: `WHERE version = 7`. **Idempotency keys** passed on downstream, like a Stripe charge.\n\nOn the producer side, use the transactional outbox.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Transactional
public void onOrderPaid(OrderPaid evt) {
    if (!processedRepo.insertIfAbsent(evt.messageId())) return; // duplicate
    shipmentService.create(evt.orderId());
}`,
      },
    },
    {
      id: 'per-key',
      heading: 'Ordering per key',
      explanation:
        'Global ordering and horizontal scale fight each other. The standard answer is ordering **per key**. In **Kafka**, the producer hashes a key (such as `orderId`) to pick a partition, and each partition is consumed by one consumer in a group, in order. In **SQS FIFO**, the `MessageGroupId` plays the same role. **Standard SQS** is best-effort: design consumers not to care, or discard stale updates by sequence number.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scaling-consumers',
      heading: 'Scaling consumers',
      explanation:
        '**Competing consumers**: add workers to the same queue. **Kafka consumer groups**: consumers ≤ partitions, and extras sit idle. Choose the partition count up front with headroom, because adding partitions changes the key-to-partition mapping.\n\n**Autoscale on lag, not CPU**: queue depth, `ApproximateAgeOfOldestMessage`, or Kafka consumer lag (KEDA on Kubernetes). Batch receives and deletes to cut per-message overhead.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sizing',
      heading: 'Throughput sizing',
      explanation:
        'At 50 ms per message, one consumer handles **20 messages per second**. To drain 2,000 per second you need about **100 concurrent consumers**, plus headroom for spikes and retries.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'head-of-line',
      heading: 'Head-of-line blocking',
      explanation:
        'In an ordered stream, one slow or failing message blocks every message behind it with the same key. Set a retry limit and move the poison message aside, so the stream keeps moving.\n\n**Priorities**: RabbitMQ has priority queues; with SQS or Kafka, use separate queues or topics per priority, with more consumers on the high one.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'mqd-standard',
      prompt: 'What’s the standard delivery answer in an interview?',
      options: [
        'At-least-once delivery plus idempotent consumers',
        'Exactly-once delivery everywhere',
        'At-most-once with auto-ack',
        'No guarantees; let the client check',
      ],
      answer: 'At-least-once delivery plus idempotent consumers',
      explanation: 'It behaves like exactly-once for your business logic.',
      stepId: 'guarantees',
    },
    {
      id: 'mqd-at-most',
      prompt: 'Acking a message before processing it gives which guarantee?',
      options: ['At-most-once', 'At-least-once', 'Exactly-once', 'Ordered delivery'],
      answer: 'At-most-once',
      explanation: 'A crash after the ack loses the message.',
      stepId: 'guarantees',
    },
    {
      id: 'mqd-kafka-eos',
      prompt: 'What do Kafka transactions NOT cover?',
      options: [
        'Side effects outside Kafka, like a database write or an email',
        'Writing to an output topic',
        'Committing consumer offsets',
        'Reading from an input topic',
      ],
      answer: 'Side effects outside Kafka, like a database write or an email',
      explanation: 'Exactly-once holds only within Kafka.',
      stepId: 'why-hard',
    },
    {
      id: 'mqd-dedup',
      prompt: 'How does a dedup table make a consumer idempotent?',
      options: [
        'It stores each processed message ID with a unique constraint, in the same transaction as the change',
        'It deletes duplicate messages from the broker',
        'It slows the consumer down',
        'It reorders messages',
      ],
      answer: 'It stores each processed message ID with a unique constraint, in the same transaction as the change',
      explanation: 'A duplicate hits the constraint and is skipped.',
      stepId: 'idempotent-consumers',
    },
    {
      id: 'mqd-natural',
      prompt: 'Which operation is naturally idempotent?',
      options: ["SET status = 'SHIPPED'", 'balance = balance - 10', 'Send an email', 'INSERT a new row with a fresh ID'],
      answer: "SET status = 'SHIPPED'",
      explanation: 'Repeating it leaves the same result.',
      stepId: 'idempotent-consumers',
    },
    {
      id: 'mqd-order-key',
      prompt: 'Messages for the same order are processed out of order. What fixes it?',
      options: [
        'Use the order ID as the Kafka partition key, or as the SQS FIFO MessageGroupId',
        'Add more consumers',
        'Use a standard SQS queue',
        'Lower the visibility timeout',
      ],
      answer: 'Use the order ID as the Kafka partition key, or as the SQS FIFO MessageGroupId',
      explanation: 'Ordering per key, with different keys processed in parallel.',
      stepId: 'per-key',
    },
    {
      id: 'mqd-idle',
      prompt: 'A Kafka topic has 6 partitions and the group has 10 consumers. What happens?',
      options: ['4 consumers sit idle', 'All 10 share the partitions', 'Kafka adds 4 partitions', 'Messages are duplicated'],
      answer: '4 consumers sit idle',
      explanation: 'Consumers in a group can’t exceed partitions. Choose the partition count with headroom.',
      stepId: 'scaling-consumers',
    },
    {
      id: 'mqd-autoscale',
      prompt: 'What should queue consumers autoscale on?',
      options: ['Lag: queue depth, oldest message age, or consumer lag', 'CPU', 'Memory', 'Request count at the API'],
      answer: 'Lag: queue depth, oldest message age, or consumer lag',
      explanation: 'CPU can be low while the backlog grows.',
      stepId: 'scaling-consumers',
    },
    {
      id: 'mqd-sizing',
      prompt: 'Each message takes 50 ms. How many concurrent consumers drain 2,000 per second?',
      options: ['About 100', 'About 20', 'About 40', 'About 1,000'],
      answer: 'About 100',
      explanation: 'One consumer does 20 per second; 2,000 ÷ 20 = 100, plus headroom.',
      stepId: 'sizing',
    },
  ],
}
