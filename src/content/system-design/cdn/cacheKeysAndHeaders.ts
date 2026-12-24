import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/CDN/CDN masterclass.md, sections "What
 * to cache and how cache keys work" and "HTTP caching headers" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const viewerA: FlowNode = { id: 'a', name: 'Viewer A', tone: 'violet' }
const viewerB: FlowNode = { id: 'b', name: 'Viewer B', tone: 'violet' }
const edge = (holds: string, tone: FlowNode['tone'] = 'orange'): FlowNode => ({ id: 'edge', name: 'Edge', holds, tone })
const origin: FlowNode = { id: 'origin', name: 'Origin', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'cache-key': {
    title: 'Key split by a tracker',
    nodes: [viewerA, viewerB, edge('2 keys', 'rose'), origin],
    arrows: [
      { from: 'a', to: 'edge', label: '/p?utm_source=mail' },
      { from: 'b', to: 'edge', label: '/p?utm_source=ad' },
      { from: 'edge', to: 'origin', label: 'miss, twice', tone: 'rose' },
    ],
    caption: 'A tracking parameter in the key splits one page into two cache entries, and both miss.',
  },
  'key-hygiene': {
    title: 'Normalised key',
    nodes: [viewerA, viewerB, edge('1 copy', 'green'), origin],
    arrows: [
      { from: 'a', to: 'edge', label: '/p?utm_source=mail' },
      { from: 'edge', to: 'origin', label: 'miss once' },
      { from: 'b', to: 'edge', label: '/p?utm_source=ad' },
      { from: 'edge', to: 'b', label: 'hit', tone: 'green' },
    ],
    caption: 'Strip what the origin doesn’t use, and both requests share one entry.',
  },
  personalised: {
    title: 'Shared cache leak',
    nodes: [viewerA, viewerB, edge('page A', 'rose'), origin],
    arrows: [
      { from: 'a', to: 'edge', label: 'GET /account' },
      { from: 'edge', to: 'origin', label: 'no private header', tone: 'rose' },
      { from: 'b', to: 'edge', label: 'GET /account' },
      { from: 'edge', to: 'b', label: 'A’s account page', tone: 'rose' },
    ],
    caption: 'A personalised response landed in a shared cache, keyed without the user.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'what-to-cache': {
    title: 'How long to cache',
    items: [
      { id: 'assets', name: 'Versioned assets', detail: 'app.3f9c2a.js, immutable', mark: '1 YEAR', tone: 'green', markTone: 'green' },
      { id: 'html', name: 'Static-site HTML', detail: 'Plus stale-while-revalidate', mark: 'MINUTES', tone: 'blue', markTone: 'blue' },
      { id: 'api', name: 'Public API responses', detail: 'Micro-caching; recheck price at checkout', mark: '10–60 S', tone: 'violet', markTone: 'violet' },
      { id: 'video', name: 'Video segments', detail: 'Long for VOD, seconds for live', mark: 'VARIES', tone: 'orange', markTone: 'orange' },
      { id: 'writes', name: 'POST, PUT, DELETE', detail: 'Proxied, still using the edge connection', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Ten seconds of micro-caching on a public API absorbs huge spikes.',
  },
  'stale-headers': {
    title: 'Headers that help',
    items: [
      { id: 'swr', name: 'stale-while-revalidate', detail: 'Serve stale while fetching fresh', tone: 'green' },
      { id: 'sie', name: 'stale-if-error', detail: 'Serve stale while the origin fails', tone: 'green' },
      { id: 'etag', name: 'ETag + If-None-Match', detail: 'Unchanged: 304 Not Modified, no body', tone: 'blue' },
      { id: 'vary-enc', name: 'Vary: Accept-Encoding', detail: 'One copy per encoding', mark: 'FINE', tone: 'blue', markTone: 'green' },
      { id: 'vary-cookie', name: 'Vary: Cookie', detail: 'Effectively disables caching', mark: 'AVOID', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'The Age header shows how long a copy has sat in the cache.',
  },
  'rule-of-thumb': {
    title: 'Rule of thumb',
    items: [
      { id: 'versioned', name: 'Versioned URL', detail: 'Long TTL, immutable', mark: 'FOREVER', tone: 'green', markTone: 'green' },
      { id: 'stable', name: 'Stable URL', detail: 'Short TTL + stale-while-revalidate', mark: 'SHORT', tone: 'blue', markTone: 'blue' },
      { id: 'personal', name: 'User-specific', detail: 'Never in a shared cache', mark: 'PRIVATE', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Three kinds of URL, three answers.',
  },
})

export const cacheKeysAndHeaders: TechnicalTopic = {
  kind: 'technical',
  id: 'cdn-cache-keys-and-headers',
  title: 'Cache Keys and Headers',
  summary: 'What to cache for how long, keeping the cache key lean, and the headers that control it.',
  steps: [
    {
      id: 'cache-key',
      heading: 'The cache key',
      explanation:
        'The **cache key** decides when two requests count as “the same”. By default it’s usually the **host plus the path**.\n\nEvery header, cookie or query string you add to the key splits the cache into more variants and lowers the hit ratio.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'key-hygiene',
      heading: 'Cache key hygiene',
      explanation:
        'Forward only the query strings, headers and cookies the origin actually uses: `?utm_source=` should never split the cache. Normalise inputs: sort and lowercase query parameters, collapse `Accept-Encoding` to a few values. Vary on a device class, not the whole `User-Agent`.\n\nIn CloudFront, the **origin request policy** and **cache policy** are separate: you can forward a header to the origin without adding it to the key.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'what-to-cache',
      heading: 'What to cache, and for how long',
      explanation:
        '**Versioned static assets** (`app.3f9c2a.js`): 1 year, `immutable`. **HTML** for a static site: seconds to minutes, plus `stale-while-revalidate`. **Public API responses** (catalogue, prices): 10–60 seconds of **micro-caching** absorbs huge spikes; recheck the price at checkout.\n\n**Video segments**: long for VOD, seconds for live. **POST, PUT, DELETE**: not cached, just proxied, though they still benefit from the edge connection.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'personalised',
      heading: 'Never share the personal',
      explanation:
        '**Personalised responses** (a cart, `/me`) are not cached, or only per user in the browser. Mark them `private`.\n\nCaching them in a shared cache leaks one user’s data to another.',
      callout: { kind: 'watch-out', text: 'Missing `private` plus a key that ignores the user: user A sees user B’s page.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ttl-headers',
      heading: 'Who may store it, how long',
      explanation:
        '`max-age=N`: browsers and shared caches may reuse it for N seconds. `s-maxage=N`: a TTL for shared caches only, overriding `max-age` there. `private`: only the browser may store it. `no-cache`: may be stored, but revalidate before each use. `no-store`: never store it anywhere.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `# Hashed assets: app.3f9c2a.js
Cache-Control: max-age=31536000, immutable

# The browser always rechecks; the CDN caches for 60 s
Cache-Control: max-age=0, s-maxage=60

# Account pages
Cache-Control: private`,
      },
    },
    {
      id: 'stale-headers',
      heading: 'Stale, validators and Vary',
      explanation:
        '`stale-while-revalidate=N`: serve the stale copy while fetching a fresh one, so users never wait. `stale-if-error=N`: serve the stale copy if the origin is failing. `ETag` with `If-None-Match` (or `Last-Modified`) lets an unchanged resource return **304 Not Modified** with no body.\n\n`Vary: Accept-Encoding` stores one copy per encoding. Avoid `Vary: Cookie`, which effectively disables caching. `Age` shows how long a copy has sat in the cache.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rule-of-thumb',
      heading: 'Rule of thumb',
      explanation:
        'Use **long TTLs on immutable, versioned URLs**, and **short TTLs plus `stale-while-revalidate`** on anything with a stable URL. Mark anything user-specific **`private`**.',
      callout: { kind: 'key-idea', text: 'Versioned: cache forever. Stable URL: short TTL + stale-while-revalidate. Personal: private.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'key-default',
      prompt: 'What does a CDN’s cache key usually contain by default?',
      options: ['The host plus the path', 'Every request header', 'The full URL plus all cookies', 'The client IP'],
      answer: 'The host plus the path',
      explanation: 'Everything added beyond that splits the cache into more variants.',
      stepId: 'cache-key',
    },
    {
      id: 'key-hit-30',
      prompt: 'Product pages rarely change, but the hit ratio is 30%. Where do you look first?',
      options: [
        'The cache key: tracking parameters, forwarded cookies, User-Agent or Vary headers splitting it',
        'The origin’s CPU',
        'The DNS TTL',
        'The TLS certificate',
      ],
      answer: 'The cache key: tracking parameters, forwarded cookies, User-Agent or Vary headers splitting it',
      explanation: 'Strip what the origin doesn’t need. Then check TTLs, and whether the origin sends no-cache or Set-Cookie.',
      stepId: 'key-hygiene',
    },
    {
      id: 'key-cf-policies',
      prompt: 'In CloudFront, how do you forward a header to the origin without adding it to the cache key?',
      options: [
        'Use Vary on that header',
        'Add it to the cache policy',
        'You can’t: every forwarded header joins the key',
        'Put it in the origin request policy, not the cache policy',
      ],
      answer: 'Put it in the origin request policy, not the cache policy',
      explanation: 'The two policies are separate, which keeps the key lean.',
      stepId: 'key-hygiene',
    },
    {
      id: 'key-micro',
      prompt: 'How long should a CDN cache a public product-catalogue API response?',
      options: ['Never', '1 year, immutable', '10–60 seconds', 'Only per user, in the browser'],
      answer: '10–60 seconds',
      explanation: 'Micro-caching absorbs huge spikes. Recheck the price at checkout.',
      stepId: 'what-to-cache',
    },
    {
      id: 'key-leak',
      prompt: 'User A sees user B’s account page. What went wrong?',
      options: [
        'The TTL was too short',
        'Origin Shield was turned off',
        'The ETag was missing',
        'A shared cache stored a personalised response that wasn’t marked private, keyed without the user',
      ],
      answer: 'A shared cache stored a personalised response that wasn’t marked private, keyed without the user',
      explanation: 'Mark user-specific responses private and bypass the CDN cache for authenticated paths.',
      stepId: 'personalised',
    },
    {
      id: 'key-s-maxage',
      prompt: 'A response carries `Cache-Control: max-age=0, s-maxage=60`. What happens?',
      options: [
        'Nobody may cache it',
        'The browser caches it for 60 seconds; the CDN doesn’t',
        'The browser always rechecks; the CDN caches it for 60 seconds',
        'Both cache it for 60 seconds',
      ],
      answer: 'The browser always rechecks; the CDN caches it for 60 seconds',
      explanation: 's-maxage applies only to shared caches, where it overrides max-age.',
      stepId: 'ttl-headers',
    },
    {
      id: 'key-stale-if-error',
      prompt: 'Which directive keeps the site up from cache while the origin is failing?',
      options: ['no-cache', 'stale-if-error', 'Vary: Cookie', 'must-revalidate'],
      answer: 'stale-if-error',
      explanation: 'It lets the cache serve the stale copy when the origin errors.',
      stepId: 'stale-headers',
    },
    {
      id: 'key-vary-cookie',
      prompt: 'Why avoid `Vary: Cookie`?',
      options: [
        'Browsers ignore it',
        'It leaks cookies to other users',
        'It effectively disables caching, since nearly every viewer’s cookies differ',
        'It stops gzip from working',
      ],
      answer: 'It effectively disables caching, since nearly every viewer’s cookies differ',
      explanation: 'Each distinct cookie value becomes its own cache entry.',
      stepId: 'stale-headers',
    },
  ],
}
