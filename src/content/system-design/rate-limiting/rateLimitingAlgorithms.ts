import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Rate Limiting/System Design Masterclass
 * 7 — Rate limiting.md, sections "Why rate limit" and "The five algorithms"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', sub: 'API key 42', tone: 'violet' }
const bucket = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'bucket', name: 'Token bucket', sub: 'cap 10, +5/s', holds, tone })
const api: FlowNode = { id: 'api', name: 'API', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'token-bucket': {
    title: 'Token bucket',
    nodes: [client, bucket('3 left'), api],
    arrows: [
      { from: 'client', to: 'bucket', label: 'request: take a token' },
      { from: 'bucket', to: 'api', label: 'allowed', tone: 'green' },
    ],
    caption: 'Bursts are allowed up to the capacity; after that, the refill rate sets the pace.',
  },
  'empty-bucket': {
    title: 'Empty bucket',
    nodes: [client, bucket('0 left', 'rose'), api],
    arrows: [
      { from: 'client', to: 'bucket', label: 'request: no token' },
      { from: 'bucket', to: 'client', label: '429 Too Many Requests', tone: 'rose' },
    ],
    caption: 'An empty bucket rejects the request until refill adds tokens back.',
  },
  'fixed-window': {
    title: 'Fixed window boundary',
    nodes: [client, { id: 'counter', name: 'Counter', sub: 'limit 100/min', holds: 'reset', tone: 'orange' }, api],
    arrows: [
      { from: 'client', to: 'counter', label: 'burst at 08:30:59' },
      { from: 'client', to: 'counter', label: 'burst at 08:31:00' },
      { from: 'counter', to: 'api', label: 'lets 200 through in 2 s', tone: 'rose' },
    ],
    caption: 'The counter resets at the boundary, so twice the limit gets through in two seconds.',
  },
  'leaky-bucket': {
    title: 'Leaky bucket',
    nodes: [
      { id: 'clients', name: 'Bursts', tone: 'orange' },
      { id: 'bucket', name: 'Queue', holds: 'fixed', tone: 'blue' },
      { id: 'downstream', name: 'Fragile', sub: 'downstream', holds: 'smooth', tone: 'green' },
    ],
    arrows: [
      { from: 'clients', to: 'bucket', label: 'burst in' },
      { from: 'bucket', to: 'downstream', label: 'constant rate', tone: 'green' },
    ],
    caption: 'Output is perfectly smooth; bursts wait or overflow, which adds latency.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  why: {
    title: 'Why rate limit',
    items: [
      { id: 'abuse', name: 'Abuse', detail: 'Credential stuffing, scraping', tone: 'rose' },
      { id: 'overload', name: 'Accidental overload', detail: 'A script in a loop, a retry storm', tone: 'orange' },
      { id: 'neighbours', name: 'Noisy neighbours', detail: 'Multi-tenant SaaS', tone: 'orange' },
      { id: 'cost', name: 'Cost', detail: 'Per-request APIs: SMS, LLMs', tone: 'violet' },
      { id: 'product', name: 'A product feature', detail: 'Free 100/min, paid 10,000', tone: 'green' },
    ],
    caption: 'It caps how many requests one client can make in a period.',
  },
  'related-controls': {
    title: 'Related controls',
    items: [
      { id: 'quota', name: 'Quota', detail: 'Total over a long period: 1M a month', tone: 'blue' },
      { id: 'concurrency', name: 'Concurrency limit', detail: 'In flight at once: 10 exports', tone: 'blue' },
      { id: 'throttle', name: 'Throttling', detail: 'Slow down instead of reject', tone: 'violet' },
      { id: 'shed', name: 'Load shedding', detail: 'Server overloaded, whoever sends', mark: 'TOTAL', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Rate limits stop one client. Load shedding stops total overload. Use both.',
  },
})

const compare = compareVisual({
  sliding: {
    title: 'Sliding windows',
    sides: [{ name: 'Log', holds: 'ts', tone: 'violet' }, { name: 'Counter', holds: '2 n', tone: 'green' }],
    rows: [
      { id: 'how', label: 'Keeps', values: ['A timestamp per request', 'Current + previous count'] },
      { id: 'accuracy', label: 'Accuracy', values: ['Exact', 'Nearly'], win: 0 },
      { id: 'memory', label: 'Memory at 10k/min', values: ['10,000 entries', 'Two numbers'], win: 1 },
      { id: 'for', label: 'Best for', values: ['Login attempts', 'High-scale limits'] },
    ],
    caption: 'Counter: current + previous × overlap. Cloudflare uses it at scale.',
  },
})

export const rateLimitingAlgorithms: TechnicalTopic = {
  kind: 'technical',
  id: 'rate-limiting-algorithms',
  title: 'Rate Limiting Algorithms',
  summary: 'Why rate limit, the controls it’s confused with, and the five algorithms compared.',
  steps: [
    {
      id: 'why',
      heading: 'Why rate limit',
      explanation:
        'Rate limiting caps how many requests a client can make in a period. It protects against **abuse** (credential stuffing, scraping, ID enumeration), **accidental overload** (a buggy script in a tight loop, a retry storm), **noisy neighbours** in multi-tenant SaaS, and **cost** from per-request APIs (SMS, LLMs). It’s also a product feature: free tier 100 a minute, paid 10,000.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'related-controls',
      heading: 'Related controls',
      explanation:
        '**Quota**: total usage over a long period (1M calls a month). **Concurrency limit**: requests in flight at once (10 report exports per tenant). **Throttling**: slowing down rather than rejecting. **Load shedding**: dropping work when the *server* is overloaded, whoever sends it.\n\nRate limits protect against **clients**; load shedding protects against **total load**. A robust system uses both.',
      callout: { kind: 'key-idea', text: 'Rate limits stop one client. Load shedding stops total overload.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'token-bucket',
      heading: '1. Token bucket',
      explanation:
        'A bucket holds up to **capacity** tokens and refills at **rate** tokens per second. Each request takes a token; if the bucket is empty, reject it. Store just two numbers per client: tokens and last refill time.\n\nThe **default answer**: it allows short bursts, enforces an average rate, and is cheap. AWS API Gateway and Stripe use it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'empty-bucket',
      heading: 'When the bucket is empty',
      explanation:
        'When a client has spent every token, the next request is rejected with **429** until the refill rate adds tokens back.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'lua',
      heading: 'Atomic in Redis',
      explanation:
        'A Lua script runs atomically in Redis, so two app servers can’t both take the last token.',
      illustration: {
        kind: 'code',
        language: 'lua',
        source: `-- KEYS[1]=bucket key, ARGV: capacity, refill_per_sec, now_ms, cost
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now, cost = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = tokens >= cost
if allowed then tokens = tokens - cost end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
return { allowed and 1 or 0, math.floor(tokens) }`,
      },
    },
    {
      id: 'leaky-bucket',
      heading: '2. Leaky bucket',
      explanation:
        'Requests enter a fixed-size queue that drains at a constant rate. Output is perfectly smooth, which protects a **fragile downstream** system. Bursts wait or overflow, which adds latency.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fixed-window',
      heading: '3. Fixed window',
      explanation:
        'Count requests per client per window (`ratelimit:42:2026-12-17T08:30`) and reset at the boundary: one `INCR` with expiry in Redis.\n\nThe flaw is the **boundary burst**: 100 requests at 08:30:59 plus 100 at 08:31:00 lets 200 through in 2 seconds.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sliding',
      heading: '4–5. Sliding windows',
      explanation:
        '**Sliding window log**: keep a timestamp per request (a Redis sorted set), drop the old ones, count the rest. Exact, but memory grows with the limit: 10,000 a minute means 10,000 entries per client. Best for low limits needing precision, like **login attempts**.\n\n**Sliding window counter**: `current + previous × overlap fraction`. Nearly as accurate as the log, nearly as cheap as fixed windows; Cloudflare uses it for high-scale limits.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'rla-shedding',
      prompt: 'What does load shedding protect against that a per-client rate limit doesn’t?',
      options: ['Credential stuffing', 'Total load on the server, whoever sends it', 'Monthly quota overruns', 'One abusive client'],
      answer: 'Total load on the server, whoever sends it',
      explanation: 'Rate limits protect against clients. A robust system uses both.',
      stepId: 'related-controls',
    },
    {
      id: 'rla-concurrency',
      prompt: '“At most 10 report exports in flight per tenant” is which control?',
      options: ['A concurrency limit', 'A rate limit', 'A quota', 'Load shedding'],
      answer: 'A concurrency limit',
      explanation: 'It limits requests in flight, not requests per window.',
      stepId: 'related-controls',
    },
    {
      id: 'rla-default',
      prompt: 'Which algorithm is the default answer for API limits?',
      options: ['Leaky bucket', 'Sliding window log', 'Fixed window', 'Token bucket'],
      answer: 'Token bucket',
      explanation: 'It allows short bursts, enforces an average rate, and stores two numbers per client.',
      stepId: 'token-bucket',
    },
    {
      id: 'rla-lua',
      prompt: 'Why run the token bucket as a Lua script in Redis?',
      options: [
        'Redis can’t store numbers otherwise',
        'It encrypts the bucket',
        'Lua is faster than Redis commands',
        'It runs atomically, so two servers can’t both take the last token',
      ],
      answer: 'It runs atomically, so two servers can’t both take the last token',
      explanation: 'A separate read and write would race.',
      stepId: 'lua',
    },
    {
      id: 'rla-leaky',
      prompt: 'Which algorithm gives perfectly smooth output to protect a fragile downstream?',
      options: ['Fixed window', 'Leaky bucket', 'Sliding window counter', 'Token bucket'],
      answer: 'Leaky bucket',
      explanation: 'Requests drain from a queue at a constant rate. Bursts wait or overflow.',
      stepId: 'leaky-bucket',
    },
    {
      id: 'rla-boundary',
      prompt: 'With a fixed window of 100 per minute, how many requests can get through in 2 seconds?',
      options: ['100', '1', '200', '3'],
      answer: '200',
      explanation: '100 just before the boundary, 100 just after.',
      stepId: 'fixed-window',
    },
    {
      id: 'rla-login',
      prompt: 'Which algorithm suits a low limit that must be exact, like login attempts?',
      options: ['Leaky bucket', 'Fixed window', 'Sliding window log', 'Token bucket with a big capacity'],
      answer: 'Sliding window log',
      explanation: 'Exact, and memory is fine because the limit is low.',
      stepId: 'sliding',
    },
    {
      id: 'rla-counter',
      prompt: 'Which algorithm is nearly as accurate as the log and nearly as cheap as fixed windows?',
      options: ['Sliding window log', 'Leaky bucket', 'Fixed window', 'Sliding window counter'],
      answer: 'Sliding window counter',
      explanation: 'A weighted mix of the current and previous windows. Cloudflare uses it.',
      stepId: 'sliding',
    },
  ],
}
