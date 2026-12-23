import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 2 — Rate limiter.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const gw = (n: number, holds?: string): FlowNode => ({ id: `gw${n}`, name: `Gateway ${n}`, holds, tone: 'orange' })
const redis = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'redis', name: 'Redis', sub: 'bucket', holds, tone })
const big: FlowNode = { id: 'big', name: 'Big client', sub: '20k rps', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  race: {
    title: 'Race without atomicity',
    nodes: [gw(1, 'allow'), redis('1 left', 'rose'), gw(2, 'allow')],
    arrows: [
      { from: 'gw1', to: 'redis', label: 'read: 1 left' },
      { from: 'gw2', to: 'redis', label: 'read: 1 left' },
      { from: 'gw1', to: 'redis', label: 'write 0', tone: 'rose' },
      { from: 'gw2', to: 'redis', label: 'write 0', tone: 'rose' },
    ],
    caption: 'Both gateways read “1 left” and both allow: two requests spend one token.',
  },
  atomic: {
    title: 'One Lua script',
    nodes: [gw(1, 'allow'), redis('0'), gw(2, '429')],
    arrows: [
      { from: 'gw1', to: 'redis', label: 'Lua: refill, take' },
      { from: 'gw2', to: 'redis', label: 'Lua: refill, take' },
      { from: 'redis', to: 'gw2', label: 'empty', tone: 'rose' },
    ],
    caption: 'Read, refill, decrement and write run as one script, so Redis serialises them.',
  },
  'hot-key': {
    title: 'Local token leasing',
    nodes: [big, gw(1, '50'), redis('tokens')],
    arrows: [
      { from: 'gw1', to: 'redis', label: 'lease 50 tokens' },
      { from: 'big', to: 'gw1', label: 'spend locally', tone: 'green' },
    ],
    caption: 'One round trip buys 50 decisions, trading slight inaccuracy for far fewer calls.',
  },
  architecture: {
    title: 'Limiter at the gateway',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'gw', name: 'Gateway', holds: 'rules', tone: 'orange' },
      { id: 'redis', name: 'Redis', sub: 'Cluster', holds: 'buckets', tone: 'rose' },
      { id: 'api', name: 'API', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'gw', label: 'request + key' },
      { from: 'gw', to: 'redis', label: 'atomic Lua check' },
      { from: 'gw', to: 'api', label: 'allowed', tone: 'green' },
      { from: 'gw', to: 'client', label: '429 + headers', tone: 'rose' },
    ],
    caption: 'Rules cached on each node, refreshed every 30 s. Excess is rejected before it uses backend capacity.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  requirements: {
    title: 'Clarify, then estimate',
    items: [
      { id: 'key', name: 'Per API key', detail: 'Stricter per-endpoint rules, per region', tone: 'blue' },
      { id: 'accuracy', name: 'Within a few percent', tone: 'blue' },
      { id: 'latency', name: '< 5 ms p99', detail: '50k checks/s at peak', tone: 'green' },
      { id: 'safe', name: 'Never takes the API down', mark: 'FAIL OPEN', tone: 'orange', markTone: 'orange' },
      { id: 'size', name: '5M keys × 50 bytes', detail: '≈ 250 MB: one Redis node, clustered', tone: 'violet' },
    ],
    caption: '“Rate limiter” can mean a library, a gateway feature or a service. Clarify first.',
  },
  failures: {
    title: 'Failures',
    items: [
      { id: 'redis', name: 'Redis slow or down', detail: 'After 5–10 ms, local limit ÷ nodes', mark: 'FAIL OPEN', tone: 'orange', markTone: 'orange' },
      { id: 'login', name: 'Login, OTP', mark: 'CLOSED', tone: 'rose', markTone: 'rose' },
      { id: 'node', name: 'Node failure', detail: 'AZ replicas; a few seconds lost is fine', tone: 'blue' },
      { id: 'region', name: 'Multi-region', detail: 'Per-region limits or async sync', tone: 'violet' },
      { id: 'bots', name: 'Botnets', detail: 'Edge WAF: they have no keys', tone: 'rose' },
    ],
    caption: 'A 429 spike for one big customer is usually a bug in their integration: tell support.',
  },
})

export const rateLimiter: TechnicalTopic = {
  kind: 'technical',
  id: 'rate-limiter',
  title: 'Rate Limiter',
  summary: 'Protect a public API with per-key limits across a fleet: the scope, the atomic check, latency and failure.',
  steps: [
    {
      id: 'requirements',
      heading: 'Clarify, then estimate',
      explanation:
        '“Rate limiter” can mean a library, a gateway feature or a service, so clarify: server-side, limit by **API key** with stricter per-endpoint rules, per region, within a few percent, and **it must not take the API down** when it fails.\n\nConfigurable rules per plan and endpoint, 429 with helpful headers, rules change without redeploying; under ~5 ms p99.\n\n50k requests/s peak = 50k checks/s. 5M active keys × ~50 bytes ≈ **250 MB**: fits one Redis node; cluster it for throughput and HA.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'api',
      heading: 'Interfaces and state',
      explanation:
        'An internal `check(key, cost)` on every request returning allowed, remaining and reset; an admin API for rules. Rules live in a DB, cached on each gateway: free 100/min burst 20, pro 1,000/min burst 200, `/search` costs 5, `/login` 5 per 15 min and **fails closed**.\n\nBucket state is a Redis hash `rl:{apikey}:{rule}` → `{ tokens, ts }` with TTL = time to full refill. The braces are a **hash tag**, keeping one client’s keys on one shard.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `HTTP/1.1 429 Too Many Requests
Retry-After: 23
RateLimit-Policy: 1000;w=60
RateLimit: limit=1000, remaining=0, reset=23`,
      },
    },
    {
      id: 'architecture',
      heading: 'Architecture',
      explanation:
        'Edge/WAF for coarse per-IP limits → API gateway nodes running limiter middleware with a local rule cache → Redis Cluster for bucket state. Rules are pushed or polled every 30 s.\n\n1 Authenticate, extract key and plan. 2 Match rules in memory. 3 One atomic Lua script per check, 5–10 ms timeout. 4 Allowed: forward with headers; rejected: 429. 5 Redis unavailable: fail open with a local fallback, and alert.\n\nThe gateway, not each service, so excess is rejected before using backend capacity and limits stay consistent.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'race',
      heading: 'Deep dive: algorithm and races',
      explanation:
        '**Token bucket**: bursts up to the bucket size, average rate enforced, two numbers per key, maps onto “1,000 per minute with bursts of 200”. Sliding window counter if you want no bursts at window edges; fixed windows allow up to **2×** across a boundary.\n\nRace: two gateways read “1 left” at once and both allow.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'atomic',
      heading: 'The atomic fix',
      explanation:
        'Do read, refill, decrement and write in **one atomic Lua script** inside Redis. A same-AZ round trip is well under a millisecond; pipeline several rule checks into one call and keep connection pools warm.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hot-key',
      heading: 'Hot keys and rule changes',
      explanation:
        'One customer at 20k requests/s lands on one shard. Use **local token leasing** (a gateway takes 50 tokens at once), split the key into N sub-buckets of limit/N, or enforce big customers’ limits locally.\n\nRules are versioned, so a bad change can be rolled back.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'failures',
      heading: 'Failures and trade-offs',
      explanation:
        '**Redis slow or down**: fail open after 5–10 ms, local fallback of limit ÷ nodes, page on-call. **Login/OTP**: fail closed. **Node failure**: replicas across AZs; losing a few seconds of counts is fine. **Multi-region**: per-region limits or async sync; exact global limits put cross-region latency on every request. **Botnets**: edge WAF and bot detection, since per-key limits can’t stop attackers without keys.\n\nTrack allowed vs rejected per rule and key, limiter p99 and fail-open events. A 429 spike for one big customer usually means a bug in their integration: alert support.',
      callout: { kind: 'key-idea', text: 'Name the algorithm, show the atomic operation, state fail open, give the 429 format.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-rl-scope',
      prompt: 'What must happen to the API when the rate limiter itself fails?',
      options: ['It keeps serving: the limiter must not take the API down', 'It switches to read-only', 'It stops all traffic', 'It returns 500s'],
      answer: 'It keeps serving: the limiter must not take the API down',
      explanation: 'Except security-critical limits like login, which fail closed.',
      stepId: 'requirements',
    },
    {
      id: 'di-rl-memory',
      prompt: '5 million active keys at ~50 bytes each need roughly how much memory?',
      options: ['About 50 KB', 'About 250 MB', 'About 250 GB', 'About 5 GB'],
      answer: 'About 250 MB',
      explanation: 'It fits one Redis node; clustering is for throughput and HA.',
      stepId: 'requirements',
    },
    {
      id: 'di-rl-hashtag',
      prompt: 'Why wrap the API key in braces in rl:{apikey}:{rule}?',
      options: ['It’s required JSON syntax', 'It encrypts the key', 'A Redis Cluster hash tag keeps one client’s keys on one shard', 'It sets a TTL'],
      answer: 'A Redis Cluster hash tag keeps one client’s keys on one shard',
      explanation: 'So one script can touch all of that client’s buckets.',
      stepId: 'api',
    },
    {
      id: 'di-rl-fixed',
      prompt: 'How much can a fixed-window limiter let through across a window boundary?',
      options: ['Exactly the limit', 'Unlimited', 'Up to 2× the limit', 'Half the limit'],
      answer: 'Up to 2× the limit',
      explanation: 'A full window’s worth at the end of one window and the start of the next.',
      stepId: 'race',
    },
    {
      id: 'di-rl-race',
      prompt: 'Two gateways both allow a request when one token is left. What fixes it?',
      options: ['A longer TTL', 'Read, refill, decrement and write in one atomic Lua script', 'Sticky sessions', 'Two Redis clusters'],
      answer: 'Read, refill, decrement and write in one atomic Lua script',
      explanation: 'Redis serialises scripts, so the two checks can’t interleave.',
      stepId: 'atomic',
    },
    {
      id: 'di-rl-hot',
      prompt: 'One customer sends 20k requests/s to one Redis shard. Which helps?',
      options: ['A bigger TTL', 'A longer window', 'Removing their limit', 'Local token leasing or splitting the key into sub-buckets'],
      answer: 'Local token leasing or splitting the key into sub-buckets',
      explanation: 'Or enforce big customers’ limits locally.',
      stepId: 'hot-key',
    },
    {
      id: 'di-rl-login',
      prompt: 'Redis is down. What should the /login limit do?',
      options: ['Allow unlimited attempts', 'Return 200', 'Fail closed', 'Fail open'],
      answer: 'Fail closed',
      explanation: 'Blocking logins briefly beats allowing unlimited guessing.',
      stepId: 'failures',
    },
    {
      id: 'di-rl-global',
      prompt: 'Why avoid exact global limits across three regions?',
      options: ['They’re too lenient', 'Clients can’t read the headers', 'They add cross-region latency to every request', 'Redis can’t replicate'],
      answer: 'They add cross-region latency to every request',
      explanation: 'Per-region limits or async counter sync are the usual answer.',
      stepId: 'failures',
    },
  ],
}
