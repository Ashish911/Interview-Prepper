import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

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
}

const flow = cacheFlowVisual(frames)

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
    },
    {
      id: 'campaigns',
      heading: 'Campaigns and preferences',
      explanation:
        '**9 am local time**: stream the segment in batches, bucket by time zone, schedule each bucket, and throttle to provider limits **and your own backend**: app opens after a push spike your APIs too.\n\nCheck opt-outs **at send time**, not request time (they may have unsubscribed in between). Unsubscribe links in marketing email. Quiet hours **delay, not drop**. Frequency caps use per-user counters with TTL.',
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
    },
  ],
  questions: [
    {
      id: 'di-notif-otp',
      prompt: 'How do you make sure an OTP isn’t delayed by a marketing campaign?',
      options: [
        'Separate queues and worker pools per priority, with reserved provider quota',
        'Send OTPs by email',
        'Pause campaigns forever',
        'One faster shared queue',
      ],
      answer: 'Separate queues and worker pools per priority, with reserved provider quota',
      explanation: 'The campaign only fills the low-priority lane.',
      stepId: 'priority',
    },
    {
      id: 'di-notif-what-how',
      prompt: 'Why do callers send a user ID and template rather than channel details?',
      options: [
        'The platform decides how, so providers and preferences change without touching every service',
        'Templates are cheaper',
        'Channels are secret',
        'It avoids authentication',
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
        'Recording “sent” with the provider’s message ID and checking it first',
        'Longer queue retention',
        'A bigger worker pool',
        'Disabling retries',
      ],
      answer: 'Recording “sent” with the provider’s message ID and checking it first',
      explanation: 'Alongside idempotency keys at the API and per-channel dedup in Redis.',
      stepId: 'duplicates',
    },
    {
      id: 'di-notif-unsub',
      prompt: 'A user unsubscribed 30 seconds ago. When do you check?',
      options: ['At send time', 'At request time only', 'Once a day', 'Never; unsubscribes take a week'],
      answer: 'At send time',
      explanation: 'They may have unsubscribed after the request was made.',
      stepId: 'campaigns',
    },
    {
      id: 'di-notif-quiet',
      prompt: 'A marketing push falls in a user’s quiet hours. What happens?',
      options: ['It’s delayed until quiet hours end', 'It’s dropped', 'It’s sent anyway', 'It goes by SMS instead'],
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
      options: ['Ten minutes late is worse than not sending it', 'To save storage', 'Providers require it', 'To dedup it'],
      answer: 'Ten minutes late is worse than not sending it',
      explanation: 'Stale time-sensitive messages are dropped.',
      stepId: 'trade-offs',
    },
  ],
}
