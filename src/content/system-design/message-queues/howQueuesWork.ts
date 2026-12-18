import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Message Queues/System Design
 * Masterclass 3 — Message queues.md, sections "What a message queue is and why
 * you need one" and "Core mechanics" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const producer: FlowNode = { id: 'producer', name: 'Producer', sub: 'checkout API', tone: 'blue' }
const queue = (holds?: string): FlowNode => ({ id: 'queue', name: 'Queue', sub: 'SQS', holds, tone: 'orange' })
const consumer = (n: number, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: `c${n}`, name: `Consumer ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'load-levelling': {
    title: 'Load levelling',
    nodes: [{ id: 'sale', name: 'Flash sale', sub: '20k orders/min', tone: 'violet' }, queue('backlog'), consumer(1, '5k/min')],
    arrows: [
      { from: 'sale', to: 'queue', label: 'spike in' },
      { from: 'queue', to: 'c1', label: 'drain at 5k/min', tone: 'green' },
    ],
    caption: 'The queue absorbs the spike, and the backlog drains when it passes, instead of fulfilment falling over.',
  },
  lifecycle: {
    title: 'Message lifecycle',
    nodes: [producer, queue('msg'), consumer(1, 'working')],
    arrows: [
      { from: 'producer', to: 'queue', label: 'SendMessage' },
      { from: 'c1', to: 'queue', label: 'ReceiveMessage (long poll)' },
      { from: 'queue', to: 'c1', label: 'msg: invisible for 30 s' },
      { from: 'c1', to: 'queue', label: 'DeleteMessage = ack', tone: 'green' },
    ],
    caption: 'The message is deleted only after the consumer confirms it finished.',
  },
  redelivery: {
    title: 'Consumer crashed',
    nodes: [producer, queue('msg'), consumer(1, 'crashed', 'rose'), consumer(2, 'working')],
    arrows: [
      { from: 'queue', to: 'c1', label: 'msg, then no ack', tone: 'rose' },
      { from: 'queue', to: 'c2', label: 'visible again: redeliver', later: true },
    ],
    caption: 'The visibility timeout expired without an ack, so another consumer gets the message.',
  },
  buffer: {
    title: 'A buffer between speeds',
    nodes: [
      { id: 'checkout', name: 'Checkout', holds: '80 ms', tone: 'blue' },
      { id: 'queue', name: 'Queue', holds: 'waiting', tone: 'orange' },
      { id: 'email', name: 'Email', sub: 'down 10 min', tone: 'green' },
    ],
    arrows: [
      { from: 'checkout', to: 'queue', label: 'drop message' },
      { from: 'queue', to: 'email', label: 'when it has capacity', later: true, tone: 'green' },
    ],
    caption: 'Decoupled in time: checkout returns fast, messages wait out an email outage, each side scales alone.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'queue-vs-pubsub': {
    title: 'Queue or pub/sub',
    sides: [{ name: 'Queue', holds: '1', tone: 'blue' }, { name: 'Pub/sub', holds: 'N', tone: 'violet' }],
    rows: [
      { id: 'who', label: 'Each message goes to', values: ['One competing worker', 'Every subscriber'] },
      { id: 'what', label: 'Distributes', values: ['Work', 'Facts'] },
      { id: 'kafka', label: 'Kafka groups act so', values: ['Inside a group', 'Across groups'] },
    ],
    caption: 'They combine: SNS fans out to several SQS queues. Don’t queue what the user needs in this response.',
  },
  'push-pull': {
    title: 'Push or pull',
    sides: [{ name: 'Pull', holds: 'ask', tone: 'green' }, { name: 'Push', holds: 'send', tone: 'orange' }],
    rows: [
      { id: 'who', label: 'Examples', values: ['SQS, Kafka', 'RabbitMQ, SNS → HTTP'] },
      { id: 'latency', label: 'Latency', values: ['Poll interval', 'Lower'], win: 1 },
      { id: 'pressure', label: 'Slow consumers', values: ['Natural backpressure', 'Can be overwhelmed'], win: 0 },
    ],
    caption: 'Keep bodies small. Big payloads go to S3 with a pointer in the message: the claim-check pattern.',
  },
  'broker-vs-log': {
    title: 'Broker or log',
    sides: [{ name: 'Broker', holds: 'ack', tone: 'blue' }, { name: 'Log', holds: 'offset', tone: 'green' }],
    rows: [
      { id: 'after', label: 'After an ack', values: ['Deleted', 'Kept for retention'] },
      { id: 'tracks', label: 'Tracks', values: ['Each message', 'Each consumer’s offset'] },
      { id: 'replay', label: 'Replay, rewind', values: ['No', 'Yes'], win: 1 },
      { id: 'easy', label: 'Makes easy', values: ['Routing, priorities', 'New readers of history'] },
    ],
    caption: 'RabbitMQ and SQS are brokers; Kafka and Kinesis are logs a buggy consumer can rewind.',
  },
})

export const howQueuesWork: TechnicalTopic = {
  kind: 'technical',
  id: 'how-message-queues-work',
  title: 'How Message Queues Work',
  summary: 'What a queue buys you, queue vs pub/sub, the message lifecycle, acks, and brokers vs logs.',
  steps: [
    {
      id: 'buffer',
      heading: 'A buffer between two speeds',
      explanation:
        'A message queue sits between a **producer** that creates work and a **consumer** that does it. The producer drops a message in and moves on; the consumer picks it up when it has capacity.\n\nIt buys **decoupling in time** (checkout returns in 80 ms while receipts and analytics happen later), **resilience** (if email is down for 10 minutes, messages wait), and **independent scaling** of producers and consumers.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'load-levelling',
      heading: 'Load levelling',
      explanation:
        'A flash sale produces 20,000 orders a minute, but fulfilment handles 5,000. The queue absorbs the spike, and the backlog drains when the spike passes.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'queue-vs-pubsub',
      heading: 'Queue or pub/sub?',
      explanation:
        'In a **queue** (point-to-point), each message is processed by exactly one of a pool of competing workers: it distributes **work**. In **pub/sub**, every subscriber gets its own copy: it broadcasts **facts**.\n\nThey combine: SNS fans out to several SQS queues, and Kafka consumer groups act like a queue inside each group and like pub/sub across groups.\n\nDon’t queue when the user needs the result in the same response (a login, a search).',
      callout: { kind: 'key-idea', text: 'A queue distributes work. Pub/sub broadcasts facts.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'lifecycle',
      heading: 'The message lifecycle',
      explanation:
        'Using SQS as the example: 1 the producer sends, and the broker writes to several AZs before acknowledging. 2 The consumer polls, with **long polling** up to 20 s to avoid empty responses. 3 The message becomes **invisible** for the visibility timeout. 4 The consumer processes it and **deletes** it: that’s the ack.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'redelivery',
      heading: 'When the consumer crashes',
      explanation:
        'If the consumer crashes, or the visibility timeout expires first, the message reappears and another consumer gets it.\n\n**Auto-ack** removes a message on delivery: fast, but a crash loses it. **Manual ack** removes it after processing: safe, and standard. A **nack** asks for redelivery now, or routing to a dead-letter queue.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'push-pull',
      heading: 'Push or pull',
      explanation:
        '**Pull** (SQS, Kafka): consumers ask when ready, which gives natural backpressure. **Push** (RabbitMQ with prefetch limits, SNS to HTTP): lower latency, but the broker can overwhelm slow consumers.\n\nKeep message bodies small, with IDs (message, correlation, trace), content type and schema version in attributes. Put large payloads in S3 and send a pointer: the **claim-check** pattern.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'broker-vs-log',
      heading: 'Broker or log?',
      explanation:
        'A **broker** (RabbitMQ, SQS) deletes a message once it’s acknowledged, and makes per-message acks, routing and priorities easy.\n\nA **log** (Kafka, Kinesis) keeps messages for a retention period and tracks each consumer’s **offset**. A new consumer can replay history, and a buggy one can rewind and reprocess.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'mq-decouple',
      prompt: 'The email service is down for 10 minutes. With a queue in between, what happens?',
      options: [
        'Messages wait in the queue; nothing is lost and nothing upstream fails',
        'Checkout fails until email recovers',
        'The queue drops the messages',
        'The producer retries every second',
      ],
      answer: 'Messages wait in the queue; nothing is lost and nothing upstream fails',
      explanation: 'That’s the resilience a queue buys.',
      stepId: 'buffer',
    },
    {
      id: 'mq-levelling',
      prompt: 'A spike sends 20,000 orders a minute; fulfilment handles 5,000. What does the queue do?',
      options: ['Absorbs the spike; the backlog drains afterwards', 'Rejects 15,000 orders', 'Speeds up fulfilment', 'Duplicates the orders'],
      answer: 'Absorbs the spike; the backlog drains afterwards',
      explanation: 'Load levelling.',
      stepId: 'load-levelling',
    },
    {
      id: 'mq-queue-vs-pubsub',
      prompt: 'How many consumers process each message in a point-to-point queue?',
      options: ['Exactly one of the competing workers', 'Every subscriber gets a copy', 'None until replayed', 'Two, for safety'],
      answer: 'Exactly one of the competing workers',
      explanation: 'In pub/sub, every subscriber gets its own copy.',
      stepId: 'queue-vs-pubsub',
    },
    {
      id: 'mq-no-queue',
      prompt: 'When should you NOT put a queue in the path?',
      options: [
        'When the user needs the result in the same response, like a login or search',
        'When sending emails',
        'When smoothing bursts into a database',
        'When processing images',
      ],
      answer: 'When the user needs the result in the same response, like a login or search',
      explanation: 'Queues decouple in time, which is exactly what those requests can’t have.',
      stepId: 'queue-vs-pubsub',
    },
    {
      id: 'mq-ack',
      prompt: 'What counts as the acknowledgement in SQS?',
      options: ['DeleteMessage after processing', 'ReceiveMessage', 'The visibility timeout expiring', 'SendMessage returning'],
      answer: 'DeleteMessage after processing',
      explanation: 'Until then, the message is only invisible, not gone.',
      stepId: 'lifecycle',
    },
    {
      id: 'mq-crash',
      prompt: 'A consumer crashes mid-message. What happens to the message?',
      options: [
        'It reappears after the visibility timeout, and another consumer gets it',
        'It’s lost',
        'It goes straight to the DLQ',
        'The producer resends it',
      ],
      answer: 'It reappears after the visibility timeout, and another consumer gets it',
      explanation: 'Manual ack after processing is what makes this safe.',
      stepId: 'redelivery',
    },
    {
      id: 'mq-claim-check',
      prompt: 'A message’s payload is a large file. What do you do?',
      options: ['Store it in S3 and send a pointer: the claim-check pattern', 'Split it across 100 messages', 'Compress it into the body', 'Use a bigger queue'],
      answer: 'Store it in S3 and send a pointer: the claim-check pattern',
      explanation: 'Keep message bodies small.',
      stepId: 'push-pull',
    },
    {
      id: 'mq-replay',
      prompt: 'You need a new consumer to replay last week’s messages. Which kind of system?',
      options: ['A log, like Kafka or Kinesis', 'A broker, like SQS', 'Redis Pub/Sub', 'Any queue can'],
      answer: 'A log, like Kafka or Kinesis',
      explanation: 'A broker deletes messages once acknowledged; a log keeps them and tracks offsets.',
      stepId: 'broker-vs-log',
    },
  ],
}
