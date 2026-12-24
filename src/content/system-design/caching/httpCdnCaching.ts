import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 9 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const browser = (holds?: string): FlowNode => ({ id: 'browser', name: 'Browser', sub: 'HTTP cache', holds, tone: 'violet' })
const api: FlowNode = { id: 'api', name: 'API', sub: 'Spring Boot', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'cheapest-request': {
    title: 'Fresh in the browser',
    nodes: [browser('app.js'), { id: 'cdn', name: 'CDN', tone: 'orange' }, api],
    arrows: [{ from: 'browser', to: 'browser', label: 'max-age: reuse', tone: 'green' }],
    caption: 'While the copy is fresh, the browser reuses it without asking anyone.',
  },
  'etag-304': {
    title: 'Revalidation',
    nodes: [browser('"abc123"'), api],
    arrows: [
      { from: 'browser', to: 'api', label: 'If-None-Match: "abc123"' },
      { from: 'api', to: 'browser', label: '304 Not Modified', tone: 'green' },
    ],
    caption: 'Nothing changed, so the server replies with no body and the browser keeps its copy.',
  },
  cdn: {
    title: 'CDN edge',
    nodes: [
      { id: 'browser', name: 'Student', sub: 'Perth', tone: 'violet' },
      { id: 'cdn', name: 'Edge', sub: 'near Perth', holds: 'thumb', tone: 'orange' },
      { id: 'api', name: 'Origin', sub: 'ap-southeast-2', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'cdn', label: 'GET thumbnail' },
      { from: 'cdn', to: 'api', label: 'first time only', later: true },
      { from: 'cdn', to: 'browser', label: 'cached copy', tone: 'green' },
    ],
    caption: 'The edge fetches from the origin once, then serves nearby users itself.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'max-age': {
    title: 'Cache-Control',
    items: [
      { id: 'max-age', name: 'max-age=N', detail: 'Fresh for N seconds: reuse without asking', tone: 'green' },
      { id: 's-maxage', name: 's-maxage=N', detail: 'Shared caches only; overrides max-age', tone: 'blue' },
      { id: 'public', name: 'public', detail: 'Any cache may store it', tone: 'violet' },
      { id: 'private', name: 'private', detail: 'Only the user’s browser: personalised', tone: 'orange' },
    ],
    caption: 'How long a response stays fresh, and who may keep a copy.',
  },
  'cdn-cache-key': {
    title: 'The cache key',
    items: [
      { id: 'path', name: 'Path', mark: 'IN KEY', tone: 'blue', markTone: 'blue' },
      { id: 'headers', name: 'Selected headers', mark: 'IN KEY', tone: 'blue', markTone: 'blue' },
      { id: 'cookies', name: 'Cookies, query strings', detail: 'Only those that change the response', mark: 'SOME', tone: 'violet' },
      { id: 'little', name: 'Too little in the key', detail: 'Users see each other’s data', mark: 'LEAK', tone: 'rose', markTone: 'rose' },
      { id: 'much', name: 'Too much in the key', detail: 'The hit ratio collapses', mark: 'MISSES', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Prefer versioned filenames over invalidations.',
  },
  'tanstack-mapping': {
    title: 'Same ideas, renamed',
    items: [
      { id: 'stale', name: 'staleTime', mark: 'TTL', tone: 'blue', markTone: 'blue' },
      { id: 'gc', name: 'gcTime', detail: 'How long unused data stays in memory', mark: 'EVICTION', tone: 'orange', markTone: 'orange' },
      { id: 'refetch', name: 'Refetch on focus/mount', mark: 'SWR', tone: 'green', markTone: 'green' },
      { id: 'dedupe', name: 'Request deduplication', mark: 'COALESCING', tone: 'violet', markTone: 'violet' },
      { id: 'prefetch', name: 'prefetchQuery', mark: 'WARMING', tone: 'green', markTone: 'green' },
    ],
    caption: '“staleTime is my TTL, invalidateQueries is my evict-on-write” shows full-stack depth.',
  },
})

const compare = compareVisual({
  'no-cache-no-store': {
    title: 'A classic mix-up',
    sides: [{ name: 'no-cache', holds: 'ask', tone: 'blue' }, { name: 'no-store', holds: 'none', tone: 'rose' }],
    rows: [
      { id: 'store', label: 'May keep a copy', values: ['Yes', 'Never'] },
      { id: 'reuse', label: 'Before each reuse', values: ['Must revalidate', 'Nothing to reuse'] },
      { id: 'for', label: 'For', values: ['Check-every-time content', 'Banking pages, secrets'] },
    ],
    caption: 'no-cache still caches. stale-while-revalidate=N serves stale for N seconds while it refetches.',
  },
})

export const httpCdnCaching: TechnicalTopic = {
  kind: 'technical',
  id: 'http-cdn-frontend-caching',
  title: 'HTTP, CDN and Frontend Caching',
  summary: 'Cache-Control, ETags, CDNs and TanStack Query: caching before your server.',
  steps: [
    {
      id: 'cheapest-request',
      heading: 'The cheapest request',
      explanation:
        'The cheapest request is one that never reaches your server.\n\nBrowser and CDN caches are controlled by the **HTTP response headers** your API sends.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'max-age',
      heading: 'How long, and who may store it',
      explanation:
        '`max-age=N`: fresh for N seconds, so reuse it without asking the server. `s-maxage=N`: the same, but only for shared caches (CDN, proxy), where it overrides `max-age`.\n\n`public`: any cache may store it. `private`: only the user’s browser may, for anything personalised.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'no-cache-no-store',
      heading: 'no-cache isn’t no-store',
      explanation:
        '`no-cache`: a cache **may** store it, but **must revalidate** with the server before each reuse. `no-store`: must not store it at all, for banking pages and secrets.\n\n`stale-while-revalidate=N`: serve stale content for up to N seconds while fetching a fresh copy in the background.',
      callout: {
        kind: 'watch-out',
        text: 'A classic mix-up: no-cache still caches. Use no-store when nothing may be kept.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'immutable',
      heading: 'Fingerprinted assets',
      explanation:
        '`immutable` means the response never changes. Use it with fingerprinted files like `app.3f9a1c.js`, and keep `index.html` on `no-cache`.\n\nA deploy changes the asset hashes, and the fresh `index.html` points at the new names. That’s automatic cache busting.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `# Hashed static assets, e.g. app.3f9a1c.js
Cache-Control: public, max-age=31536000, immutable

# index.html
Cache-Control: no-cache`,
      },
    },
    {
      id: 'etag-304',
      heading: 'Validation: ETag and 304',
      explanation:
        'When a cached response goes stale, the browser checks with the server instead of downloading it again. The earlier response carried an `ETag` (a content hash) or `Last-Modified`, and the browser sends back `If-None-Match: "abc123"`.\n\nIf nothing has changed, the server replies **`304 Not Modified`** with no body, which saves bandwidth. In Spring, add a `ShallowEtagHeaderFilter`, or return `ResponseEntity.ok().eTag(...)`.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cdn',
      heading: 'CDN: caching at the edge',
      explanation:
        'A CDN caches content at **edge locations** close to users. A student in Perth gets the course thumbnail from a nearby edge instead of `ap-southeast-2`.\n\nThe TTL comes from `Cache-Control` / `s-maxage`, or a CloudFront cache policy. An **origin shield** adds an extra caching layer that cuts the load on your origin.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cdn-cache-key',
      heading: 'The CDN cache key',
      explanation:
        'The **cache key** is what makes two requests “the same”: the path plus selected headers, cookies and query strings.\n\nTo invalidate, run `aws cloudfront create-invalidation --paths "/img/*"`, but prefer **versioned filenames** over invalidations.',
      callout: {
        kind: 'watch-out',
        text: 'Include too little in the key and users see each other’s data. Include too much and the hit ratio collapses.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tanstack-query',
      heading: 'TanStack Query is a cache too',
      explanation:
        'React apps cache server state in the browser. TanStack Query uses the same ideas under different names: `queryKey` is the **cache key**, and `staleTime` is how long data counts as fresh, the **TTL**. Its default is 0.\n\nAfter a mutation, `invalidateQueries` is your **invalidate on write**.',
      illustration: {
        kind: 'code',
        language: 'tsx',
        source: `const { data } = useQuery({
  queryKey: ['course', id],        // cache key
  queryFn: () => fetchCourse(id),
  staleTime: 60_000,               // fresh for 60 s: the TTL
})

const queryClient = useQueryClient()
const save = useMutation({
  mutationFn: saveCourse,
  // invalidate on write
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['course'] }),
})`,
      },
    },
    {
      id: 'tanstack-mapping',
      heading: 'The same ideas, renamed',
      explanation:
        '`gcTime`: how long unused data stays in memory before removal, its **eviction**. Background refetch on focus or mount: **stale-while-revalidate**. Request deduplication: **request coalescing**. `prefetchQuery`: **cache warming**.',
      callout: {
        kind: 'key-idea',
        text: 'Saying “staleTime is my TTL and invalidateQueries is my evict-on-write” shows full-stack depth in interviews.',
      },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'http-no-cache',
      prompt: 'What does Cache-Control: no-cache mean?',
      options: [
        'The response must never be stored',
        'Only shared caches may store it',
        'A cache may store the response but must revalidate it with the server before each reuse',
        'The response is fresh forever',
      ],
      answer: 'A cache may store the response but must revalidate it with the server before each reuse',
      explanation: 'no-cache still caches. no-store is the directive that forbids storing at all.',
      stepId: 'no-cache-no-store',
    },
    {
      id: 'http-no-store',
      prompt: 'Which directive suits a banking page that must never be kept by any cache?',
      options: ['private', 'no-store', 'no-cache', 'max-age=0'],
      answer: 'no-store',
      explanation: 'no-store means the response must not be stored at all. no-cache would still allow storing it.',
      stepId: 'no-cache-no-store',
    },
    {
      id: 'http-private',
      prompt: 'An API returns a user’s personalised dashboard. Which directive stops a CDN from storing it?',
      options: ['public', 'immutable', 's-maxage=60', 'private'],
      answer: 'private',
      explanation: 'private means only the user’s browser may store it. public lets any cache, including a CDN, store it.',
      stepId: 'max-age',
    },
    {
      id: 'http-s-maxage',
      prompt: 'A response carries max-age=60, s-maxage=600. How long does a CDN treat it as fresh?',
      options: ['60 seconds', 'It must revalidate every time', '600 seconds', '660 seconds'],
      answer: '600 seconds',
      explanation: 's-maxage applies only to shared caches such as CDNs and proxies, and overrides max-age there.',
      stepId: 'max-age',
    },
    {
      id: 'http-immutable',
      prompt: 'Why is public, max-age=31536000, immutable safe for app.3f9a1c.js?',
      options: [
        'The CDN revalidates it every minute anyway',
        'immutable makes the browser check the ETag first',
        'Browsers ignore max-age on JavaScript files',
        'The fingerprint changes on every deploy, so a changed file gets a new URL',
      ],
      answer: 'The fingerprint changes on every deploy, so a changed file gets a new URL',
      explanation: 'The content at that URL never changes. index.html stays on no-cache, so it always points at the current names.',
      stepId: 'immutable',
    },
    {
      id: 'http-304',
      prompt: 'The browser sends If-None-Match with the ETag it has, and the content hasn’t changed. What does the server reply?',
      options: ['200 OK with the full body', '404 Not Found', '304 Not Modified, with no body', '412 Precondition Failed'],
      answer: '304 Not Modified, with no body',
      explanation: 'The browser keeps using its copy, and no body is sent, which saves bandwidth.',
      stepId: 'etag-304',
    },
    {
      id: 'http-cdn-key',
      prompt: 'What happens if a CDN’s cache key includes too little, for example the path but not the user’s session cookie on a personalised page?',
      options: [
        'Every request goes to the origin',
        'The CDN rejects the request',
        'The hit ratio collapses',
        'Users can see each other’s data',
      ],
      answer: 'Users can see each other’s data',
      explanation: 'Two different users’ requests count as “the same”, so one gets the other’s cached response. Too much in the key collapses the hit ratio instead.',
      stepId: 'cdn-cache-key',
    },
    {
      id: 'http-stale-time',
      prompt: 'In TanStack Query, which option plays the role of a TTL, and what is its default?',
      options: ['queryKey, no default', 'gcTime, default 0', 'staleTime, default 0', 'staleTime, default 5 minutes'],
      answer: 'staleTime, default 0',
      explanation: 'staleTime is how long data counts as fresh. gcTime is how long unused data stays in memory, its eviction.',
      stepId: 'tanstack-query',
    },
  ],
}
