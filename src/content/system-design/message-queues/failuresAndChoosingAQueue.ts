import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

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
    },
    {
      id: 'backpressure',
      heading: 'Backpressure',
      explanation:
        'When consumers can’t keep up, something must give, roughly in order: 1 let the queue absorb it and autoscale on lag; 2 limit how much each consumer takes (`prefetch`, `max.poll.records`); 3 rate-limit or cap concurrency so draining doesn’t overload the database; 4 shed at the producer (429 or 503) past a backlog threshold; 5 set a TTL on work that’s worthless once stale.\n\nThe best single signal of user impact: **age of the oldest message**.',
      callout: { kind: 'key-idea', text: 'Watch the age of the oldest message: it’s what users feel.' },
    },
    {
      id: 'choosing',
      heading: 'SQS, RabbitMQ or Kafka',
      explanation:
        '**SQS**: managed, no ops, up to 14 days’ retention, deleted on ack, no replay; the default for job queues on AWS. **RabbitMQ**: rich routing (direct, topic, fanout, headers) on your own infrastructure. **Kafka** (or MSK, Kinesis): a partitioned log with replay and millions of messages per second, at a high ops burden. **Redis Streams**: lightweight, if you already run Redis.',
    },
    {
      id: 'mq-playbook',
      heading: 'Say it in one line',
      explanation:
        'When you add a queue, cover four points unprompted: what’s in the message, the delivery guarantee and idempotency, ordering, and failures.\n\n“I’d put an SQS queue here so the API returns fast and the spike is absorbed; delivery is at-least-once, so the consumer dedups on message ID; failures retry with backoff five times, then land in a DLQ with an alarm.”',
    },
  ],
  questions: [
    {
      id: 'mqf-poison',
      prompt: 'A message has malformed JSON. What should happen?',
      options: ['Send it to the DLQ straight away; don’t retry', 'Retry with backoff forever', 'Ack it silently', 'Put it back at the front'],
      answer: 'Send it to the DLQ straight away; don’t retry',
      explanation: 'It’s a permanent failure, a poison message: retrying can’t fix it.',
      stepId: 'classify',
    },
    {
      id: 'mqf-business',
      prompt: 'A “cancel order” message arrives for an already cancelled order. How do you treat it?',
      options: ['Ack it and record the outcome; it’s not an error', 'Retry it', 'Send it to the DLQ', 'Crash the consumer'],
      answer: 'Ack it and record the outcome; it’s not an error',
      explanation: 'A business rejection is a normal outcome.',
      stepId: 'classify',
    },
    {
      id: 'mqf-dlq-alarm',
      prompt: 'What alarm belongs on every dead-letter queue?',
      options: ['DLQ depth greater than 0', 'CPU above 80%', 'Queue empty', 'More than 1,000 messages'],
      answer: 'DLQ depth greater than 0',
      explanation: 'Any message there needs a human to look.',
      stepId: 'dlq',
    },
    {
      id: 'mqf-redrive',
      prompt: 'A bad deploy sent 50,000 messages to the DLQ. How do you recover?',
      options: [
        'Fix the bug, then redrive the DLQ messages back for reprocessing',
        'Delete them',
        'Raise maxReceiveCount',
        'Purge the main queue',
      ],
      answer: 'Fix the bug, then redrive the DLQ messages back for reprocessing',
      explanation: 'The DLQ preserved them; SQS has redrive built in.',
      stepId: 'redrive',
    },
    {
      id: 'mqf-visibility',
      prompt: 'What happens if the visibility timeout is shorter than processing time?',
      options: [
        'A slow message is processed twice in parallel',
        'The message is lost',
        'It goes straight to the DLQ',
        'The queue stops delivering',
      ],
      answer: 'A slow message is processed twice in parallel',
      explanation: 'Set it longer than worst-case processing, about 6× the Lambda timeout.',
      stepId: 'retry-delay',
    },
    {
      id: 'mqf-tiered',
      prompt: 'How do you retry with growing delays in Kafka?',
      options: [
        'Tiered retry topics (retry.1m, retry.10m, then dlq), e.g. Spring Kafka’s @RetryableTopic',
        'Lower max.poll.records',
        'Add partitions',
        'Use auto-ack',
      ],
      answer: 'Tiered retry topics (retry.1m, retry.10m, then dlq), e.g. Spring Kafka’s @RetryableTopic',
      explanation: 'Immediate redelivery would hammer a struggling dependency.',
      stepId: 'retry-delay',
    },
    {
      id: 'mqf-signal',
      prompt: 'Which queue metric best reflects user impact?',
      options: ['Age of the oldest message', 'Number of consumers', 'Broker CPU', 'Message size'],
      answer: 'Age of the oldest message',
      explanation: 'It says how long the work users are waiting on has been stuck.',
      stepId: 'backpressure',
    },
    {
      id: 'mqf-choose',
      prompt: 'An order pipeline needs replay and many independent consumers of one stream. SQS or Kafka?',
      options: ['Kafka', 'SQS', 'Either; they’re equivalent', 'Redis Pub/Sub'],
      answer: 'Kafka',
      explanation: 'SQS deletes on ack and has no replay. For plain job queues on AWS, start with SQS.',
      stepId: 'choosing',
    },
  ],
}
