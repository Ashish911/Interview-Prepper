import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Events Pub Sub/System Design
 * Masterclass 4 — Events and pub sub.md, section "Event-driven architecture
 * patterns" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const owner = (holds?: string): FlowNode => ({ id: 'owner', name: 'Orders', sub: 'owner', holds, tone: 'blue' })
const sub = (holds?: string): FlowNode => ({ id: 'sub', name: 'Shipping', sub: 'subscriber', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  notification: {
    title: 'Event notification',
    nodes: [owner(), sub()],
    arrows: [
      { from: 'owner', to: 'sub', label: 'OrderPlaced {orderId: 42}' },
      { from: 'sub', to: 'owner', label: 'GET /orders/42 for details' },
    ],
    caption: 'Small events and fresh data, but subscribers depend on the owner being up.',
  },
  'state-transfer': {
    title: 'Event-carried state',
    nodes: [owner(), sub('copy')],
    arrows: [{ from: 'owner', to: 'sub', label: 'OrderPlaced + lines, totals', tone: 'green' }],
    caption: 'Subscribers keep a local copy and never call back: available and fast, but duplicated and eventual.',
  },
  cqrs: {
    title: 'CQRS',
    nodes: [
      { id: 'cmd', name: 'Commands', tone: 'violet' },
      { id: 'write', name: 'Write model', sub: 'Postgres', tone: 'blue' },
      { id: 'search', name: 'Search view', sub: 'Elasticsearch', tone: 'green' },
      { id: 'dash', name: 'Dashboard', sub: 'Redis', tone: 'green' },
    ],
    arrows: [
      { from: 'cmd', to: 'write', label: 'update' },
      { from: 'write', to: 'search', label: 'events → projection', later: true },
      { from: 'write', to: 'dash', label: 'events → projection', later: true },
    ],
    caption: 'Each read model is shaped for its query and scales on its own, slightly behind the write side.',
  },
  choreography: {
    title: 'A choreographed saga',
    nodes: [
      { id: 'orders', name: 'Orders', tone: 'blue' },
      { id: 'inventory', name: 'Inventory', tone: 'green' },
      { id: 'payment', name: 'Payment', tone: 'orange' },
      { id: 'shipping', name: 'Shipping', tone: 'violet' },
    ],
    arrows: [
      { from: 'orders', to: 'inventory', label: 'OrderPlaced' },
      { from: 'inventory', to: 'payment', label: 'StockReserved' },
      { from: 'payment', to: 'shipping', label: 'PaymentCaptured' },
    ],
    caption: 'Each service reacts and emits the next event. Past four or five steps, switch to an orchestrator.',
  },
  cdc: {
    title: 'Change data capture',
    nodes: [
      { id: 'app', name: 'App', tone: 'blue' },
      { id: 'pg', name: 'Postgres', holds: 'WAL', tone: 'green' },
      { id: 'debezium', name: 'Debezium', tone: 'violet' },
      { id: 'kafka', name: 'Kafka', holds: 'events', tone: 'orange' },
    ],
    arrows: [
      { from: 'app', to: 'pg', label: 'commit' },
      { from: 'debezium', to: 'pg', label: 'read the log', later: true },
      { from: 'debezium', to: 'kafka', label: 'publish', later: true, tone: 'orange' },
    ],
    caption: 'Events that exactly match committed data, with no app changes. The engine behind the outbox.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  lightest: {
    title: 'Lightest first',
    layers: [
      { id: 'notification', name: 'Event notification', note: 'Lightest', tone: 'green' },
      { id: 'state', name: 'State transfer', tone: 'blue' },
      { id: 'cqrs', name: 'CQRS', tone: 'violet' },
      { id: 'sourcing', name: 'Event sourcing', note: 'Heaviest', tone: 'rose' },
    ],
    caption: 'Know what each buys and costs, and use the lightest one that solves the problem.',
  },
})

const timeline = timelineVisual({
  'event-sourcing': {
    title: 'Replay to rebuild',
    events: [
      { id: 'd1', at: 0.05, label: 'Deposited 100', tone: 'green' },
      { id: 'w1', at: 0.3, label: 'Withdrawn 30', tone: 'orange' },
      { id: 'snap', at: 0.52, label: 'snapshot: 70', tone: 'violet' },
      { id: 'd2', at: 0.72, label: 'Deposited 50', tone: 'green' },
      { id: 'balance', at: 0.95, label: 'balance 120', detail: 'replayed', tone: 'blue' },
    ],
    caption: 'The events are the truth: a full audit trail and time travel, at the cost of harder schemas and queries.',
  },
})

export const eventDrivenPatterns: TechnicalTopic = {
  kind: 'technical',
  id: 'event-driven-patterns',
  title: 'Event-Driven Patterns',
  summary: 'Notification vs event-carried state, event sourcing, CQRS, choreographed sagas and CDC.',
  steps: [
    {
      id: 'lightest',
      heading: 'Use the lightest pattern',
      explanation:
        'Four patterns cover most event-driven designs. Know what each buys and what it costs, and use the **lightest** one that solves the problem.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'notification',
      heading: '1. Event notification',
      explanation:
        'The event carries only an ID: `OrderPlaced {orderId: 42}`, and subscribers call back for details. Small events and always-fresh data, but subscribers depend on the owner being up, and a popular event can **flood the owner with callbacks**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'state-transfer',
      heading: '2. Event-carried state transfer',
      explanation:
        'The event carries the data subscribers need: order lines, totals, customer ID. Subscribers keep a local copy and never call back. Highly available and fast, at the cost of bigger events and duplicated, eventually consistent data.\n\nThis is **the usual choice between microservices**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'event-sourcing',
      heading: '3. Event sourcing',
      explanation:
        'The events **are** the source of truth. Instead of a balance, store `Deposited`, `Withdrawn`… and rebuild state by replaying them, with periodic snapshots for speed. A perfect audit trail, time travel, new views from history.\n\nBut harder schema evolution, harder queries and a steep learning curve. It suits ledgers, banking, inventory and compliance-heavy domains, **not every service**.',
      callout: { kind: 'watch-out', text: 'Event sourcing is for domains that need the history, not a default.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'cqrs',
      heading: '4. CQRS',
      explanation:
        'Separate the **write model** from the **read models**. Commands update a normalised store such as Postgres; events update read-optimised projections: Elasticsearch for search, Redis for dashboards.\n\nThe read side lags slightly, so the UI must tolerate it: show “processing”, or apply the change optimistically.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'choreography',
      heading: 'Sagas with events',
      explanation:
        'Each service reacts to the previous event and emits its own: `OrderPlaced` → inventory reserves → `StockReserved` → payment charges → `PaymentCaptured` → shipping. On failure, compensating events undo earlier steps.\n\nPast **four or five steps**, switch to an orchestrator (Step Functions, Temporal) so the flow is visible in one place.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cdc',
      heading: 'Change data capture',
      explanation:
        'CDC turns database changes into events without changing application code. **Debezium** reads the Postgres WAL or MySQL binlog; DynamoDB Streams does the same for DynamoDB.\n\nIt’s the most reliable way to publish events that exactly match committed data, and the engine behind the outbox pattern.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'evp-notification-risk',
      prompt: 'What’s the risk of event notification (an event carrying only an ID)?',
      options: [
        'Subscribers depend on the owner being up, and a popular event floods it with callbacks',
        'Events get too large',
        'Data goes stale',
        'Subscribers can’t find the owner',
      ],
      answer: 'Subscribers depend on the owner being up, and a popular event floods it with callbacks',
      explanation: 'In return the events stay small and the data is always fresh.',
      stepId: 'notification',
    },
    {
      id: 'evp-ecst',
      prompt: 'Which pattern is the usual choice between microservices?',
      options: ['Event-carried state transfer', 'Event notification', 'Event sourcing everywhere', 'Two-phase commit'],
      answer: 'Event-carried state transfer',
      explanation: 'Subscribers keep a local copy and never call back.',
      stepId: 'state-transfer',
    },
    {
      id: 'evp-ecst-cost',
      prompt: 'What does event-carried state transfer cost?',
      options: [
        'Bigger events and duplicated, eventually consistent data',
        'Callbacks to the owner on every event',
        'Losing the audit trail',
        'Synchronous coupling',
      ],
      answer: 'Bigger events and duplicated, eventually consistent data',
      explanation: 'It buys availability and speed.',
      stepId: 'state-transfer',
    },
    {
      id: 'evp-sourcing-fit',
      prompt: 'Where is event sourcing worth its complexity?',
      options: ['Ledgers, banking, inventory and compliance-heavy domains', 'Every microservice', 'Simple CRUD admin screens', 'Caching layers'],
      answer: 'Ledgers, banking, inventory and compliance-heavy domains',
      explanation: 'It brings harder schema evolution, harder queries and a steep learning curve.',
      stepId: 'event-sourcing',
    },
    {
      id: 'evp-snapshots',
      prompt: 'In event sourcing, what keeps rebuilding state fast?',
      options: ['Periodic snapshots', 'Deleting old events', 'A larger Kafka cluster', 'Read replicas'],
      answer: 'Periodic snapshots',
      explanation: 'State is rebuilt from the latest snapshot plus the events after it.',
      stepId: 'event-sourcing',
    },
    {
      id: 'evp-cqrs-lag',
      prompt: 'With CQRS, the read side lags slightly. How should the UI cope?',
      options: [
        'Show “processing”, or apply the change optimistically',
        'Block until the projection updates',
        'Read from the write model for every screen',
        'Hide the change',
      ],
      answer: 'Show “processing”, or apply the change optimistically',
      explanation: 'Projections update from events, a little behind the write.',
      stepId: 'cqrs',
    },
    {
      id: 'evp-orchestrate',
      prompt: 'A choreographed saga grows past four or five steps. What should you do?',
      options: [
        'Switch to an orchestrator so the flow is visible in one place',
        'Add more events',
        'Use two-phase commit',
        'Merge the services',
      ],
      answer: 'Switch to an orchestrator so the flow is visible in one place',
      explanation: 'Step Functions or Temporal.',
      stepId: 'choreography',
    },
    {
      id: 'evp-cdc',
      prompt: 'How does Debezium produce events?',
      options: [
        'It reads the database’s log (Postgres WAL, MySQL binlog)',
        'It polls every table every second',
        'Apps call its API',
        'It parses application logs',
      ],
      answer: 'It reads the database’s log (Postgres WAL, MySQL binlog)',
      explanation: 'So events exactly match committed data, without app code changes.',
      stepId: 'cdc',
    },
  ],
}
