import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Rate Limiting/System Design Masterclass
 * 7 — Rate limiting.md, sections "Where to enforce, and on what key" and
 * "Distributed rate limiting" (ADR-0001). Nothing here may contradict it; new
 * facts go back into it.
 */

const server = (n: number, holds?: string): FlowNode => ({ id: `s${n}`, name: `Server ${n}`, holds, tone: 'blue' })
const redis = (holds: string): FlowNode => ({ id: 'redis', name: 'Redis', sub: 'counter', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  race: {
    title: 'Naive GET then SET',
    nodes: [server(1, 'sees 99'), redis('100'), server(2, 'sees 99')],
    arrows: [
      { from: 's1', to: 'redis', label: 'GET: 99, allow' },
      { from: 's2', to: 'redis', label: 'GET: 99, allow', tone: 'rose' },
      { from: 's1', to: 'redis', label: 'SET 100' },
    ],
    caption: 'Both servers read 99 and both allow request 100. Always use an atomic operation.',
  },
  'central-store': {
    title: 'Central store',
    nodes: [server(1), redis('count'), server(2)],
    arrows: [
      { from: 's1', to: 'redis', label: 'atomic INCR / Lua' },
      { from: 's2', to: 'redis', label: 'atomic INCR / Lua' },
    ],
    caption: 'Accurate and simple: one round trip per request, and Redis becomes a critical dependency.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  layers: {
    title: 'Enforce in layers',
    layers: [
      { id: 'outbound', name: 'Outbound', note: 'Stay under a partner’s limit', tone: 'paper' },
      { id: 'service', name: 'Service', note: 'Per user, tenant, endpoint cost', tone: 'green' },
      { id: 'gateway', name: 'API gateway', note: 'Per API key or plan', tone: 'blue' },
      { id: 'edge', name: 'Edge', note: 'Per IP: floods and bots', tone: 'orange' },
    ],
    caption: 'Coarse and cheap at the edge; precise and business-aware near the service.',
  },
})

const board = boardVisual({
  keys: {
    title: 'Choosing the key',
    items: [
      { id: 'ip', name: 'IP address', detail: 'Before login; NAT shares it', mark: 'OUTER', tone: 'orange', markTone: 'orange' },
      { id: 'user', name: 'User ID or API key', detail: 'Fairest when authenticated', mark: 'FAIR', tone: 'green', markTone: 'green' },
      { id: 'tenant', name: 'Tenant', detail: 'Protects shared infrastructure', tone: 'blue' },
      { id: 'endpoint', name: 'Endpoint', detail: '/login: 5 per 15 min per account + IP', tone: 'rose' },
      { id: 'composite', name: 'tenant + endpoint', detail: 'Exports can’t starve searches', tone: 'violet' },
    ],
    caption: 'Limiting by IP alone punishes everyone behind one NAT.',
  },
  'cost-priority': {
    title: 'Cost and priority',
    items: [
      { id: 'tokens', name: 'Tokens ∝ cost', detail: 'GitHub GraphQL charges by complexity', tone: 'blue' },
      { id: 'llm', name: 'LLM APIs', detail: 'Tokens per minute as well as requests', tone: 'violet' },
      { id: 'checkout', name: 'Revenue paths', detail: 'Separate, more generous limits', mark: 'PROTECT', tone: 'green', markTone: 'green' },
      { id: 'batch', name: 'Background, batch', detail: 'Squeezed first under pressure', tone: 'paper' },
    ],
    caption: 'Not all requests cost the same, so not all should count the same.',
  },
})

const compare = compareVisual({
  'fail-open-closed': {
    title: 'When the limiter fails',
    sides: [{ name: 'Fail open', holds: 'allow', tone: 'green' }, { name: 'Fail closed', holds: 'deny', tone: 'rose' }],
    rows: [
      { id: 'does', label: 'Redis unreachable', values: ['Allow traffic', 'Reject traffic'] },
      { id: 'cost', label: 'You lose', values: ['Protection', 'Availability'] },
      { id: 'for', label: 'Right for', values: ['General API limits', 'Login, OTP checks'] },
    ],
    caption: 'Give the limiter its own 5–10 ms timeout. Exact global limits are rarely worth the latency.',
  },
})

export const whereAndHowToLimit: TechnicalTopic = {
  kind: 'technical',
  id: 'where-and-how-to-rate-limit',
  title: 'Where and How to Rate Limit',
  summary: 'Layers of enforcement, choosing the key, counting across servers, and failing open or closed.',
  steps: [
    {
      id: 'layers',
      heading: 'Enforce in layers',
      explanation:
        'Coarse and cheap at the edge, precise and business-aware near the service. **Edge** (AWS WAF rate rules, Cloudflare): per IP, against floods and bots. **API gateway** (API Gateway usage plans, Kong, Envoy, NGINX `limit_req`): per API key or plan. **Service** (Resilience4j, Bucket4j, `rate-limiter-flexible`, Redis): per user, tenant or endpoint cost. **Outbound**: a client-side limiter to stay under a partner’s limit.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'keys',
      heading: 'Choosing the key',
      explanation:
        '**IP address** works before login, but NAT and mobile carriers put thousands of users behind one IP, and attackers rotate IPs: a coarse outer layer only. **User ID or API key**: fairest for authenticated APIs. **Tenant**: protects shared infrastructure. **Endpoint**: stricter limits on sensitive calls (`/login`: 5 attempts per 15 min per account *and* per IP). **Composite** `tenant + endpoint`, so one tenant’s exports can’t starve its own searches.',
      callout: { kind: 'watch-out', text: 'Limiting by IP alone punishes everyone behind one NAT.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cost-priority',
      heading: 'Cost and priority',
      explanation:
        'Not all requests cost the same. Charge **tokens proportional to cost**: GitHub’s GraphQL API charges by query complexity, and LLM APIs limit tokens per minute as well as requests.\n\nUnder pressure, protect revenue-critical paths (checkout) with separate, more generous limits than background or batch traffic.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'central-store',
      heading: 'Counting across servers',
      explanation:
        'With 20 servers, a limit of 100 per minute must be counted across all of them. **Central store (Redis)**: an atomic check per request. Accurate and simple, one round trip (under a millisecond in the same AZ), and Redis becomes critical; shard keys across a Redis Cluster for scale.\n\n**Local limits**: each of N servers enforces limit ÷ N. No latency or dependency, but inaccurate when traffic is uneven or N changes. **Hybrid**: count locally and sync in batches, or lease blocks of tokens (Envoy’s global rate limit service).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'race',
      heading: 'Race conditions',
      explanation:
        'A naive `GET`, compare, then `SET` lets two servers both read 99 and both allow request 100. Always use an **atomic** operation: `INCR`, a Lua script, or a conditional write.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fail-open-closed',
      heading: 'When the limiter fails',
      explanation:
        '**Fail open**: allow traffic if Redis is unreachable. Users aren’t hurt by a limiter outage, but you lose protection; the usual choice for general API limits, with a local fallback. **Fail closed**: reject traffic; right for **security-critical** limits like login attempts or OTP checks.\n\nGive the limiter call its own short timeout (5–10 ms). Across regions, limit per region or replicate counters asynchronously; exact global limits are rarely worth the latency.',
      callout: { kind: 'key-idea', text: 'Fail open for API limits, fail closed for security limits.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'rle-edge',
      prompt: 'What does an edge rate limit (WAF, per IP) mainly stop?',
      options: ['Floods, bots and crude DDoS', 'Plan-tier overuse', 'Expensive endpoint abuse by logged-in users', 'Partner API throttling'],
      answer: 'Floods, bots and crude DDoS',
      explanation: 'It’s coarse and cheap. Precise, business-aware limits live nearer the service.',
      stepId: 'layers',
    },
    {
      id: 'rle-partner',
      prompt: 'Your service calls a partner limited to 50 requests per second. Where do you limit?',
      options: ['Outbound: a client-side limiter or a queue', 'At your CDN', 'At the partner', 'Nowhere'],
      answer: 'Outbound: a client-side limiter or a queue',
      explanation: 'Otherwise you get throttled or banned by the third party.',
      stepId: 'layers',
    },
    {
      id: 'rle-ip',
      prompt: 'Why is limiting by IP alone a poor choice for a mobile app’s API?',
      options: [
        'Carriers put thousands of users behind one IP, and attackers rotate IPs',
        'Mobile apps have no IP',
        'IPs are too long to store',
        'It’s too accurate',
      ],
      answer: 'Carriers put thousands of users behind one IP, and attackers rotate IPs',
      explanation: 'Use user ID or API key, with IP as a coarse outer layer.',
      stepId: 'keys',
    },
    {
      id: 'rle-login',
      prompt: 'How should /login be limited?',
      options: [
        'Per account and per IP, e.g. 5 attempts per 15 minutes',
        'Per IP only',
        'Per tenant only',
        'Not at all',
      ],
      answer: 'Per account and per IP, e.g. 5 attempts per 15 minutes',
      explanation: 'Sensitive endpoints get stricter, endpoint-specific limits.',
      stepId: 'keys',
    },
    {
      id: 'rle-cost',
      prompt: 'How does GitHub’s GraphQL API rate limit?',
      options: ['By query complexity: cost-based tokens', 'Per request only', 'Per IP only', 'It doesn’t'],
      answer: 'By query complexity: cost-based tokens',
      explanation: 'Charge each request tokens proportional to its cost.',
      stepId: 'cost-priority',
    },
    {
      id: 'rle-local',
      prompt: 'What’s the weakness of local limits (each of N servers enforcing limit ÷ N)?',
      options: [
        'Inaccurate when traffic is uneven or N changes during autoscaling',
        'High latency per request',
        'Redis becomes critical',
        'Race conditions in Lua',
      ],
      answer: 'Inaccurate when traffic is uneven or N changes during autoscaling',
      explanation: 'In return there’s zero added latency and no dependency.',
      stepId: 'central-store',
    },
    {
      id: 'rle-race',
      prompt: 'Two servers both read 99 and both allow request 100. What prevents this?',
      options: ['An atomic operation: INCR, a Lua script, or a conditional write', 'A longer window', 'More servers', 'A bigger limit'],
      answer: 'An atomic operation: INCR, a Lua script, or a conditional write',
      explanation: 'A separate GET, compare and SET races.',
      stepId: 'race',
    },
    {
      id: 'rle-fail',
      prompt: 'Redis is unreachable. What should the login-attempt limiter do?',
      options: ['Fail closed: reject', 'Fail open: allow everything', 'Wait for Redis', 'Disable logins permanently'],
      answer: 'Fail closed: reject',
      explanation: 'Security-critical limits fail closed; general API limits usually fail open with a local fallback.',
      stepId: 'fail-open-closed',
    },
  ],
}
