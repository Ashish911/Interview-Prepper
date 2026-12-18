import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 23 — Package tracking.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const scanner: FlowNode = { id: 'scanner', name: 'Scanners', sub: 'offline', tone: 'violet' }
const ingest: FlowNode = { id: 'ingest', name: 'Ingest', sub: 'dedupe', tone: 'orange' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'per parcel', tone: 'paper' }
const events: FlowNode = { id: 'events', name: 'Events', sub: 'raw', tone: 'green' }
const view = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'view', name: 'Status', sub: 'projection', holds, tone })
const late: FlowNode = { id: 'late', name: 'Late scan', sub: '“departed”', tone: 'orange' }

const frames: Record<string, FlowFrame> = {
  ingest: {
    title: 'Events in, status out',
    nodes: [scanner, ingest, kafka, events, view('TRANSIT')],
    arrows: [
      { from: 'scanner', to: 'ingest', label: 'batched scans' },
      { from: 'ingest', to: 'kafka', label: 'per-parcel order' },
      { from: 'kafka', to: 'events', label: 'store raw' },
      { from: 'kafka', to: 'view', label: 'project status' },
    ],
    caption: 'Scans are immutable events; the current status is a projection that can always be rebuilt.',
  },
  'out-of-order': {
    title: 'A late scan arrives',
    nodes: [late, events, view('DELIVRD', 'green')],
    arrows: [
      { from: 'late', to: 'events', label: 'store, sort by occurredAt' },
      { from: 'events', to: 'view', label: 'only move forward' },
      { from: 'view', to: 'view', label: 'stays DELIVERED', tone: 'green' },
    ],
    caption: 'A late “in transit” never overwrites a terminal state; it’s recorded for investigation.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Scans vs lookups',
    bars: [
      { id: 'scans', name: 'Scans', value: 1200, label: '1,200/s', tone: 'blue' },
      { id: 'lookups', name: 'Lookups', value: 6000, label: '~5× scans', tone: 'orange' },
    ],
    caption: 'Rough: about five lookups per parcel, more in December. Log events durably; read a cached status.',
  },
})

const timeline = timelineVisual({
  model: {
    title: 'Parcel status',
    events: [
      { id: 'label', at: 0.02, label: 'LABEL', tone: 'paper' },
      { id: 'pickup', at: 0.2, label: 'PICKED_UP', tone: 'blue' },
      { id: 'transit', at: 0.4, label: 'IN_TRANSIT', tone: 'blue' },
      { id: 'depot', at: 0.6, label: 'AT_DEPOT', tone: 'violet' },
      { id: 'out', at: 0.8, label: 'OUT_FOR_DEL', tone: 'orange' },
      { id: 'delivered', at: 0.98, label: 'DELIVERED', tone: 'green' },
    ],
    caption: 'The status is a projection of scan events, partitioned by tracking number. Exceptions branch off.',
  },
})

const board = boardVisual({
  'dedup-eta': {
    title: 'Dedup, ETA, partners',
    items: [
      { id: 'dedup', name: 'Dedup', detail: 'eventId, or a hash of the scan fields', tone: 'blue' },
      { id: 'eta', name: 'ETA', detail: 'Rules first, then ML; show a window', tone: 'violet' },
      { id: 'partners', name: 'Partners', detail: 'Adapters + status-code mapping', tone: 'orange' },
      { id: 'live', name: 'Delivery day', detail: 'Driver location over SSE, near stops', tone: 'green' },
    ],
    caption: 'A window beats false precision, updated as scans arrive.',
  },
  'trade-offs': {
    title: 'Scaling and failures',
    items: [
      { id: 'december', name: 'December peak', detail: 'CDN + short TTL; view replicas', tone: 'blue' },
      { id: 'bursts', name: 'End-of-shift bursts', detail: 'Kafka absorbs; autoscale on lag', tone: 'orange' },
      { id: 'bug', name: 'Projection bug', detail: 'Fix the rule, replay events', tone: 'violet' },
      { id: 'lost', name: 'Lost scans', detail: 'Device buffer; ack after Kafka', tone: 'rose' },
      { id: 'partner', name: 'Partner outage', detail: '“Last update from partner at …”', tone: 'paper' },
    ],
    caption: 'Mistakes: one status row with no history, arrival-time ordering, sync notifications, no dedup.',
  },
})

export const packageTracking: TechnicalTopic = {
  kind: 'technical',
  id: 'package-tracking',
  title: 'Package Tracking',
  summary: 'Event sourcing with messy real-world data: late, out-of-order and duplicate scans, ETAs and peak-season reads.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Every scan at depots, on trucks and at the doorstep becomes an event; customers see the timeline, status and estimated delivery; notifications on key events; merchants query and get webhooks. Tracking always available, events reflected within a minute, **no lost scans**, correct status despite out-of-order events.\n\n10M parcels a day (2× at peak) × ~10 scans ≈ 1,200 events/s (5k peak). ~5 lookups per parcel from anxious customers, far more in December.',
      callout: { kind: 'key-idea', text: 'A durable event log, a derived current-status view, reads from a cache.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'model',
      heading: 'Events and projections',
      explanation:
        'Scan events (`eventId`, tracking number, type, location, `occurredAt`, device) go to Kafka and a wide-column store **partitioned by tracking number**, storing both `occurred_at` and `received_at`. The **status view** (current status, last location, ETA, version) is a projection; manifests are relational; old events archive to S3.\n\n`LABEL_CREATED → PICKED_UP → IN_TRANSIT → AT_DELIVERY_DEPOT → OUT_FOR_DELIVERY → DELIVERED`, plus `EXCEPTION`, `HELD_AT_POST_OFFICE`, `RETURNED`.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'ingest',
      heading: 'Architecture',
      explanation:
        'Scanners, depot sorters and partner adapters (normalising formats) feed an ingestion API that writes to **Kafka partitioned by tracking number**, so each parcel’s events stay in order. Consumers store raw events, update the projection, compute ETAs, and trigger notifications and merchant webhooks.\n\n**Scanners work offline**: they buffer scans with their real `occurredAt` and upload in batches later, the main source of late, out-of-order events. Reads are a status lookup plus one parcel’s events, cached for 30–60 s.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'out-of-order',
      heading: 'Deep dive: late and out-of-order',
      explanation:
        'A “departed depot” scan uploads two hours late, after “arrived at delivery depot”. Store every event and **sort the timeline by `occurredAt`**, not arrival. Recompute status from the ordered list, or apply an event **only if it moves the state machine forward**. Terminal states take precedence, but contradictory later scans are still recorded.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dedup-eta',
      heading: 'Duplicates, ETAs, partners, live tracking',
      explanation:
        '**Dedup** on `eventId`, or a hash of tracking number + type + location + timestamp when partners send no IDs, with a unique constraint or dedup cache.\n\n**ETA**: start with rules (service level, depot cut-offs, transit tables), improve with ML (history, depot backlog, weather, season). Show a **window**, not false precision, updated as scans arrive.\n\n**Partners**: adapters and a status-code mapping table. **Delivery day**: drivers stream location as in ride sharing, the page updates via SSE, and the driver appears only a few stops away.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and failures',
      explanation:
        'December peak → CDN and short-TTL cache, replicas of the status view. End-of-shift upload bursts → Kafka absorbs, consumers autoscale on lag. **Projection bug** → fix the rule and **replay events** to rebuild the view. Lost scans → device-side durable buffer, ack only after the Kafka write, daily manifest-vs-scan reconciliation. Partner outage → “last update from partner at …”. Debounce notifications. Archive to S3 Parquet and query with Athena.\n\n**Common mistakes**: one status row updated in place with no history; ordering by arrival time; synchronous notifications on ingest; no dedup.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-pkg-partition',
      prompt: 'Why partition Kafka by tracking number?',
      options: ['Each parcel’s events stay in order', 'It’s the shortest key', 'To spread a parcel across partitions', 'Kafka requires it'],
      answer: 'Each parcel’s events stay in order',
      explanation: 'Per-key ordering comes from one partition per key.',
      stepId: 'ingest',
    },
    {
      id: 'di-pkg-late-source',
      prompt: 'What is the main source of late and out-of-order scans?',
      options: [
        'Offline scanners uploading buffered scans in batches later',
        'Kafka reordering messages',
        'Customers refreshing',
        'The CDN',
      ],
      answer: 'Offline scanners uploading buffered scans in batches later',
      explanation: 'Trucks and rural areas often lose signal.',
      stepId: 'ingest',
    },
    {
      id: 'di-pkg-sort',
      prompt: 'How should the timeline be ordered?',
      options: ['By occurredAt', 'By arrival at the server', 'Alphabetically by location', 'By event ID'],
      answer: 'By occurredAt',
      explanation: 'Both occurred_at and received_at are stored.',
      stepId: 'out-of-order',
    },
    {
      id: 'di-pkg-after-delivered',
      prompt: 'A “departed” scan arrives after “delivered”. What does the customer see?',
      options: [
        'Still delivered; the late scan is recorded but doesn’t move the state back',
        'In transit again',
        'An error',
        'Both statuses',
      ],
      answer: 'Still delivered; the late scan is recorded but doesn’t move the state back',
      explanation: 'Terminal states take precedence.',
      stepId: 'out-of-order',
    },
    {
      id: 'di-pkg-dedup',
      prompt: 'A partner sends no event IDs. How do you dedupe their scans?',
      options: [
        'A hash of tracking number + type + location + timestamp',
        'You can’t',
        'Accept every duplicate',
        'By arrival time only',
      ],
      answer: 'A hash of tracking number + type + location + timestamp',
      explanation: 'Enforced by a unique constraint or a dedup cache.',
      stepId: 'dedup-eta',
    },
    {
      id: 'di-pkg-eta',
      prompt: 'How should delivery estimates be presented?',
      options: ['As a window, updated as scans arrive', 'As an exact minute', 'Not at all', 'Only after delivery'],
      answer: 'As a window, updated as scans arrive',
      explanation: 'Honest uncertainty beats false precision.',
      stepId: 'dedup-eta',
    },
    {
      id: 'di-pkg-bug',
      prompt: 'A bug showed 2 million parcels wrongly as “delivered”. How do you fix it?',
      options: ['Fix the projection rule and replay the events to rebuild the view', 'Edit 2M rows by hand', 'Delete the events', 'Wait for new scans'],
      answer: 'Fix the projection rule and replay the events to rebuild the view',
      explanation: 'That’s the payoff of keeping immutable events.',
      stepId: 'trade-offs',
    },
  ],
}
