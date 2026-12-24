import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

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
      { id: 'g1', name: 'Email', sub: 'offset 1,042', tone: 'green' },
      { id: 'g2', name: 'Analytics', sub: 'offset 0', tone: 'violet' },
    ],
    arrows: [
      { from: 'log', to: 'g1', label: 'every event' },
      { from: 'log', to: 'g2', label: 'every event, from the start', later: true },
    ],
    caption: 'Each group tracks its own offset: a queue inside a group, pub/sub across groups.',
  },
  'why-pubsub': {
    title: 'One fact, many uses',
    nodes: [
      { id: 'orders', name: 'Orders', tone: 'blue' },
      { id: 'topic', name: 'Topic', tone: 'orange' },
      { id: 'email', name: 'Email', tone: 'green' },
      { id: 'analytics', name: 'Analytics', tone: 'green' },
      { id: 'loyalty', name: 'Loyalty', holds: 'down', tone: 'rose' },
    ],
    arrows: [
      { from: 'orders', to: 'topic', label: 'OrderPlaced' },
      { from: 'topic', to: 'email', label: 'copy', tone: 'green' },
      { from: 'topic', to: 'analytics', label: 'copy', tone: 'green' },
      { from: 'topic', to: 'loyalty', label: 'waits for it', later: true, tone: 'rose' },
    ],
    caption: 'A sixth subscriber needs no change to orders, and orders doesn’t fail when loyalty is down.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'event-is-fact': {
    title: 'Three kinds of message',
    items: [
      { id: 'command', name: 'ChargeCard', detail: 'Command: one handler, can refuse', mark: 'DO THIS', tone: 'orange', markTone: 'orange' },
      { id: 'event', name: 'PaymentCaptured', detail: 'Event: 0..N subscribers, past tense', mark: 'HAPPENED', tone: 'green', markTone: 'green' },
      { id: 'query', name: 'GetOrderStatus', detail: 'Query: one responder', mark: 'TELL ME', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'An event is a fact. Its publisher doesn’t know or care who listens.',
  },
  'the-cost': {
    title: 'The cost',
    items: [
      { id: 'stack', name: 'No single call stack', detail: 'Flows get harder to follow', tone: 'rose' },
      { id: 'eventual', name: 'Eventual consistency', detail: 'Across services', tone: 'orange' },
      { id: 'contracts', name: 'Contracts are public APIs', detail: 'And hard to change', tone: 'orange' },
      { id: 'observability', name: 'Observability required', detail: 'Correlation IDs, tracing', tone: 'violet' },
    ],
    caption: 'Loose coupling isn’t free: you pay in traceability and consistency.',
  },
  'delivery-choices': {
    title: 'Choices to state',
    items: [
      { id: 'durable', name: 'Durable or ephemeral?', detail: 'Does an offline subscriber get it later?', holds: '1', tone: 'blue' },
      { id: 'push', name: 'Push or pull?', holds: '2', tone: 'blue' },
      { id: 'filter', name: 'Where to filter?', detail: 'Broker (SNS, EventBridge) or consumer', holds: '3', tone: 'violet' },
      { id: 'order', name: 'Ordering', detail: 'Per key at best: FIFO, partitions', holds: '4', tone: 'orange' },
    ],
    caption: 'Per-aggregate topics keep one order’s events in order: they share a partition key.',
  },
})

const compare = compareVisual({
  'buses-ephemeral': {
    title: 'Bus or ephemeral',
    sides: [{ name: 'EventBridge', holds: 'bus', tone: 'orange' }, { name: 'Redis Pub/Sub', holds: 'fire', tone: 'rose' }],
    rows: [
      { id: 'routing', label: 'Routing', values: ['Rules match on content', 'Channels'] },
      { id: 'offline', label: 'Offline subscriber', values: ['Archive and replay', 'Misses it entirely'], win: 0 },
      { id: 'latency', label: 'Latency', values: ['Higher', 'Very low'], win: 1 },
      { id: 'use', label: 'Use for', values: ['Business events', 'Invalidation, presence'] },
    ],
    caption: 'Never carry business events on fire-and-forget pub/sub. NATS core behaves like Redis here.',
  },
})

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
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'why-pubsub',
      heading: 'Why it matters at scale',
      explanation:
        'Publishers send to a **topic**; every **subscription** gets its own copy and is consumed independently.\n\n**Loose coupling**: orders publishes `OrderPlaced`; email, analytics, loyalty and fraud subscribe, and a sixth consumer needs no change to orders. **Availability**: orders doesn’t fail when loyalty is down. **Team autonomy**: each team owns its consumer and its copy of the data.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'the-cost',
      heading: 'The cost',
      explanation:
        'Flows get harder to follow: there’s no single call stack. Data across services is **eventually consistent**. Event contracts become public APIs that are hard to change. Good observability (correlation IDs, tracing) stops being optional.',
      illustration: { kind: 'visual', visual: board },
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
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'delivery-choices',
      heading: 'Choices to state',
      explanation:
        '**Durable or ephemeral**: does an offline subscriber get it later? **Push or pull**? **Filtering** at the broker (SNS filter policies, EventBridge rules) or in the consumer? **Ordering**: per key at best (SNS FIFO plus SQS FIFO, or Kafka partitions).\n\nPer-aggregate topics (`orders.events` carrying `OrderPlaced`, `OrderShipped`…) keep one order’s events in order, because they share a partition key.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ev-command',
      prompt: 'Which of these is a command rather than an event?',
      options: ['OrderPlaced', 'ChargeCard', 'PaymentCaptured', 'OrderShipped'],
      answer: 'ChargeCard',
      explanation: 'Commands are imperative and go to one handler that may refuse. Events are past tense.',
      stepId: 'event-is-fact',
    },
    {
      id: 'ev-refuse',
      prompt: 'Can a subscriber refuse an event?',
      options: [
        'No: it states something that already happened',
        'Only during a partition',
        'Yes, like a command',
        'Only if it’s the first subscriber',
      ],
      answer: 'No: it states something that already happened',
      explanation: 'A command can be refused; an event is a fact.',
      stepId: 'event-is-fact',
    },
    {
      id: 'ev-sixth',
      prompt: 'Orders publishes OrderPlaced. A sixth team wants to react to it. What changes in orders?',
      options: ['Orders needs a new endpoint', 'Nothing: the new team just subscribes', 'A shared database table', 'Orders must call the new service'],
      answer: 'Nothing: the new team just subscribes',
      explanation: 'That’s the loose coupling pub/sub buys.',
      stepId: 'why-pubsub',
    },
    {
      id: 'ev-cost',
      prompt: 'Which is a real cost of event-driven design?',
      options: [
        'Strong consistency everywhere',
        'Lower availability for publishers',
        'Tighter coupling between services',
        'No single call stack, so flows are harder to follow',
      ],
      answer: 'No single call stack, so flows are harder to follow',
      explanation: 'Plus eventual consistency and event contracts that are hard to change.',
      stepId: 'the-cost',
    },
    {
      id: 'ev-fanout',
      prompt: 'With SNS → SQS fan-out, the loyalty consumer is down. What happens to the others?',
      options: [
        'SNS retries every subscriber',
        'Loyalty’s events are lost',
        'They all stop',
        'They carry on; only loyalty’s own queue fills up',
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
        'It needs Kafka underneath',
        'It’s too slow',
        'It can’t fan out',
        'An offline subscriber misses messages entirely',
      ],
      answer: 'An offline subscriber misses messages entirely',
      explanation: 'Use it for ephemeral signals like cache invalidation or presence.',
      stepId: 'buses-ephemeral',
    },
    {
      id: 'ev-ordering',
      prompt: 'What’s the best ordering pub/sub can offer?',
      options: ['Ordering by subscriber name', 'Per key, e.g. by partition key', 'None at all', 'Global ordering across all events'],
      answer: 'Per key, e.g. by partition key',
      explanation: 'SNS FIFO plus SQS FIFO, or Kafka partitions.',
      stepId: 'delivery-choices',
    },
  ],
}
