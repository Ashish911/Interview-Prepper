import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/CDN/CDN masterclass.md, sections
 * "Security and edge compute" and "Interview playbook and self-check"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const viewer: FlowNode = { id: 'viewer', name: 'Viewer', tone: 'violet' }
const origin = (sub: string): FlowNode => ({ id: 'origin', name: 'Origin', sub, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'locked-origin': {
    title: 'Origin locked down',
    nodes: [
      { id: 'attacker', name: 'Attacker', tone: 'rose' },
      viewer,
      { id: 'cf', name: 'CloudFront', sub: 'WAF', tone: 'orange' },
      origin('S3 + OAC'),
    ],
    arrows: [
      { from: 'viewer', to: 'cf', label: 'HTTPS' },
      { from: 'cf', to: 'origin', label: 'signed by OAC', tone: 'green' },
      { from: 'attacker', to: 'cf', label: 'SQLi: WAF blocks', tone: 'rose' },
      { from: 'attacker', to: 'origin', label: 'direct: denied', tone: 'rose' },
    ],
    caption: 'Only the distribution may reach the origin, and the WAF filters what reaches the distribution.',
  },
  'edge-functions': {
    title: 'Where edge code runs',
    nodes: [
      viewer,
      { id: 'pop', name: 'Edge POP', sub: 'CF Functions', tone: 'orange' },
      { id: 'regional', name: 'Regional', sub: 'Lambda@Edge', tone: 'blue' },
      origin('your Region'),
    ],
    arrows: [
      { from: 'viewer', to: 'pop', label: 'rewrite, check JWT' },
      { from: 'pop', to: 'regional', label: 'miss' },
      { from: 'regional', to: 'origin', label: 'pick origin, resize' },
    ],
    caption: 'Light request tweaks run at every POP. Heavier logic runs at the regional edge caches.',
  },
}

const flow = cacheFlowVisual(frames)

export const cdnSecurityAndEdge: TechnicalTopic = {
  kind: 'technical',
  id: 'cdn-security-and-edge-compute',
  title: 'Security and Edge Compute',
  summary: 'Blocking attacks at the edge, locking down the origin, and CloudFront Functions vs Lambda@Edge.',
  steps: [
    {
      id: 'edge-blocks',
      heading: 'Stop it at the edge',
      explanation:
        'The edge is now also where you **block attacks** and **run small pieces of logic**, before a request ever reaches your Region.',
    },
    {
      id: 'ddos-waf',
      heading: 'DDoS and WAF',
      explanation:
        '**DDoS absorption**: large volumetric attacks are spread across the whole edge network instead of landing on your origin. On AWS, CloudFront includes **Shield Standard**.\n\n**WAF rules** block SQL injection and XSS patterns, rate-limit by IP, and apply geo-blocking and bot control, all at the edge.',
    },
    {
      id: 'locked-origin',
      heading: 'Lock down the origin',
      explanation:
        'Only the CDN should reach the origin. For **S3**, use **Origin Access Control** (OAC) and a bucket policy that allows only your distribution. For an **ALB**, restrict it to CloudFront’s **managed prefix list** and require a **secret header**.',
      callout: { kind: 'watch-out', text: 'An origin still reachable around the CDN skips the WAF entirely.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'signed-tls',
      heading: 'Signed URLs and TLS',
      explanation:
        '**Signed URLs and signed cookies** give time-limited access to private content, such as paid videos and downloads.\n\n**TLS everywhere**: HTTPS from the viewer to the edge and from the edge to the origin, with modern protocols (HTTP/2, HTTP/3).',
    },
    {
      id: 'edge-functions',
      heading: 'Functions vs Lambda@Edge',
      explanation:
        '**CloudFront Functions** run at every POP, in under a millisecond, with 2 MB of memory and 10 KB of code, at millions of requests per second. JavaScript only: URL rewrites, redirects, header changes, JWT checks, A/B bucketing, cache-key normalisation.\n\n**Lambda@Edge** runs at the regional edge caches, for several milliseconds or more, with up to 10 GB memory on origin events, 50 MB of code, and up to 10,000 requests per second per Region. Node.js and Python: calling other services, reading bodies, resizing images, choosing an origin.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'which-edge',
      heading: 'Which one?',
      explanation:
        'Use **CloudFront Functions by default** for request tweaks. Reach for **Lambda@Edge** only when you need network calls, larger code or more time.',
      callout: { kind: 'key-idea', text: 'Default to CloudFront Functions; Lambda@Edge only for network calls, size or time.' },
    },
    {
      id: 'cdn-playbook',
      heading: 'In a design round',
      explanation:
        'Cover what is cacheable and for how long, the cache key, how you invalidate (ideally versioned URLs), how the origin is protected (OAC, WAF), how personalised content is handled (`private`, or edge logic plus API calls), and the metric you watch: cache hit ratio and origin requests per second.\n\nFor a flash sale that expires a hot page, name **request collapsing** at regional caches, **Origin Shield**, and **`stale-while-revalidate`**.',
    },
  ],
  questions: [
    {
      id: 'sec-shield',
      prompt: 'Which DDoS protection does CloudFront include?',
      options: ['Shield Standard', 'Shield Advanced', 'GuardDuty', 'None: you must add it'],
      answer: 'Shield Standard',
      explanation: 'Volumetric attacks are absorbed across the whole edge network.',
      stepId: 'ddos-waf',
    },
    {
      id: 'sec-oac',
      prompt: 'How do you make sure only your CloudFront distribution can read an S3 origin?',
      options: [
        'Origin Access Control plus a bucket policy that allows only the distribution',
        'Make the bucket public and rely on the WAF',
        'Signed cookies on the bucket',
        'A Vary header',
      ],
      answer: 'Origin Access Control plus a bucket policy that allows only the distribution',
      explanation: 'The bucket refuses anything that doesn’t come through the distribution.',
      stepId: 'locked-origin',
    },
    {
      id: 'sec-alb',
      prompt: 'How do you lock an ALB origin down to CloudFront?',
      options: [
        'Allow only CloudFront’s managed prefix list, and require a secret header',
        'Use Origin Access Control',
        'Turn on sticky sessions',
        'Give the ALB a private DNS name only',
      ],
      answer: 'Allow only CloudFront’s managed prefix list, and require a secret header',
      explanation: 'OAC is for S3. For an ALB, filter by CloudFront’s addresses and a header only it sends.',
      stepId: 'locked-origin',
    },
    {
      id: 'sec-signed',
      prompt: 'Paid videos must be downloadable only for a limited time by paying users. What do you use?',
      options: ['Signed URLs or signed cookies', 'Cache-Control: private', 'A WAF geo rule', 'Origin Shield'],
      answer: 'Signed URLs or signed cookies',
      explanation: 'They grant time-limited access to private content.',
      stepId: 'signed-tls',
    },
    {
      id: 'sec-cff',
      prompt: 'You need URL rewrites and JWT checks at every POP, at millions of requests per second. Which runs it?',
      options: ['CloudFront Functions', 'Lambda@Edge', 'An ALB rule', 'A Lambda in your Region'],
      answer: 'CloudFront Functions',
      explanation: 'They run at every edge location in under a millisecond.',
      stepId: 'edge-functions',
    },
    {
      id: 'sec-lae',
      prompt: 'You need to resize images and call another service at the edge. Which runs it?',
      options: ['Lambda@Edge', 'CloudFront Functions', 'A WAF rule', 'A cache policy'],
      answer: 'Lambda@Edge',
      explanation: 'Network calls, larger code and more time need Lambda@Edge at the regional edge caches.',
      stepId: 'which-edge',
    },
    {
      id: 'sec-flash-sale',
      prompt: 'A flash sale expires a hot page and 20,000 requests hit at once. Which CDN features protect the origin?',
      options: [
        'Request collapsing at regional caches, Origin Shield, and stale-while-revalidate',
        'Path invalidation and a shorter TTL',
        'Vary: Cookie and no-store',
        'Signed URLs and geo-blocking',
      ],
      answer: 'Request collapsing at regional caches, Origin Shield, and stale-while-revalidate',
      explanation: 'One fetch per object reaches the origin, and users get the stale copy while it refreshes.',
      stepId: 'cdn-playbook',
    },
  ],
}
