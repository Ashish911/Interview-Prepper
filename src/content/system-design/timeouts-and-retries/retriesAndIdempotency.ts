import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Retries & Timeouts/System Design
 * Masterclass 8 — Timeouts and retries.md, sections "Retries" and
 * "Idempotency: what makes retries safe" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const layer = (id: string, name: string, holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id, name, sub: 'retries 3×', holds, tone })

const frames: Record<string, FlowFrame> = {
  amplification: {
    title: 'Retry amplification',
    nodes: [layer('gw', 'Gateway', '3'), layer('svc', 'Service', '9'), layer('db', 'DB client', '27', 'rose'), { id: 'dep', name: 'Database', holds: 'down', tone: 'muted' }],
    arrows: [
      { from: 'gw', to: 'svc', label: 'up to 3 tries' },
      { from: 'svc', to: 'db', label: 'now 9 tries' },
      { from: 'db', to: 'dep', label: 'now 27 tries', tone: 'rose' },
    ],
    caption: 'Every layer retries, so one failing request becomes 27 attempts at the bottom.',
  },
  'idempotency-key': {
    title: 'Idempotency key',
    nodes: [{ id: 'client', name: 'Client', tone: 'violet' }, { id: 'api', name: 'API', tone: 'blue' }, { id: 'store', name: 'Key store', holds: 'done', tone: 'green' }],
    arrows: [
      { from: 'client', to: 'api', label: 'retry, Idempotency-Key 7f9c' },
      { from: 'api', to: 'store', label: 'seen and finished?' },
      { from: 'api', to: 'client', label: 'saved response, no work', tone: 'green' },
    ],
    caption: 'A repeat of a finished key returns the saved response without doing the work again.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  rules: {
    title: 'The rules',
    items: [
      { id: 'transient', name: 'Transient failures only', holds: '1', tone: 'blue' },
      { id: 'idempotent', name: 'Idempotent operations only', holds: '2', tone: 'blue' },
      { id: 'few', name: 'A few times', holds: '3', tone: 'green' },
      { id: 'backoff', name: 'Backoff + jitter', holds: '4', tone: 'green' },
      { id: 'one-layer', name: 'At one layer', holds: '5', tone: 'violet' },
    ],
    caption: 'Break any one and retries turn a blip into an outage.',
  },
  'what-to-retry': {
    title: 'What to retry',
    items: [
      { id: 'conn', name: 'Refused or reset', detail: 'Or a connect timeout', mark: 'RETRY', tone: 'green', markTone: 'green' },
      { id: '5xx', name: '502, 503, 504, UNAVAILABLE', mark: 'RETRY', tone: 'green', markTone: 'green' },
      { id: '429', name: '429', detail: 'After Retry-After', mark: 'RETRY', tone: 'green', markTone: 'green' },
      { id: '4xx', name: '400–404, 409, 422', detail: 'The request is wrong', mark: 'DON’T', tone: 'rose', markTone: 'rose' },
      { id: 'other', name: 'Bug 500s, past deadline', detail: 'Or the breaker is open', mark: 'DON’T', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'AWS SDKs already retry throttling themselves, so don’t add another layer.',
  },
  idempotency: {
    title: 'Idempotent or not',
    items: [
      { id: 'get', name: 'GET, PUT, DELETE', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'status', name: 'Set status = SHIPPED', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'upsert', name: 'Upsert by natural ID', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'post', name: 'POST create, add $10', mark: 'NOT', tone: 'rose', markTone: 'rose' },
      { id: 'email', name: 'Send email, increment', mark: 'NOT', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Without idempotency a timeout forces a choice: maybe charge twice, or maybe never charge.',
  },
})

const timeline = timelineVisual({
  hedging: {
    title: 'Hedged request',
    events: [
      { id: 'first', at: 0.05, label: 'ask replica A', tone: 'blue' },
      { id: 'hedge', at: 0.45, label: 'ask replica B', detail: 'A passed its p95', tone: 'orange' },
      { id: 'win', at: 0.7, label: 'B answers', detail: 'use it', tone: 'green' },
      { id: 'late', at: 0.95, label: 'A answers', detail: 'ignored', tone: 'paper' },
    ],
    ranges: [{ id: 'p95', from: 0.05, to: 0.45, label: 'wait to p95', tone: 'blue' }],
    caption: 'Cuts tail latency for little extra load. Idempotent reads only.',
  },
})

export const retriesAndIdempotency: TechnicalTopic = {
  kind: 'technical',
  id: 'retries-and-idempotency',
  title: 'Retries and Idempotency',
  summary: 'What to retry, backoff with full jitter, retry amplification, hedging, and idempotency keys.',
  steps: [
    {
      id: 'rules',
      heading: 'The rules',
      explanation:
        'Retry only **transient** failures, only **idempotent** operations, only **a few times**, with **exponential backoff and jitter**, and only at **one layer** of the stack. Break any of these and retries turn a blip into an outage.',
      callout: { kind: 'key-idea', text: 'Transient, idempotent, few, backoff + jitter, one layer.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'what-to-retry',
      heading: 'What to retry',
      explanation:
        '**Retry**: connection refused or reset, connect timeout, 502, 503, 504, 429 after `Retry-After`, gRPC `UNAVAILABLE`.\n\n**Don’t**: 400, 401, 403, 404, 409, 422 (the request is wrong); a 500 from a bug that will repeat; non-idempotent calls without an idempotency key; after the overall deadline has passed; while the circuit breaker is open. AWS SDKs already retry throttling themselves.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'jitter',
      heading: 'Backoff with full jitter',
      explanation:
        'Wait longer after each failure, base × 2^attempt, capped. Then add randomness, so thousands of clients that failed together don’t retry together. AWS recommends **full jitter**: sleep a random time between 0 and the capped backoff.\n\nWith base 100 ms and cap 5 s: attempt 1 waits 0–200 ms, attempt 2 waits 0–400 ms, attempt 3 waits 0–800 ms.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `sleep = random(0, min(cap, base × 2^attempt))

base 100 ms, cap 5 s:
  attempt 1 → 0–200 ms
  attempt 2 → 0–400 ms
  attempt 3 → 0–800 ms`,
      },
    },
    {
      id: 'amplification',
      heading: 'Retry amplification',
      explanation:
        'If a gateway, a service and its database client each retry 3 times, one failing request becomes **3 × 3 × 3 = 27** attempts at the bottom.\n\nRetry at **one** layer, usually closest to the failing call. Use a **retry budget**: retries may add at most about 10% to normal traffic. Cap attempts at 2 or 3 for user-facing calls, and stop when the remaining deadline is too short.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hedging',
      heading: 'Hedged requests',
      explanation:
        'For latency-critical reads, send a second copy to another replica if the first hasn’t answered by the **p95** latency, and use whichever answers first. It cuts tail latency for little extra load. **Idempotent reads only.**\n\nRetries in async systems are safer, because nobody is waiting: queues redeliver with growing delays, then dead-letter.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'idempotency',
      heading: 'Idempotency makes retries safe',
      explanation:
        'Without idempotency, a timeout leaves two bad options: retry and risk charging twice, or give up and risk never charging.\n\n**Naturally idempotent**: GET, PUT, DELETE, “set status to SHIPPED”, upserts by natural ID. **Not**: POST to create, “add $10”, “send an email”, “increment a counter”.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'idempotency-key',
      heading: 'The idempotency key',
      explanation:
        '1 The client generates a key (a UUID) per **logical** operation and sends it with every attempt. 2 Not seen: record it **in progress**, do the work, save the response. 3 Seen and finished: return the saved response. 4 Seen and still in progress: **409**, so two concurrent retries can’t both run. 5 Expire keys after about 24 hours.\n\nStore the key with the business change in **one transaction**; hash the body and reject a reused key with a different body (422); pass the key to the payment provider too.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'rty-422',
      prompt: 'A call returns 422 Unprocessable Entity. Retry?',
      options: ['No: the request itself is wrong', 'Yes, with backoff', 'Yes, immediately', 'Only three times'],
      answer: 'No: the request itself is wrong',
      explanation: '4xx errors (except 429) repeat the same way every time.',
      stepId: 'what-to-retry',
    },
    {
      id: 'rty-429',
      prompt: 'A call returns 429 with Retry-After. Retry?',
      options: ['Yes, after the Retry-After delay', 'No, never', 'Yes, immediately', 'Only on a different server'],
      answer: 'Yes, after the Retry-After delay',
      explanation: 'Throttling is transient.',
      stepId: 'what-to-retry',
    },
    {
      id: 'rty-jitter',
      prompt: 'Why add jitter to exponential backoff?',
      options: [
        'So clients that failed together don’t all retry at the same moment',
        'To make retries faster',
        'To reduce the number of retries',
        'To encrypt retries',
      ],
      answer: 'So clients that failed together don’t all retry at the same moment',
      explanation: 'Without it, retries arrive in synchronised spikes.',
      stepId: 'jitter',
    },
    {
      id: 'rty-full-jitter',
      prompt: 'Base 100 ms, cap 5 s, full jitter. How long can attempt 2 wait?',
      options: ['Between 0 and 400 ms', 'Exactly 400 ms', 'Between 200 and 400 ms', 'Up to 5 s'],
      answer: 'Between 0 and 400 ms',
      explanation: 'random(0, min(cap, base × 2^attempt)).',
      stepId: 'jitter',
    },
    {
      id: 'rty-amplify',
      prompt: 'Gateway, service and DB client each retry 3 times during an outage. How many attempts hit the bottom per request?',
      options: ['27', '9', '3', '6'],
      answer: '27',
      explanation: '3 × 3 × 3. Retry at one layer only, with a retry budget.',
      stepId: 'amplification',
    },
    {
      id: 'rty-budget',
      prompt: 'What does a retry budget do?',
      options: [
        'Caps retries at about 10% of normal traffic, so you stop retrying a dependency that’s down',
        'Charges teams for retries',
        'Sets the timeout',
        'Adds jitter',
      ],
      answer: 'Caps retries at about 10% of normal traffic, so you stop retrying a dependency that’s down',
      explanation: 'When more than that are failing, the dependency is down, not flaky.',
      stepId: 'amplification',
    },
    {
      id: 'rty-hedge',
      prompt: 'What is a hedged request?',
      options: [
        'A second copy of a slow read sent to another replica after the p95, using whichever answers first',
        'A retry with a different idempotency key',
        'A request with a longer timeout',
        'A request queued for later',
      ],
      answer: 'A second copy of a slow read sent to another replica after the p95, using whichever answers first',
      explanation: 'Idempotent reads only.',
      stepId: 'hedging',
    },
    {
      id: 'rty-in-progress',
      prompt: 'A retry arrives while the first attempt with the same idempotency key is still running. What should happen?',
      options: ['Return 409 Conflict, or wait', 'Run it again', 'Return 200 immediately', 'Delete the key'],
      answer: 'Return 409 Conflict, or wait',
      explanation: 'Two concurrent retries must never both run.',
      stepId: 'idempotency-key',
    },
    {
      id: 'rty-body-mismatch',
      prompt: 'A reused idempotency key arrives with a different request body. What do you return?',
      options: ['422: the key was reused for a different request', 'The saved response', '201 Created', '500'],
      answer: '422: the key was reused for a different request',
      explanation: 'Hash the body with the key to detect it.',
      stepId: 'idempotency-key',
    },
  ],
}
