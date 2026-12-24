import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 7 — Notifications.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const services: FlowNode = { id: 'services', name: 'Services', tone: 'violet' }
const api: FlowNode = { id: 'api', name: 'API', sub: 'dedup, 202', tone: 'blue' }
const high = (holds: string): FlowNode => ({ id: 'high', name: 'High', sub: 'queue', holds, tone: 'green' })
const low = (holds: string): FlowNode => ({ id: 'low', name: 'Low', sub: 'queue', holds, tone: 'orange' })
const proc: FlowNode = { id: 'proc', name: 'Processor', sub: 'prefs', tone: 'blue' }
const worker: FlowNode = { id: 'worker', name: 'SMS worker', tone: 'blue' }
const primary = (tone: FlowNode['tone'], holds?: string): FlowNode => ({ id: 'primary', name: 'Twilio', holds, tone })
const secondary: FlowNode = { id: 'secondary', name: 'SNS', sub: 'secondary', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  priority: {
    title: 'Priority lanes',
    nodes: [services, api, high('OTP'), low('50M'), proc],
    arrows: [
      { from: 'services', to: 'api', label: 'OTP + campaign' },
      { from: 'api', to: 'high', label: 'transactional' },
      { from: 'api', to: 'low', label: 'marketing' },
      { from: 'high', to: 'proc', label: 'own workers', tone: 'green' },
    ],
    caption: 'A 50M-user campaign fills only the low lane; OTP codes keep flowing in their own.',
  },
  failover: {
    title: 'Provider failover',
    nodes: [worker, primary('rose', 'down'), secondary],
    arrows: [
      { from: 'worker', to: 'primary', label: 'errors: breaker opens', tone: 'rose' },
      { from: 'worker', to: 'secondary', label: 'fail over', tone: 'green' },
    ],
    caption: 'A circuit breaker per provider, with a secondary SMS or email provider behind it.',
  },
  pipeline: {
    title: 'Staged pipeline',
    nodes: [
      { id: 'api', name: 'API', holds: '202', tone: 'blue' },
      { id: 'queues', name: 'Queues', sub: 'by priority', tone: 'orange' },
      { id: 'processor', name: 'Processor', sub: 'prefs', tone: 'violet' },
      { id: 'workers', name: 'Workers', sub: 'per channel', tone: 'green' },
      { id: 'provider', name: 'Provider', tone: 'paper' },
    ],
    arrows: [
      { from: 'api', to: 'queues', label: 'enqueue' },
      { from: 'queues', to: 'processor', label: 'render' },
      { from: 'processor', to: 'workers', label: 'route' },
      { from: 'workers', to: 'provider', label: 'rate-limited', tone: 'green' },
    ],
    caption: 'Each stage scales and fails on its own; provider callbacks close the loop on the log.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Sends per second',
    bars: [
      { id: 'avg', name: 'Average day', value: 12, label: '12k/s', tone: 'green' },
      { id: 'campaign', name: '50M campaign', value: 85, label: '85k/s', tone: 'rose' },
    ],
    caption: 'A campaign must never delay a password-reset code: isolate transactional from marketing.',
  },
})

const board = boardVisual({
  duplicates: {
    title: 'No duplicates',
    items: [
      { id: 'key', name: 'Idempotency key', detail: 'order-8812-shipped, at the API', holds: '1', tone: 'blue' },
      { id: 'dedup', name: 'Dedup per user+channel', detail: 'Short-lived Redis key', holds: '2', tone: 'green' },
      { id: 'sent', name: 'Record provider ID', detail: 'Checked on every retry', holds: '3', tone: 'violet' },
      { id: 'lost', name: 'Lost provider response', detail: 'Unavoidable: prefer idempotent providers', tone: 'orange' },
    ],
    caption: '“4 copies of the same SMS” is the most visible bug a notifier can have.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'age', name: 'Autoscale on queue age', tone: 'blue' },
      { id: '429', name: 'Provider 429s', detail: 'Token bucket per provider account', tone: 'orange' },
      { id: 'stale', name: 'Stale messages', detail: 'TTL: late “driver arriving” is worse', tone: 'rose' },
      { id: 'prefs', name: 'Preferences down', detail: 'Marketing closed; transactional cached', tone: 'violet' },
    ],
    caption: 'Aim for effectively-once, and accept a tiny duplicate rate over dropping an OTP.',
  },
})

const timeline = timelineVisual({
  campaigns: {
    title: '9 am, everywhere',
    ends: ['first zone', 'last zone'],
    events: [
      { id: 'syd', at: 0.05, label: 'Sydney', tone: 'green' },
      { id: 'tokyo', at: 0.15, label: 'Tokyo', tone: 'green' },
      { id: 'india', at: 0.35, label: 'India', tone: 'blue' },
      { id: 'europe', at: 0.6, label: 'Europe', tone: 'violet' },
      { id: 'us', at: 0.9, label: 'US East', tone: 'orange' },
    ],
    caption: 'One batch per time zone, throttled to providers and your own APIs. Check opt-outs at send time.',
  },
})

export const notifications: TechnicalTopic = {
  kind: 'technical',
  id: 'notifications',
  title: 'Notifications',
  summary: 'A queue-driven fan-out platform: priority isolation, no duplicates, preferences at send time, provider failover.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Many internal services reach users by push, SMS, email, in-app and web push, by **user ID and template**, not channel details. Preferences (opt-outs per channel and category, quiet hours, frequency caps), scheduling and campaigns, delivery tracking. Transactional (OTP, order updates) in seconds; marketing in minutes; no duplicates; **never send to someone who opted out**.\n\n1B a day ≈ 12k/s; a 50M-user campaign in 10 minutes ≈ **85k/s**. 10% transactional, 90% marketing: they must be isolated. A 90-day log at ~500 bytes ≈ 45 TB.',
      callout: { kind: 'key-idea', text: 'A campaign must never delay a password-reset code.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API and data',
      explanation:
        'Callers say **what** and **to whom**; the platform decides **how**: channels, devices, timing, language. So providers and preferences change without touching every service.\n\nTemplates per channel and locale, versioned. Preferences and device tokens in a KV store (delete tokens the provider rejects). A notification log with TTL. Dedup keys in Redis. An in-app inbox by user, time-sorted.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `POST /api/v1/notifications
Idempotency-Key: order-8812-shipped
{ "userId": "u_42", "template": "order_shipped", "category": "transactional",
  "data": { "orderId": 8812 }, "channels": ["push", "email"] }
→ 202 Accepted { "notificationId": "n_01JF..." }`,
      },
    },
    {
      id: 'pipeline',
      heading: 'Staged pipeline',
      explanation:
        '1 The API validates, checks the idempotency key, logs, enqueues by priority, returns **202**. 2 The processor loads preferences and contacts, drops or delays per the rules, picks channels and renders the template in the user’s locale. 3 Per-channel workers call providers, with rate limits matching each provider’s quota and retries with backoff. 4 Provider callbacks update the log; invalid tokens and hard-bouncing emails are removed.\n\nEach stage scales and fails independently.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'priority',
      heading: 'Deep dive: priority isolation',
      explanation:
        'Separate queues **and worker pools** for transactional and marketing traffic. Reserve provider quota for high priority too.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'duplicates',
      heading: 'Deep dive: no duplicates',
      explanation:
        '“You got 4 copies of the same SMS” is the most visible bug. Layers: the caller’s business **idempotency key** at the API (`order-8812-shipped`); dedup per (user, notification, channel) with a short-lived Redis key; workers record “sent” with the **provider’s message ID** and check it on retry.\n\nSome duplicates are unavoidable when a provider accepts a message but the response is lost; prefer providers that accept idempotency keys.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'campaigns',
      heading: 'Campaigns and preferences',
      explanation:
        '**9 am local time**: stream the segment in batches, bucket by time zone, schedule each bucket, and throttle to provider limits **and your own backend**: app opens after a push spike your APIs too.\n\nCheck opt-outs **at send time**, not request time (they may have unsubscribed in between). Unsubscribe links in marketing email. Quiet hours **delay, not drop**. Frequency caps use per-user counters with TTL.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'failover',
      heading: 'Provider failures',
      explanation:
        'Circuit breaker per provider and failover to a secondary. Retry transient errors with backoff; send permanent failures (invalid number) to a DLQ and update the contact record.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'Queues make bursts into backlog; workers autoscale on **queue age**. Provider 429s → token bucket per provider account. **Stale messages**: a TTL per message, since “your driver is arriving” 10 minutes late is worse than none. Worker crash → at-least-once + “already sent” check. Preference service down → **fail closed** for marketing, fail open with cached prefs for transactional.\n\nExactly-once to a phone is impossible across providers: aim for effectively-once, and accept a tiny duplicate rate rather than risk dropping an OTP.\n\n**Common mistakes**: one shared queue; preferences checked only at request time; no TTL on time-sensitive messages; ignoring provider limits.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-notif-otp',
      prompt: 'How do you make sure an OTP isn’t delayed by a marketing campaign?',
      options: [
        'One faster shared queue',
        'Pause campaigns forever',
        'Send OTPs by email',
        'Separate queues and worker pools per priority, with reserved provider quota',
      ],
      answer: 'Separate queues and worker pools per priority, with reserved provider quota',
      explanation: 'The campaign only fills the low-priority lane.',
      stepId: 'priority',
    },
    {
      id: 'di-notif-what-how',
      prompt: 'Why do callers send a user ID and template rather than channel details?',
      options: [
        'Templates are cheaper',
        'The platform decides how, so providers and preferences change without touching every service',
        'It avoids authentication',
        'Channels are secret',
      ],
      answer: 'The platform decides how, so providers and preferences change without touching every service',
      explanation: 'Callers say what and to whom.',
      stepId: 'api',
    },
    {
      id: 'di-notif-202',
      prompt: 'What does the API return when it accepts a notification?',
      options: ['202 Accepted, before processing', '200 after delivery', '201 after the provider confirms', '204 No Content'],
      answer: '202 Accepted, before processing',
      explanation: 'Processing happens through the queued stages.',
      stepId: 'pipeline',
    },
    {
      id: 'di-notif-dup',
      prompt: 'Which layer stops a retried worker from sending again?',
      options: [
        'Disabling retries',
        'Recording “sent” with the provider’s message ID and checking it first',
        'Longer queue retention',
        'A bigger worker pool',
      ],
      answer: 'Recording “sent” with the provider’s message ID and checking it first',
      explanation: 'Alongside idempotency keys at the API and per-channel dedup in Redis.',
      stepId: 'duplicates',
    },
    {
      id: 'di-notif-unsub',
      prompt: 'A user unsubscribed 30 seconds ago. When do you check?',
      options: ['Never; unsubscribes take a week', 'Once a day', 'At send time', 'At request time only'],
      answer: 'At send time',
      explanation: 'They may have unsubscribed after the request was made.',
      stepId: 'campaigns',
    },
    {
      id: 'di-notif-quiet',
      prompt: 'A marketing push falls in a user’s quiet hours. What happens?',
      options: ['It’s sent anyway', 'It goes by SMS instead', 'It’s dropped', 'It’s delayed until quiet hours end'],
      answer: 'It’s delayed until quiet hours end',
      explanation: 'Quiet hours delay, not drop.',
      stepId: 'campaigns',
    },
    {
      id: 'di-notif-sms-outage',
      prompt: 'Your SMS provider has a two-hour outage. What happens?',
      options: [
        'The circuit breaker opens and traffic fails over to a secondary provider',
        'All SMS are lost',
        'Workers retry every millisecond',
        'Users are emailed their OTPs',
      ],
      answer: 'The circuit breaker opens and traffic fails over to a secondary provider',
      explanation: 'Permanent failures go to a DLQ.',
      stepId: 'failover',
    },
    {
      id: 'di-notif-ttl',
      prompt: 'Why give “your driver is arriving” a TTL?',
      options: ['To save storage', 'To dedup it', 'Ten minutes late is worse than not sending it', 'Providers require it'],
      answer: 'Ten minutes late is worse than not sending it',
      explanation: 'Stale time-sensitive messages are dropped.',
      stepId: 'trade-offs',
    },
  ],
}
