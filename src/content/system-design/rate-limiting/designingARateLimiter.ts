import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Rate Limiting/System Design Masterclass
 * 7 — Rate limiting.md, sections "The client experience", "Design
 * walkthrough: design a rate limiter" and "Interview playbook and cheat sheet"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', tone: 'violet' }
const gateway: FlowNode = { id: 'gateway', name: 'Gateway', sub: 'rules cached', tone: 'orange' }
const redis = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'redis', name: 'Redis Cluster', sub: 'token buckets', holds, tone })
const service: FlowNode = { id: 'service', name: 'Service', tone: 'blue' }

const frames: Record<string, FlowFrame> = {
  'request-flow': {
    title: 'Allowed',
    nodes: [client, gateway, redis('tokens'), service],
    arrows: [
      { from: 'client', to: 'gateway', label: 'request + API key' },
      { from: 'gateway', to: 'redis', label: 'Lua check (5 ms timeout)' },
      { from: 'gateway', to: 'service', label: 'forward', tone: 'green' },
      { from: 'gateway', to: 'client', label: 'response + RateLimit headers' },
    ],
    caption: 'Every request spends a token, and every response says where the client stands.',
  },
  rejected: {
    title: 'Rejected',
    nodes: [client, gateway, redis('empty', 'rose'), service],
    arrows: [
      { from: 'gateway', to: 'redis', label: 'Lua check: empty' },
      { from: 'gateway', to: 'client', label: '429 + Retry-After', tone: 'rose' },
    ],
    caption: 'An empty bucket means 429, before the service does any work.',
  },
  'fail-open': {
    title: 'Fail open',
    nodes: [client, gateway, redis('timeout', 'muted'), service],
    arrows: [
      { from: 'gateway', to: 'redis', label: 'no answer in 5 ms', tone: 'rose' },
      { from: 'gateway', to: 'gateway', label: 'local fallback limit' },
      { from: 'gateway', to: 'service', label: 'forward', tone: 'green' },
    ],
    caption: 'When Redis is slow or down, a conservative local limit applies and traffic flows.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  clients: {
    title: 'Well-behaved clients',
    items: [
      { id: 'retry-after', name: 'Honour Retry-After', detail: 'Exactly', tone: 'green' },
      { id: 'backoff', name: 'Backoff + jitter', detail: 'When there’s no header', tone: 'green' },
      { id: 'remaining', name: 'Self-throttle', detail: 'From the remaining-quota header', tone: 'blue' },
      { id: 'spread', name: 'Spread batch jobs', detail: 'Not all at the top of the hour', tone: 'blue' },
      { id: 'login', name: 'Login and OTP', detail: 'Same response, no exact thresholds', mark: 'NO LEAKS', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'For paying users, consider soft limits: warn at 80%, allow a small burst, or throttle.',
  },
  requirements: {
    title: 'Requirements',
    items: [
      { id: 'per-key', name: 'Per API key, per plan', tone: 'blue' },
      { id: 'rules', name: 'Rules without a deploy', detail: 'Cached on each gateway, 30 s refresh', tone: 'violet' },
      { id: 'latency', name: '< 5 ms at p99', mark: 'FAST', tone: 'green', markTone: 'green' },
      { id: 'scale', name: '100k requests/s', detail: 'Accurate within a few percent', tone: 'orange' },
      { id: 'store', name: 'Survives store trouble', tone: 'rose' },
    ],
    caption: 'Placed as gateway middleware, it rejects requests before any work is done.',
  },
})

export const designingARateLimiter: TechnicalTopic = {
  kind: 'technical',
  id: 'designing-a-rate-limiter',
  title: 'Designing a Rate Limiter',
  summary: 'What a 429 should say, well-behaved clients, and the full “design a rate limiter” answer.',
  steps: [
    {
      id: 'rejection',
      heading: 'The rejection response',
      explanation:
        'Use **429** for client limits, and **503 with Retry-After** when the server is shedding load for everyone. Send remaining-quota headers on **every** response, not only rejections. Many APIs use `X-RateLimit-*`; the IETF is standardising `RateLimit` and `RateLimit-Policy`.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `HTTP/1.1 429 Too Many Requests
Retry-After: 12
RateLimit-Policy: 100;w=60
RateLimit: limit=100, remaining=0, reset=12
Content-Type: application/problem+json`,
      },
    },
    {
      id: 'clients',
      heading: 'Well-behaved clients',
      explanation:
        'Honour `Retry-After` exactly. Back off exponentially with jitter when there’s no header. Throttle yourself using the remaining-quota header. Spread batch jobs over time instead of bursting at the top of the hour.\n\nFor paying users, consider **soft limits**: warn at 80% of quota, allow a small burst, or throttle instead of reject. For login and OTP endpoints, **don’t leak information**: same response whether or not the account exists, and no exact thresholds.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'requirements',
      heading: 'Requirements and placement',
      explanation:
        '**Requirements**: per API key, different limits per plan, rules changeable without a deploy, under 5 ms at p99, 100k requests per second, accurate within a few percent, keeps working if the store has problems.\n\n**Placement**: middleware in the API gateway, so every service benefits and requests are rejected before doing any work. **Rules** live in a database or config service, cached on each gateway node and refreshed every 30 seconds.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'request-flow',
      heading: 'The request flow',
      explanation:
        'A token bucket per `apiKey:endpointGroup`, in a Redis Cluster, updated atomically by a Lua script; key TTL equals the full-refill time so idle keys expire.\n\n1 Authenticate and extract the API key. 2 Find the rule in the local cache. 3 Run the Lua script (5 ms timeout). 4 Allowed: forward, and add `RateLimit` headers.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rejected',
      heading: 'Rejected',
      explanation: '5 Rejected: return 429 with `Retry-After`.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fail-open',
      heading: 'Redis trouble',
      explanation:
        '6 On a Redis timeout or error: **fail open**, and apply a conservative local in-memory limit as a fallback.\n\n**Capacity**: 100k checks per second is well within a small Redis Cluster; each key is a few dozen bytes, so 10 million active keys is under a gigabyte. **Observability**: allowed and rejected counts per rule and tenant, limiter latency, fail-open events; alert on rejection spikes and on fail-open.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Name the algorithm, the key, where it runs, and fail open or closed.' },
    },
  ],
  questions: [
    {
      id: 'rld-429-503',
      prompt: 'The server is overloaded for everyone, not one client. Which status?',
      options: ['400 Bad Request', '500', '503 with Retry-After', '429 Too Many Requests'],
      answer: '503 with Retry-After',
      explanation: '429 is for a specific client exceeding its limit.',
      stepId: 'rejection',
    },
    {
      id: 'rld-headers',
      prompt: 'When should remaining-quota headers be sent?',
      options: ['Only on 429s', 'Never', 'Only on the first request', 'On every response'],
      answer: 'On every response',
      explanation: 'Well-behaved clients can then slow down before hitting the wall.',
      stepId: 'rejection',
    },
    {
      id: 'rld-client',
      prompt: 'A client gets a 429 with Retry-After: 12. What should it do?',
      options: ['Retry immediately', 'Wait 12 seconds, then retry', 'Retry every 100 ms', 'Give up forever'],
      answer: 'Wait 12 seconds, then retry',
      explanation: 'Honour Retry-After exactly; back off with jitter when there’s no header.',
      stepId: 'clients',
    },
    {
      id: 'rld-leak',
      prompt: 'How should a login endpoint’s rate-limit response avoid helping attackers?',
      options: [
        'Same response whether or not the account exists, and no exact thresholds',
        'Reveal the remaining attempts',
        'Return the real limit in the body',
        'Say the account doesn’t exist',
      ],
      answer: 'Same response whether or not the account exists, and no exact thresholds',
      explanation: 'Exact thresholds help attackers tune their rate.',
      stepId: 'clients',
    },
    {
      id: 'rld-where',
      prompt: 'Where does the rate limiter live in the walkthrough, and why?',
      options: [
        'In the browser',
        'In the CDN only',
        'Middleware in the API gateway, so requests are rejected before any work',
        'Inside each service’s database',
      ],
      answer: 'Middleware in the API gateway, so requests are rejected before any work',
      explanation: 'Every service benefits from one implementation.',
      stepId: 'requirements',
    },
    {
      id: 'rld-ttl',
      prompt: 'What TTL should a token-bucket key in Redis get?',
      options: ['One second', 'The full-refill time, so idle keys expire', 'One day', 'No TTL'],
      answer: 'The full-refill time, so idle keys expire',
      explanation: 'After that time an idle bucket would be full anyway.',
      stepId: 'request-flow',
    },
    {
      id: 'rld-fail-open',
      prompt: 'The Redis check times out. What does the gateway do in the walkthrough?',
      options: [
        'Disable rate limiting permanently',
        'Fail open, applying a conservative local in-memory limit',
        'Wait until Redis answers',
        'Reject every request',
      ],
      answer: 'Fail open, applying a conservative local in-memory limit',
      explanation: 'And alert on fail-open events.',
      stepId: 'fail-open',
    },
    {
      id: 'rld-capacity',
      prompt: 'Roughly how much memory do 10 million active rate-limit keys need?',
      options: ['A few kilobytes', 'About 100 GB', 'About 10 TB', 'Under a gigabyte'],
      answer: 'Under a gigabyte',
      explanation: 'Each key is a few dozen bytes.',
      stepId: 'fail-open',
    },
  ],
}
