import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/CDN/CDN masterclass.md, sections "What a
 * CDN is and why distance matters" and "How a request flows" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const viewer: FlowNode = { id: 'viewer', name: 'Viewer', sub: 'Melbourne', tone: 'violet' }
const edge = (holds?: string): FlowNode => ({ id: 'edge', name: 'Edge POP', sub: 'Melbourne', holds, tone: 'orange' })
const regional: FlowNode = { id: 'regional', name: 'Regional', sub: 'edge cache', tone: 'orange' }
const shield: FlowNode = { id: 'shield', name: 'Origin Shield', tone: 'blue' }
const origin = (sub = 'US East'): FlowNode => ({ id: 'origin', name: 'Origin', sub, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  distance: {
    title: 'Distance dominates',
    nodes: [viewer, origin()],
    arrows: [
      { from: 'viewer', to: 'origin', label: 'TCP: ~200 ms round trip' },
      { from: 'viewer', to: 'origin', label: 'TLS: more round trips' },
      { from: 'viewer', to: 'origin', label: 'then the request' },
    ],
    caption: 'Every new HTTPS connection pays several long round trips before the server does any work.',
  },
  'edge-hit': {
    title: 'Edge hit',
    nodes: [viewer, edge('cached'), origin()],
    arrows: [
      { from: 'viewer', to: 'edge', label: 'GET /app.js' },
      { from: 'edge', to: 'viewer', label: 'a few ms', tone: 'green' },
    ],
    caption: 'TCP and TLS end nearby, and the origin never hears about the request.',
  },
  tiers: {
    title: 'A miss goes deeper',
    nodes: [viewer, edge(), regional, shield, origin('your servers')],
    arrows: [
      { from: 'viewer', to: 'edge', label: 'miss' },
      { from: 'edge', to: 'regional', label: 'miss' },
      { from: 'regional', to: 'shield', label: 'miss' },
      { from: 'shield', to: 'origin', label: 'fetch' },
    ],
    caption: 'Most requests end at the edge. Each miss goes one layer deeper.',
  },
  collapsing: {
    title: 'Collapsing duplicates',
    nodes: [
      { id: 'pop1', name: 'POP', sub: 'Sydney', tone: 'orange' },
      { id: 'pop2', name: 'POP', sub: 'Perth', tone: 'orange' },
      regional,
      shield,
      origin('your servers'),
    ],
    arrows: [
      { from: 'pop1', to: 'regional', label: 'miss' },
      { from: 'pop2', to: 'regional', label: 'same object' },
      { from: 'regional', to: 'shield', label: 'one fetch' },
      { from: 'shield', to: 'origin', label: 'one fetch', tone: 'green' },
    ],
    caption: 'A popular object is fetched from the origin about once, not once per city.',
  },
  'what-a-cdn-is': {
    title: 'Content from close by',
    nodes: [
      { id: 'user', name: 'User', sub: 'Melbourne', tone: 'violet' },
      { id: 'edge', name: 'Edge', sub: 'nearby city', holds: 'copy', tone: 'green' },
      { id: 'origin', name: 'Origin', sub: 'far away', holds: 'quiet', tone: 'paper' },
    ],
    arrows: [
      { from: 'user', to: 'edge', label: 'GET' },
      { from: 'edge', to: 'user', label: 'served nearby', tone: 'green' },
    ],
    caption: 'Caching servers in hundreds of cities answer most requests, so they never travel to your origin.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  benefits: {
    title: 'What a CDN gives you',
    items: [
      { id: 'load', name: 'Less origin load', detail: '95% hit ratio: origin sees 1 in 20 requests', tone: 'green' },
      { id: 'spikes', name: 'Absorbs spikes', detail: 'A viral post is served from cache', tone: 'blue' },
      { id: 'security', name: 'Security', detail: 'DDoS absorption, WAF, TLS, hidden origin', tone: 'violet' },
      { id: 'cost', name: 'Lower cost', detail: 'CDN transfer out is usually cheaper', tone: 'orange' },
    ],
    caption: 'Latency, load, resilience and cost all improve from the same cached copy.',
  },
})

const bars = barsVisual({
  'hit-ratio': {
    title: 'Origin share of traffic',
    bars: [
      { id: '80', name: '80% hits', value: 20, label: '1 in 5', tone: 'rose' },
      { id: '90', name: '90% hits', value: 10, label: '1 in 10', tone: 'orange' },
      { id: '95', name: '95% hits', value: 5, label: '1 in 20', tone: 'blue' },
      { id: '99', name: '99% hits', value: 1, label: '1 in 100', tone: 'green' },
    ],
    caption: 'Each point of hit ratio near the top halves what reaches the origin. It’s the CDN’s number one metric.',
  },
})

export const howACdnWorks: TechnicalTopic = {
  kind: 'technical',
  id: 'how-a-cdn-works',
  title: 'How a CDN Works',
  summary: 'Why distance dominates, what a CDN gives you, and the edge-to-origin request path.',
  steps: [
    {
      id: 'what-a-cdn-is',
      heading: 'Content from close by',
      explanation:
        'A **content delivery network** (CDN) is a fleet of caching servers in hundreds of cities that serves content from close to the user, so most requests never travel to your origin.\n\nIt cuts latency, offloads your servers, and absorbs traffic spikes and attacks.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'distance',
      heading: 'Why distance dominates',
      explanation:
        'Light in fibre covers about **200 km per millisecond**. A round trip from Melbourne to US East is roughly **200 ms** before your server does any work.\n\nA new HTTPS connection needs several round trips (TCP, then TLS, then the request), so a page with dozens of assets pays that cost many times over.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'edge-hit',
      heading: 'Answered at the edge',
      explanation:
        'An edge location in Melbourne answers in **a few milliseconds**. TCP and TLS end at the edge, and long-haul connections back to the origin are kept open and reused.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'benefits',
      heading: 'What a CDN gives you',
      explanation:
        '**Less origin load**: a 95% cache hit ratio means the origin sees only 1 in 20 requests. **Absorbs spikes**: a viral post or launch is served from cache. **Security**: DDoS absorption, a WAF, TLS, and the origin hidden from the internet. **Lower cost**: data transfer out from a CDN is usually cheaper than from the origin.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'hit-ratio',
      heading: 'The metric to watch',
      explanation:
        'Watch the **cache hit ratio**. Cache keys, headers and versioning all exist to push it up without serving users stale or wrong content.',
      callout: { kind: 'key-idea', text: 'The cache hit ratio is the CDN’s number one metric.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'tiers',
      heading: 'The request path',
      explanation:
        '**DNS** sends the viewer to the nearest edge location, also called a **point of presence** (POP).\n\nOn CloudFront, a miss there goes to a larger **regional edge cache**, then optionally to **Origin Shield**, and only then to your origin.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'collapsing',
      heading: 'Each layer collapses requests',
      explanation:
        'Many POPs share one regional cache, and with Origin Shield every regional cache shares one extra layer. So a popular object is fetched from the origin **about once** rather than once per city.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'cdn-fibre',
      prompt: 'Roughly how far does light travel in fibre per millisecond?',
      options: ['About 20 km', 'About 300,000 km', 'About 200 km', 'About 2,000 km'],
      answer: 'About 200 km',
      explanation: 'That’s why a Melbourne to US East round trip takes about 200 ms.',
      stepId: 'distance',
    },
    {
      id: 'cdn-https-cost',
      prompt: 'Why does distance hurt a new HTTPS connection more than one round trip’s worth?',
      options: [
        'It needs several round trips: TCP, then TLS, then the request',
        'HTTPS packets travel slower than HTTP ones',
        'TLS encrypts every byte twice',
        'Each asset needs a new DNS lookup at the origin',
      ],
      answer: 'It needs several round trips: TCP, then TLS, then the request',
      explanation: 'A page with dozens of assets pays that cost many times over, unless the connection ends at a nearby edge.',
      stepId: 'distance',
    },
    {
      id: 'cdn-edge-ends',
      prompt: 'Besides caching, how does an edge cut latency for requests that do reach the origin?',
      options: [
        'TCP and TLS end at the edge, and long-haul connections to the origin are kept open and reused',
        'It compresses the origin’s database',
        'It skips TLS for long-haul traffic',
        'It sends requests over UDP',
      ],
      answer: 'TCP and TLS end at the edge, and long-haul connections to the origin are kept open and reused',
      explanation: 'The expensive handshakes happen close to the viewer.',
      stepId: 'edge-hit',
    },
    {
      id: 'cdn-95',
      prompt: 'A CDN has a 95% cache hit ratio. What share of requests reach the origin?',
      options: ['1 in 20', '1 in 95', '5 in 10', '19 in 20'],
      answer: '1 in 20',
      explanation: '5% of requests miss and reach the origin.',
      stepId: 'benefits',
    },
    {
      id: 'cdn-metric',
      prompt: 'Which metric do cache keys, headers and versioning all aim to improve?',
      options: ['DNS TTL', 'TLS handshake time', 'The cache hit ratio', 'Origin CPU'],
      answer: 'The cache hit ratio',
      explanation: 'Push it up without serving stale or wrong content.',
      stepId: 'hit-ratio',
    },
    {
      id: 'cdn-path',
      prompt: 'On CloudFront, where does a miss at the edge go next?',
      options: [
        'Straight to the origin',
        'A regional edge cache, then optionally Origin Shield, then the origin',
        'Another POP in the same city',
        'Origin Shield, then a regional edge cache',
      ],
      answer: 'A regional edge cache, then optionally Origin Shield, then the origin',
      explanation: 'Each layer is larger and shared by more of the layer before it.',
      stepId: 'tiers',
    },
    {
      id: 'cdn-shield',
      prompt: 'What does Origin Shield add?',
      options: [
        'A firewall in front of the origin',
        'One extra cache layer shared by every regional cache, so a popular object is fetched about once',
        'A second origin for failover',
        'Faster DNS resolution',
      ],
      answer: 'One extra cache layer shared by every regional cache, so a popular object is fetched about once',
      explanation: 'It collapses the regional caches’ misses into one origin fetch.',
      stepId: 'collapsing',
    },
  ],
}
