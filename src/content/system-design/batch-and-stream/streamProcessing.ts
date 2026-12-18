import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Batch & Stream Processing/System Design
 * Masterclass 12 — Batch and stream processing.md, section "Stream
 * processing" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const phone: FlowNode = { id: 'phone', name: 'Phone', sub: 'offline', tone: 'violet' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', tone: 'orange' }
const flink = (holds: string): FlowNode => ({ id: 'flink', name: 'Flink', sub: 'state: RocksDB', holds, tone: 'blue' })
const s3: FlowNode = { id: 's3', name: 'S3', sub: 'checkpoints', tone: 'green' }
const side: FlowNode = { id: 'side', name: 'Side output', sub: 'late events', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  watermarks: {
    title: 'Watermark passes the window',
    nodes: [phone, kafka, flink('12:00'), side],
    arrows: [
      { from: 'kafka', to: 'flink', label: 'watermark 12:01' },
      { from: 'flink', to: 'flink', label: 'finalise 11:59 window', tone: 'green' },
      { from: 'phone', to: 'kafka', label: 'event from 11:59', later: true },
      { from: 'flink', to: 'side', label: 'too late', tone: 'rose' },
    ],
    caption: 'Once the watermark passes a window it’s final. A later event is late: drop, side output, or grace.',
  },
  state: {
    title: 'Checkpoint and replay',
    nodes: [kafka, flink('counts'), s3],
    arrows: [
      { from: 'flink', to: 's3', label: 'state + input offsets' },
      { from: 's3', to: 'flink', label: 'restore after crash', tone: 'green' },
      { from: 'kafka', to: 'flink', label: 'replay from offsets', tone: 'green' },
    ],
    caption: 'State and offsets are checkpointed together, so a crash restores both and replays.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  time: {
    title: 'Event vs processing time',
    events: [
      { id: 'happened', at: 0.08, label: 'event time', detail: 'tap in the tunnel', tone: 'blue' },
      { id: 'arrived', at: 0.82, label: 'processing time', detail: 'phone back online', tone: 'orange' },
    ],
    ranges: [{ id: 'offline', from: 0.08, to: 0.82, label: 'minutes late', tone: 'rose' }],
    caption: 'For correct business numbers, aggregate by when it happened, not when you saw it.',
  },
})

const board = boardVisual({
  windows: {
    title: 'Windows',
    items: [
      { id: 'tumbling', name: 'Tumbling', detail: 'Fixed, no overlap: orders per minute', tone: 'blue' },
      { id: 'sliding', name: 'Sliding / hopping', detail: '5-min average, updated every minute', tone: 'green' },
      { id: 'session', name: 'Session', detail: 'Closed by a gap of inactivity', tone: 'violet' },
      { id: 'global', name: 'Global + trigger', detail: 'Custom: emit every 100 events', tone: 'orange' },
    ],
    caption: 'A window turns an endless stream into answerable questions.',
  },
  'joins-backpressure': {
    title: 'Joins and backpressure',
    items: [
      { id: 'table', name: 'Stream–table join', detail: 'Enrich orders with customer data', tone: 'blue' },
      { id: 'stream', name: 'Stream–stream join', detail: 'Clicks to impressions within 10 min', tone: 'violet' },
      { id: 'pressure', name: 'Backpressure', detail: 'Read slower, don’t run out of memory', tone: 'orange' },
    ],
    caption: 'Kafka’s retention is the buffer while a slow pipeline catches up.',
  },
})

export const streamProcessing: TechnicalTopic = {
  kind: 'technical',
  id: 'stream-processing',
  title: 'Stream Processing',
  summary: 'Event time, windows, watermarks and state: why streaming is hard, and how engines cope.',
  steps: [
    {
      id: 'time',
      heading: 'Event time vs processing time',
      explanation:
        'Streaming is hard because of **time** and **state**: events arrive late and out of order, and answers like “orders per minute” need memory across events.\n\n**Event time** is when something happened (on the phone). **Processing time** is when your system sees it. A phone offline in a tunnel may deliver events minutes late. For correct business numbers, aggregate by **event time**.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'windows',
      heading: 'Windows',
      explanation:
        '**Tumbling**: fixed, non-overlapping, like orders per minute. **Sliding / hopping**: fixed size, overlapping, like a 5-minute average updated every minute. **Session**: a gap of inactivity closes it, like one user’s browsing session. **Global + trigger**: custom, like emit every 100 events.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'watermarks',
      heading: 'Watermarks and late events',
      explanation:
        'A **watermark** says “I believe all events before time T have arrived”. When it passes the end of a window, the window can be finalised.\n\nEvents arriving after that are **late**: drop them, send them to a **side output**, or allow a grace period and update the result.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'state',
      heading: 'State that survives crashes',
      explanation:
        'Counts, joins and deduplication need state. Engines like **Flink** keep it locally (RocksDB) and checkpoint it periodically to durable storage (S3), **together with the input offsets**. After a crash they restore the checkpoint and replay from those offsets.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'joins-backpressure',
      heading: 'Joins and backpressure',
      explanation:
        '**Stream–table join**: enrich each order with customer data from a changelog-backed table. **Stream–stream join**: match ad clicks with impressions within a 10-minute window.\n\n**Backpressure**: when a downstream operator is slow, the engine slows reading from the source instead of running out of memory. Kafka’s retention gives a buffer while you catch up.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'stream-event-time',
      prompt: 'Why aggregate billing by event time rather than processing time?',
      options: [
        'Late events are counted in the period they actually happened',
        'Processing time is not available',
        'Event time is faster to compute',
        'It avoids the need for state',
      ],
      answer: 'Late events are counted in the period they actually happened',
      explanation: 'A phone offline in a tunnel may deliver events minutes late.',
      stepId: 'time',
    },
    {
      id: 'stream-session',
      prompt: 'Which window fits “one user’s browsing session”?',
      options: ['Session window', 'Tumbling window', 'Sliding window', 'Global window'],
      answer: 'Session window',
      explanation: 'A gap of inactivity closes it.',
      stepId: 'windows',
    },
    {
      id: 'stream-tumbling',
      prompt: 'Which window fits “orders per minute”?',
      options: ['Tumbling', 'Session', 'Sliding with 5-minute size', 'Global with a count trigger'],
      answer: 'Tumbling',
      explanation: 'Fixed, non-overlapping windows.',
      stepId: 'windows',
    },
    {
      id: 'stream-watermark',
      prompt: 'What does a watermark mean?',
      options: [
        'All events before time T are believed to have arrived',
        'The stream has ended',
        'The consumer has committed its offset',
        'The window is half full',
      ],
      answer: 'All events before time T are believed to have arrived',
      explanation: 'When it passes a window’s end, the window can be finalised.',
      stepId: 'watermarks',
    },
    {
      id: 'stream-late',
      prompt: 'Which is a valid way to handle an event that arrives after its window closed?',
      options: ['Send it to a side output', 'Crash the job', 'Rewrite the watermark backwards', 'Assign it to the current window silently'],
      answer: 'Send it to a side output',
      explanation: 'Or drop it, or allow a grace period and update the result.',
      stepId: 'watermarks',
    },
    {
      id: 'stream-checkpoint',
      prompt: 'Why are input offsets checkpointed together with state?',
      options: [
        'So after a crash, state and input position restore consistently and replay',
        'To save disk space',
        'Because Kafka requires it',
        'So late events can be dropped',
      ],
      answer: 'So after a crash, state and input position restore consistently and replay',
      explanation: 'Restoring one without the other would double-count or lose events.',
      stepId: 'state',
    },
    {
      id: 'stream-backpressure',
      prompt: 'What does backpressure do when a downstream operator is slow?',
      options: [
        'Slows reading from the source instead of running out of memory',
        'Drops events',
        'Spins up a new cluster',
        'Skips the slow operator',
      ],
      answer: 'Slows reading from the source instead of running out of memory',
      explanation: 'Kafka retention buffers the backlog while you catch up.',
      stepId: 'joins-backpressure',
    },
  ],
}
