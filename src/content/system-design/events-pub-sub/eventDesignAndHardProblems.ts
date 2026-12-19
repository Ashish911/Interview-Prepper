import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Events Pub Sub/System Design
 * Masterclass 4 — Events and pub sub.md, sections "Event design and schema
 * evolution", "The hard problems", "Technologies" and "Interview playbook and
 * cheat sheet" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const bus: FlowNode = { id: 'bus', name: 'Topic', sub: 'customer events', tone: 'orange' }
const view = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'view', name: 'customer_view', holds, tone })

const frames: Record<string, FlowFrame> = {
  'out-of-order': {
    title: 'Stale versions ignored',
    nodes: [bus, view('v8')],
    arrows: [
      { from: 'bus', to: 'view', label: 'email change, version 8', tone: 'green' },
      { from: 'bus', to: 'view', label: 'late: version 7, ignored', later: true, tone: 'rose' },
    ],
    caption: 'The consumer stores the last version applied and ignores anything older.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  compatibility: {
    title: 'Safe changes',
    items: [
      { id: 'add', name: 'Add an optional field', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'type', name: 'Add a new event type', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'remove', name: 'Remove a field', mark: 'BREAKS', tone: 'rose', markTone: 'rose' },
      { id: 'rename', name: 'Rename a field', detail: 'Add the new one, deprecate the old', mark: 'BREAKS', tone: 'rose', markTone: 'rose' },
      { id: 'meaning', name: 'Change type or meaning', detail: 'Publish a new version', mark: 'BREAKS', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'A schema registry fails the build on a breaking change, instead of production.',
  },
  'dual-write-dupes': {
    title: 'Three classic bugs',
    items: [
      { id: 'dual', name: 'Dual write', detail: 'Commit ok, publish fails (or reverse)', mark: 'OUTBOX', tone: 'rose', markTone: 'green' },
      { id: 'dupes', name: 'Duplicates', detail: 'At-least-once redelivers', mark: 'DEDUP ID', tone: 'orange', markTone: 'green' },
      { id: 'lost', name: 'Lost events', detail: 'Ephemeral pub/sub, offline subscriber', mark: 'DURABLE', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Each has a standard fix: outbox or CDC, idempotent consumers, durable subscriptions.',
  },
  'more-problems': {
    title: 'More hard problems',
    items: [
      { id: 'loops', name: 'Event loops', mark: 'CAUSATION', tone: 'rose', markTone: 'green' },
      { id: 'slow', name: 'Slow consumers', mark: 'LAG ALARM', tone: 'orange', markTone: 'green' },
      { id: 'trace', name: 'Untraceable flows', mark: 'CORRELATE', tone: 'orange', markTone: 'green' },
      { id: 'projection', name: 'Broken projection', mark: 'REPLAY', tone: 'violet', markTone: 'green' },
      { id: 'gdpr', name: 'GDPR in an immutable log', mark: 'SHRED KEY', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Crypto-shredding: encrypt per user, then delete the key. Name these before the interviewer does.',
  },
  'tech-and-playbook': {
    title: 'On AWS',
    items: [
      { id: 'eventbridge', name: 'EventBridge', detail: 'Business events, content routing', tone: 'orange' },
      { id: 'sns', name: 'SNS → SQS', detail: 'Simple, high-volume fan-out', tone: 'blue' },
      { id: 'kafka', name: 'Kafka/MSK, Kinesis', detail: 'Retention, replay, stream processing', tone: 'green' },
    ],
    caption: 'Then say: the event and its subscribers, its payload, reliable publishing, duplicates, tracing.',
  },
})

const timeline = timelineVisual({
  versioning: {
    title: 'Moving to v2',
    events: [
      { id: 'v1', at: 0.05, label: 'v1 only', tone: 'paper' },
      { id: 'v2', at: 0.3, label: 'publish v2', detail: 'alongside v1', tone: 'blue' },
      { id: 'migrated', at: 0.72, label: 'consumers moved', tone: 'green' },
      { id: 'drop', at: 0.93, label: 'remove v1', tone: 'violet' },
    ],
    ranges: [{ id: 'both', from: 0.3, to: 0.93, label: 'both published', tone: 'blue' }],
    caption: 'OrderPlaced.v2 runs beside v1 until v1’s consumers are gone. AsyncAPI documents it all.',
  },
})

export const eventDesignAndHardProblems: TechnicalTopic = {
  kind: 'technical',
  id: 'event-design-and-hard-problems',
  title: 'Event Design and Hard Problems',
  summary: 'Well-formed events, safe schema changes, and the failures every event-driven system meets.',
  steps: [
    {
      id: 'envelope',
      heading: 'A well-formed event',
      explanation:
        'An event schema is a public contract with consumers you may not know. Design it as carefully as a REST API. Past tense, business language: `OrderShipped`, not `OrderUpdated`. Include a unique ID (dedup), a timestamp, the aggregate ID (partitioning) and a correlation ID (tracing). Never secrets, minimal personal data, and no generic “entity changed” events.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{
  "id": "01JF8Z3K9Q7X2M4N6P8R0T2V4W",
  "type": "com.acme.orders.OrderPlaced",
  "specversion": "1.0",
  "source": "/orders-service",
  "time": "2026-12-17T08:30:00Z",
  "subject": "order/42",
  "dataschema": "orders/OrderPlaced/v2",
  "correlationid": "c-7f3a",
  "data": { "orderId": 42, "customerId": 7, "totalCents": 9950, "currency": "AUD" }
}`,
      },
    },
    {
      id: 'compatibility',
      heading: 'Safe changes',
      explanation:
        '**Safe**: add an optional field; add a new event type. **Not safe**: remove a field consumers might read; rename a field (add the new one, deprecate the old); change a field’s type or meaning (publish a new version).\n\nA **schema registry** (Confluent for Kafka, EventBridge’s on AWS) checks compatibility at publish time, so a breaking change fails the build instead of production.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'versioning',
      heading: 'Versioning and docs',
      explanation:
        'Put the version in the type or schema (`OrderPlaced.v2`), publish v1 and v2 side by side during migration, and remove v1 when its consumers are gone. With event sourcing, **upcasters** convert old stored events when read.\n\n**AsyncAPI** is to events what OpenAPI is to REST, and an event catalogue (EventCatalog, Backstage) lists who publishes and consumes what.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'dual-write-dupes',
      heading: 'Dual writes and duplicates',
      explanation:
        '**Dual write**: the DB commit succeeds and the publish fails, or the reverse. Fix with the transactional outbox or CDC. **Duplicates**: at-least-once delivery redelivers. Fix with idempotent consumers that dedup on event ID. **Lost events**: ephemeral pub/sub or an offline subscriber. Fix with durable subscriptions.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'out-of-order',
      heading: 'Out-of-order events',
      explanation:
        '`OrderShipped` can arrive before `OrderPaid`. Partition by aggregate ID, give each aggregate a monotonically increasing **version**, and have consumers ignore anything older than what they’ve applied.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'version-check',
      heading: 'The version check',
      explanation: 'The consumer’s update only applies when the incoming version is newer.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `UPDATE customer_view
SET email = :email, version = :version
WHERE customer_id = :id AND version < :version;`,
      },
    },
    {
      id: 'more-problems',
      heading: 'More hard problems',
      explanation:
        '**Event loops**: don’t react to your own events; carry a causation ID. **Slow consumers**: alarm on lag and oldest-message age. **Untraceable flows**: correlation IDs and tracing across async hops. **Broken projection**: replay from the log (Kafka retention, EventBridge archive). **GDPR deletion** from an immutable log: keep PII out, or **crypto-shredding**: encrypt per user and delete the key.',
      callout: { kind: 'key-idea', text: 'Name these problems before the interviewer does.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tech-and-playbook',
      heading: 'Tools and talking points',
      explanation:
        'On AWS: **EventBridge** for business events with content routing; **SNS → SQS** for simple high-volume fan-out; **Kafka/MSK** or Kinesis for retention, replay and stream processing (Kafka Streams, Flink).\n\nTalking points: 1 name the event in past tense and its subscribers; 2 what it carries; 3 how it’s published reliably; 4 how consumers handle duplicates and ordering; 5 how you’d trace one business flow end to end.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'evd-naming',
      prompt: 'Which is the best event name?',
      options: ['OrderShipped', 'OrderUpdated', 'ShipOrderCommand', 'EntityChanged'],
      answer: 'OrderShipped',
      explanation: 'Past tense, business language. Generic “changed” events force consumers to diff the payload.',
      stepId: 'envelope',
    },
    {
      id: 'evd-id',
      prompt: 'Why does every event carry a unique ID?',
      options: ['So consumers can dedup', 'For partitioning', 'For encryption', 'To sort by time'],
      answer: 'So consumers can dedup',
      explanation: 'The aggregate ID handles partitioning; the correlation ID handles tracing.',
      stepId: 'envelope',
    },
    {
      id: 'evd-safe',
      prompt: 'Which schema change is safe for existing consumers?',
      options: ['Adding an optional field', 'Renaming a field', 'Removing a field', 'Changing a field’s type'],
      answer: 'Adding an optional field',
      explanation: 'Adding a new event type is safe too.',
      stepId: 'compatibility',
    },
    {
      id: 'evd-registry',
      prompt: 'What does a schema registry do at publish time?',
      options: [
        'Checks compatibility, so a breaking change fails the build, not production',
        'Encrypts events',
        'Orders events',
        'Deletes old versions',
      ],
      answer: 'Checks compatibility, so a breaking change fails the build, not production',
      explanation: 'Confluent Schema Registry for Kafka; EventBridge has its own.',
      stepId: 'compatibility',
    },
    {
      id: 'evd-out-of-order',
      prompt: 'OrderShipped arrives before OrderPaid. What makes consumers robust to this?',
      options: [
        'Partition by aggregate ID, version each aggregate, and ignore older versions',
        'Sleep before processing',
        'Use Redis Pub/Sub',
        'Process every event twice',
      ],
      answer: 'Partition by aggregate ID, version each aggregate, and ignore older versions',
      explanation: 'The WHERE version < :version check skips stale updates.',
      stepId: 'out-of-order',
    },
    {
      id: 'evd-loops',
      prompt: 'A consumer’s event triggers the original producer again, in a loop. What prevents it?',
      options: [
        'Don’t react to your own events, and carry a causation ID',
        'A longer retention period',
        'More partitions',
        'Exactly-once delivery',
      ],
      answer: 'Don’t react to your own events, and carry a causation ID',
      explanation: 'That stops event storms and loops.',
      stepId: 'more-problems',
    },
    {
      id: 'evd-gdpr',
      prompt: 'A user deletes their account, but their data is in an immutable event log. What works?',
      options: [
        'Keep PII out of events, or crypto-shred: encrypt per user and delete the key',
        'Rewrite the log',
        'Ignore it',
        'Shorten retention to a day',
      ],
      answer: 'Keep PII out of events, or crypto-shred: encrypt per user and delete the key',
      explanation: 'Without the key, the user’s data in the log can’t be read.',
      stepId: 'more-problems',
    },
    {
      id: 'evd-backfill',
      prompt: 'A bug corrupted a read projection. How do you rebuild it?',
      options: ['Replay retained events into a rebuilt projection', 'Restore last week’s backup', 'Ask producers to republish', 'Edit rows by hand'],
      answer: 'Replay retained events into a rebuilt projection',
      explanation: 'Kafka retention or EventBridge archive and replay.',
      stepId: 'more-problems',
    },
  ],
}
