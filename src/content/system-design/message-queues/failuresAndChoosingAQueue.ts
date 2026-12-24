import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Message Queues/System Design
 * Masterclass 3 — Message queues.md, sections "Failure handling: retries,
 * dead-letter queues and backpressure", "Technologies compared" and
 * "Interview playbook and cheat sheet" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const queue = (holds?: string): FlowNode => ({ id: 'queue', name: 'Queue', holds, tone: 'orange' })
const consumer: FlowNode = { id: 'consumer', name: 'Consumer', tone: 'blue' }
const dlq = (holds?: string): FlowNode => ({ id: 'dlq', name: 'DLQ', sub: 'alarm on depth > 0', holds, tone: 'rose' })

const frames: Record<string, FlowFrame> = {
  dlq: {
    title: 'Retry, then park',
    nodes: [queue('msg'), consumer, dlq()],
    arrows: [
      { from: 'queue', to: 'consumer', label: 'attempt fails' },
      { from: 'queue', to: 'consumer', label: 'retry after timeout', later: true },
      { from: 'queue', to: 'dlq', label: '5th failure: move', tone: 'rose' },
    ],
    caption: 'Once it has failed the maximum number of times, the message parks in the DLQ and the queue keeps flowing.',
  },
  redrive: {
    title: 'Redrive after the fix',
    nodes: [queue(), consumer, dlq('50k')],
    arrows: [
      { from: 'dlq', to: 'queue', label: 'redrive', tone: 'green' },
      { from: 'queue', to: 'consumer', label: 'reprocess, fixed', tone: 'green' },
    ],
    caption: 'After fixing the bug, replay the parked messages. SQS has DLQ redrive built in.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  classify: {
    title: 'Classify the failure',
    items: [
      { id: 'transient', name: 'Transient', detail: 'Timeout, throttling, DB failover', mark: 'RETRY', tone: 'orange', markTone: 'orange' },
      { id: 'poison', name: 'Poison message', detail: 'Malformed, unknown schema, invalid', mark: 'DLQ NOW', tone: 'rose', markTone: 'rose' },
      { id: 'business', name: 'Business rejection', detail: 'Order already cancelled', mark: 'ACK', tone: 'green', markTone: 'green' },
    ],
    caption: 'Retry transient failures with backoff and jitter; never retry a poison message.',
  },
  backpressure: {
    title: 'When consumers lag',
    items: [
      { id: 'absorb', name: 'Let the queue absorb it', detail: 'Autoscale on lag', holds: '1', tone: 'green' },
      { id: 'limit', name: 'Limit each consumer', detail: 'prefetch, max.poll.records', holds: '2', tone: 'blue' },
      { id: 'cap', name: 'Cap concurrency', detail: 'So draining spares the database', holds: '3', tone: 'blue' },
      { id: 'shed', name: 'Shed at the producer', detail: '429 or 503 past a backlog', holds: '4', tone: 'orange' },
      { id: 'ttl', name: 'TTL on stale work', holds: '5', tone: 'rose' },
    ],
    caption: 'The single best signal of user impact: the age of the oldest message.',
  },
  choosing: {
    title: 'Choosing a queue',
    items: [
      { id: 'sqs', name: 'SQS', detail: 'No ops, 14 days, no replay', mark: 'DEFAULT', tone: 'orange', markTone: 'orange' },
      { id: 'rabbit', name: 'RabbitMQ', detail: 'Rich routing, your own infrastructure', tone: 'violet' },
      { id: 'kafka', name: 'Kafka, MSK, Kinesis', detail: 'Replay, millions/s, heavy ops', tone: 'green' },
      { id: 'redis', name: 'Redis Streams', detail: 'Lightweight, if you run Redis', tone: 'rose' },
    ],
    caption: 'Pick by what you need: zero ops, routing, replay at scale, or something already running.',
  },
  'mq-playbook': {
    title: 'Four points, unprompted',
    items: [
      { id: 'what', name: 'What’s in the message', holds: '1', tone: 'blue' },
      { id: 'guarantee', name: 'Guarantee, idempotency', detail: 'At-least-once; dedup on message ID', holds: '2', tone: 'green' },
      { id: 'order', name: 'Ordering', holds: '3', tone: 'violet' },
      { id: 'failures', name: 'Failures', detail: '5 retries with backoff → DLQ + alarm', holds: '4', tone: 'rose' },
    ],
    caption: '“An SQS queue here so the API returns fast and the spike is absorbed…”',
  },
})

const timeline = timelineVisual({
  'retry-delay': {
    title: 'Tiered retry topics',
    events: [
      { id: 'main', at: 0.03, label: 'orders', detail: 'fails', tone: 'blue' },
      { id: 'r1', at: 0.25, label: 'retry.1m', tone: 'orange' },
      { id: 'r10', at: 0.62, label: 'retry.10m', tone: 'orange' },
      { id: 'dlq', at: 0.95, label: 'orders.dlq', tone: 'rose' },
    ],
    ranges: [
      { id: 'w1', from: 0.03, to: 0.25, label: 'wait 1 min', tone: 'paper' },
      { id: 'w10', from: 0.25, to: 0.62, label: 'wait 10 min', tone: 'paper' },
    ],
    caption: 'Delay grows each attempt. Set visibility timeout above worst-case processing: about 6× Lambda’s timeout.',
  },
})

export const failuresAndChoosingAQueue: TechnicalTopic = {
  kind: 'technical',
  id: 'queue-failures-and-choices',
  title: 'Failures, DLQs and Choosing a Queue',
  summary: 'Classifying failures, dead-letter queues, retry delays, backpressure, and SQS vs RabbitMQ vs Kafka.',
  steps: [
    {
      id: 'classify',
      heading: 'Classify the failure first',
      explanation:
        '**Transient** (downstream timeout, throttling, DB failover): retry with exponential backoff and jitter. **Permanent**, a **poison message** (malformed JSON, unknown schema, validation failure): don’t retry, send it to the DLQ straight away. **Business rejection** (order already cancelled): ack and record the outcome; it’s not an error.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'dlq',
      heading: 'Dead-letter queues',
      explanation:
        'A message that always fails is redelivered forever unless you cap its retries. After N failed attempts (SQS `maxReceiveCount`, say 5), the broker moves it to a **dead-letter queue**. That unblocks the main queue and keeps the message for investigation.\n\nEvery production queue needs a retry limit, a DLQ and an **alarm on DLQ depth > 0**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'redrive',
      heading: 'Redrive',
      explanation:
        'Build a **redrive** tool so you can replay messages after fixing the bug. SQS has DLQ redrive built in. A bad deploy that sent 50,000 messages to the DLQ is then a fix-and-replay, not data loss.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'retry-delay',
      heading: 'Retry with delay',
      explanation:
        'Immediate redelivery hammers a struggling dependency. Grow the visibility timeout each attempt (`ChangeMessageVisibility`), use delay queues, or **tiered retry topics** in Kafka (`orders.retry.1m`, `orders.retry.10m`, then `orders.dlq`); Spring Kafka’s `@RetryableTopic` builds them.\n\nSet the **visibility timeout** longer than worst-case processing, about **6× the function timeout** for Lambda. Too short and a slow message is processed twice in parallel. For long jobs, extend it with a heartbeat.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'backpressure',
      heading: 'Backpressure',
      explanation:
        'When consumers can’t keep up, something must give, roughly in order: 1 let the queue absorb it and autoscale on lag; 2 limit how much each consumer takes (`prefetch`, `max.poll.records`); 3 rate-limit or cap concurrency so draining doesn’t overload the database; 4 shed at the producer (429 or 503) past a backlog threshold; 5 set a TTL on work that’s worthless once stale.\n\nThe best single signal of user impact: **age of the oldest message**.',
      callout: { kind: 'key-idea', text: 'Watch the age of the oldest message: it’s what users feel.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'choosing',
      heading: 'SQS, RabbitMQ or Kafka',
      explanation:
        '**SQS**: managed, no ops, up to 14 days’ retention, deleted on ack, no replay; the default for job queues on AWS. **RabbitMQ**: rich routing (direct, topic, fanout, headers) on your own infrastructure. **Kafka** (or MSK, Kinesis): a partitioned log with replay and millions of messages per second, at a high ops burden. **Redis Streams**: lightweight, if you already run Redis.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'mq-playbook',
      heading: 'Say it in one line',
      explanation:
        'When you add a queue, cover four points unprompted: what’s in the message, the delivery guarantee and idempotency, ordering, and failures.\n\n“I’d put an SQS queue here so the API returns fast and the spike is absorbed; delivery is at-least-once, so the consumer dedups on message ID; failures retry with backoff five times, then land in a DLQ with an alarm.”',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'mqf-poison',
      prompt: 'A message has malformed JSON. What should happen?',
      options: ['Send it to the DLQ straight away; don’t retry', 'Retry with backoff forever', 'Put it back at the front', 'Ack it silently'],
      answer: 'Send it to the DLQ straight away; don’t retry',
      explanation: 'It’s a permanent failure, a poison message: retrying can’t fix it.',
      stepId: 'classify',
    },
    {
      id: 'mqf-business',
      prompt: 'A “cancel order” message arrives for an already cancelled order. How do you treat it?',
      options: ['Send it to the DLQ', 'Retry it', 'Crash the consumer', 'Ack it and record the outcome; it’s not an error'],
      answer: 'Ack it and record the outcome; it’s not an error',
      explanation: 'A business rejection is a normal outcome.',
      stepId: 'classify',
    },
    {
      id: 'mqf-dlq-alarm',
      prompt: 'What alarm belongs on every dead-letter queue?',
      options: ['CPU above 80%', 'Queue empty', 'More than 1,000 messages', 'DLQ depth greater than 0'],
      answer: 'DLQ depth greater than 0',
      explanation: 'Any message there needs a human to look.',
      stepId: 'dlq',
    },
    {
      id: 'mqf-redrive',
      prompt: 'A bad deploy sent 50,000 messages to the DLQ. How do you recover?',
      options: [
        'Purge the main queue',
        'Delete them',
        'Raise maxReceiveCount',
        'Fix the bug, then redrive the DLQ messages back for reprocessing',
      ],
      answer: 'Fix the bug, then redrive the DLQ messages back for reprocessing',
      explanation: 'The DLQ preserved them; SQS has redrive built in.',
      stepId: 'redrive',
    },
    {
      id: 'mqf-visibility',
      prompt: 'What happens if the visibility timeout is shorter than processing time?',
      options: [
        'The message is lost',
        'A slow message is processed twice in parallel',
        'The queue stops delivering',
        'It goes straight to the DLQ',
      ],
      answer: 'A slow message is processed twice in parallel',
      explanation: 'Set it longer than worst-case processing, about 6× the Lambda timeout.',
      stepId: 'retry-delay',
    },
    {
      id: 'mqf-tiered',
      prompt: 'How do you retry with growing delays in Kafka?',
      options: [
        'Add partitions',
        'Lower max.poll.records',
        'Use auto-ack',
        'Tiered retry topics (retry.1m, retry.10m, then dlq), e.g. Spring Kafka’s @RetryableTopic',
      ],
      answer: 'Tiered retry topics (retry.1m, retry.10m, then dlq), e.g. Spring Kafka’s @RetryableTopic',
      explanation: 'Immediate redelivery would hammer a struggling dependency.',
      stepId: 'retry-delay',
    },
    {
      id: 'mqf-signal',
      prompt: 'Which queue metric best reflects user impact?',
      options: ['Broker CPU', 'Number of consumers', 'Age of the oldest message', 'Message size'],
      answer: 'Age of the oldest message',
      explanation: 'It says how long the work users are waiting on has been stuck.',
      stepId: 'backpressure',
    },
    {
      id: 'mqf-choose',
      prompt: 'An order pipeline needs replay and many independent consumers of one stream. SQS or Kafka?',
      options: ['Either; they’re equivalent', 'Kafka', 'Redis Pub/Sub', 'SQS'],
      answer: 'Kafka',
      explanation: 'SQS deletes on ack and has no replay. For plain job queues on AWS, start with SQS.',
      stepId: 'choosing',
    },
  ],
}
