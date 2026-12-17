import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Events Pub Sub/System Design
 * Masterclass 4 — Events and pub sub.md, sections "Events, commands and the
 * pub/sub model" and "Pub/sub mechanics and topologies" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const orders: FlowNode = { id: 'orders', name: 'Orders', sub: 'publisher', tone: 'blue' }
const topic: FlowNode = { id: 'topic', name: 'SNS topic', sub: 'OrderPlaced', tone: 'orange' }
const q = (id: string, name: string, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id, name, sub: 'own SQS queue', holds, tone })

const frames: Record<string, FlowFrame> = {
  'fan-out': {
    title: 'Fan-out to queues',
    nodes: [orders, topic, q('email', 'Email'), q('loyalty', 'Loyalty', 'backlog', 'rose'), q('fraud', 'Fraud')],
    arrows: [
      { from: 'orders', to: 'topic', label: 'publish once' },
      { from: 'topic', to: 'email', label: 'copy' },
      { from: 'topic', to: 'loyalty', label: 'copy: consumer down', tone: 'rose' },
      { from: 'topic', to: 'fraud', label: 'copy' },
    ],
    caption: 'Each subscriber has its own queue, so a slow or dead consumer only delays itself.',
  },
  'consumer-groups': {
    title: 'Kafka consumer groups',
    nodes: [
      { id: 'log', name: 'orders.events', sub: 'partitioned log', tone: 'orange' },
      { id: 'g1', name: 'Group: email', sub: 'offset 1,042', tone: 'green' },
      { id: 'g2', name: 'Group: analytics', sub: 'offset 0: replay', tone: 'violet' },
    ],
    arrows: [
      { from: 'log', to: 'g1', label: 'every event' },
      { from: 'log', to: 'g2', label: 'every event, from the start', later: true },
    ],
    caption: 'Each group tracks its own offset: a queue inside a group, pub/sub across groups.',
  },
}

const flow = cacheFlowVisual(frames)

export const eventsAndPubSub: TechnicalTopic = {
  kind: 'technical',
  id: 'events-and-pub-sub',
  title: 'Events and Pub/Sub',
  summary: 'Commands vs events, why loose coupling pays, and fan-out, consumer groups and event buses.',
  steps: [
    {
      id: 'event-is-fact',
      heading: 'An event is a fact',
      explanation:
        'An event states something that **already happened**: `OrderPlaced`. The publisher doesn’t know or care who listens. That inversion lets you add behaviour without touching the service that owns the data.\n\nA **command** (`ChargeCard`) is imperative, goes to exactly one handler, and can be refused. An **event** (`PaymentCaptured`) is past tense, goes to zero or more subscribers, and can’t be refused. A **query** (`GetOrderStatus`) asks one responder.',
      callout: { kind: 'key-idea', text: 'Command: “do this”. Event: “this happened”. Query: “tell me”.' },
    },
    {
      id: 'why-pubsub',
      heading: 'Why it matters at scale',
      explanation:
        'Publishers send to a **topic**; every **subscription** gets its own copy and is consumed independently.\n\n**Loose coupling**: orders publishes `OrderPlaced`; email, analytics, loyalty and fraud subscribe, and a sixth consumer needs no change to orders. **Availability**: orders doesn’t fail when loyalty is down. **Team autonomy**: each team owns its consumer and its copy of the data.',
    },
    {
      id: 'the-cost',
      heading: 'The cost',
      explanation:
        'Flows get harder to follow: there’s no single call stack. Data across services is **eventually consistent**. Event contracts become public APIs that are hard to change. Good observability (correlation IDs, tracing) stops being optional.',
    },
    {
      id: 'fan-out',
      heading: 'Fan-out to queues',
      explanation:
        '**SNS → SQS**: a topic pushes each event into one SQS queue per subscriber. Each queue buffers for its consumer, with its own retries, DLQ and attribute filters. If one consumer is down, its queue fills while the others carry on.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'consumer-groups',
      heading: 'Logs with consumer groups',
      explanation:
        '**Kafka**: events append to a partitioned topic and are kept for a retention period. Each **consumer group** tracks its own offsets: inside a group, partitions are shared like a queue; across groups, every group sees every event. A new group can start from the beginning and replay history.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'buses-ephemeral',
      heading: 'Buses and ephemeral pub/sub',
      explanation:
        '**EventBridge**: producers send to a bus; rules match on content and route to Lambda, SQS, Step Functions or other accounts, with a schema registry, archive and replay.\n\n**Redis Pub/Sub, NATS core**: very low latency, but an offline subscriber misses messages entirely. Fine for ephemeral signals (cache invalidation, presence), not business events.',
      callout: { kind: 'watch-out', text: 'Never carry business events on fire-and-forget pub/sub.' },
    },
    {
      id: 'delivery-choices',
      heading: 'Choices to state',
      explanation:
        '**Durable or ephemeral**: does an offline subscriber get it later? **Push or pull**? **Filtering** at the broker (SNS filter policies, EventBridge rules) or in the consumer? **Ordering**: per key at best (SNS FIFO plus SQS FIFO, or Kafka partitions).\n\nPer-aggregate topics (`orders.events` carrying `OrderPlaced`, `OrderShipped`…) keep one order’s events in order, because they share a partition key.',
    },
  ],
  questions: [
    {
      id: 'ev-command',
      prompt: 'Which of these is a command rather than an event?',
      options: ['ChargeCard', 'PaymentCaptured', 'OrderPlaced', 'OrderShipped'],
      answer: 'ChargeCard',
      explanation: 'Commands are imperative and go to one handler that may refuse. Events are past tense.',
      stepId: 'event-is-fact',
    },
    {
      id: 'ev-refuse',
      prompt: 'Can a subscriber refuse an event?',
      options: [
        'No: it states something that already happened',
        'Yes, like a command',
        'Only if it’s the first subscriber',
        'Only during a partition',
      ],
      answer: 'No: it states something that already happened',
      explanation: 'A command can be refused; an event is a fact.',
      stepId: 'event-is-fact',
    },
    {
      id: 'ev-sixth',
      prompt: 'Orders publishes OrderPlaced. A sixth team wants to react to it. What changes in orders?',
      options: ['Nothing: the new team just subscribes', 'Orders must call the new service', 'Orders needs a new endpoint', 'A shared database table'],
      answer: 'Nothing: the new team just subscribes',
      explanation: 'That’s the loose coupling pub/sub buys.',
      stepId: 'why-pubsub',
    },
    {
      id: 'ev-cost',
      prompt: 'Which is a real cost of event-driven design?',
      options: [
        'No single call stack, so flows are harder to follow',
        'Strong consistency everywhere',
        'Tighter coupling between services',
        'Lower availability for publishers',
      ],
      answer: 'No single call stack, so flows are harder to follow',
      explanation: 'Plus eventual consistency and event contracts that are hard to change.',
      stepId: 'the-cost',
    },
    {
      id: 'ev-fanout',
      prompt: 'With SNS → SQS fan-out, the loyalty consumer is down. What happens to the others?',
      options: [
        'They carry on; only loyalty’s own queue fills up',
        'They all stop',
        'Loyalty’s events are lost',
        'SNS retries every subscriber',
      ],
      answer: 'They carry on; only loyalty’s own queue fills up',
      explanation: 'Each subscriber has its own durable, independently paced queue.',
      stepId: 'fan-out',
    },
    {
      id: 'ev-groups',
      prompt: 'A new analytics consumer group joins a Kafka topic. What can it do?',
      options: ['Start from the beginning and replay history', 'Only see new events', 'Steal partitions from other groups', 'Delete old events'],
      answer: 'Start from the beginning and replay history',
      explanation: 'Each group tracks its own offsets.',
      stepId: 'consumer-groups',
    },
    {
      id: 'ev-redis',
      prompt: 'Why is Redis Pub/Sub wrong for business events?',
      options: [
        'An offline subscriber misses messages entirely',
        'It’s too slow',
        'It can’t fan out',
        'It needs Kafka underneath',
      ],
      answer: 'An offline subscriber misses messages entirely',
      explanation: 'Use it for ephemeral signals like cache invalidation or presence.',
      stepId: 'buses-ephemeral',
    },
    {
      id: 'ev-ordering',
      prompt: 'What’s the best ordering pub/sub can offer?',
      options: ['Per key, e.g. by partition key', 'Global ordering across all events', 'None at all', 'Ordering by subscriber name'],
      answer: 'Per key, e.g. by partition key',
      explanation: 'SNS FIFO plus SQS FIFO, or Kafka partitions.',
      stepId: 'delivery-choices',
    },
  ],
}
