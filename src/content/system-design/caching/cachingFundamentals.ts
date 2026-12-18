import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 1 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', sub: 'Spring Boot' }
const cache = (holds?: string): FlowNode => ({ id: 'cache', name: 'Cache', sub: 'Redis', holds, tone: 'blue' })
const db = (holds?: string): FlowNode => ({ id: 'db', name: 'Database', sub: 'source of truth', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'a-copy': {
    title: 'A disposable copy',
    nodes: [app, cache('p:123'), db('p:123')],
    arrows: [],
    caption: 'The database holds the truth. The cache holds a copy the app can throw away.',
  },
  hit: {
    title: 'Cache hit',
    nodes: [app, cache('p:123'), db('p:123')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get p:123' },
      { from: 'cache', to: 'app', label: 'hit', tone: 'green' },
    ],
    caption: 'The copy is there, so the database is never asked.',
  },
  miss: {
    title: 'Cache miss',
    nodes: [app, cache('empty'), db('p:123')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get: miss', tone: 'rose' },
      { from: 'app', to: 'db', label: 'query' },
      { from: 'db', to: 'app', label: 'row' },
      { from: 'app', to: 'cache', label: 'set p:123' },
    ],
    caption: 'No copy, so the app asks the database and usually stores what it gets.',
  },
  'hit-ratio': {
    title: 'A hit, but stale',
    nodes: [app, cache('v1'), db('v2')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get p:123' },
      { from: 'cache', to: 'app', label: 'hit: v1', tone: 'rose' },
    ],
    caption: 'Counted as a hit, yet the database already says v2.',
  },
  layers: {
    title: 'Layers of caching',
    nodes: [
      { id: 'browser', name: 'Browser', sub: 'HTTP cache', tone: 'violet' },
      { id: 'cdn', name: 'CDN', sub: 'CloudFront', tone: 'orange' },
      { id: 'app', name: 'App · L1', sub: 'Caffeine', tone: 'blue' },
      { id: 'cache', name: 'L2', sub: 'Redis', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'buffer pool', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'cdn', label: 'miss' },
      { from: 'cdn', to: 'app', label: 'miss' },
      { from: 'app', to: 'cache', label: 'L1 miss' },
      { from: 'app', to: 'db', label: 'L2 miss' },
    ],
    caption: 'Every layer answers what it can. Only misses travel further down.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  costs: {
    title: 'The trade',
    sides: [{ name: 'Buys', holds: '+', tone: 'green' }, { name: 'Costs', holds: '−', tone: 'rose' }],
    rows: [
      { id: 'speed', label: 'Speed', values: ['Lower latency', 'Stale reads possible'] },
      { id: 'db', label: 'The database', values: ['Less load', 'Invalidation logic'] },
      { id: 'capacity', label: 'Capacity', values: ['More throughput', 'More infrastructure'] },
      { id: 'money', label: 'Cost and risk', values: ['Lower infra cost', 'New failure modes'] },
    ],
    caption: 'Every caching decision trades between these columns. In an interview, name both sides.',
  },
})

export const cachingFundamentals: TechnicalTopic = {
  kind: 'technical',
  id: 'caching-fundamentals',
  title: 'Caching Fundamentals',
  summary: 'What a cache is, how hits and misses work, and what it costs you.',
  steps: [
    {
      id: 'a-copy',
      heading: 'A copy, not the truth',
      explanation:
        'A **cache** is a fast, temporary storage layer that holds copies of frequently used data.\n\nThe database stays the **source of truth**. The cache is a disposable copy, and the application decides when to read it, write it or throw it away.',
      callout: {
        kind: 'key-idea',
        text: 'Every caching term answers one of three questions: who reads and writes the cache, what gets removed when it fills up, and how stale data is prevented.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hit',
      heading: 'Fetch once, serve many',
      explanation:
        'If 10,000 users request `GET /api/products/123`, you don’t need 10,000 identical database queries. Fetch it once, keep a copy, and serve the rest from memory.\n\nA **cache hit** is when the data is already in the cache, so no database call is made.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'miss',
      heading: 'A miss goes to the source',
      explanation:
        'A **cache miss** is when the data isn’t there. The app goes to the database and usually stores the result, so the next request is a hit.\n\nThat makes the first request for each key slow, unless the cache was warmed beforehand.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hit-ratio',
      heading: 'Hit ratio',
      explanation:
        '**Hit ratio** = hits ÷ total lookups. 80,000 hits out of 100,000 lookups is 80%.\n\nA high hit ratio is good, but it doesn’t prove the cache is correct.',
      callout: {
        kind: 'watch-out',
        text: 'A cache serving stale data can still have a 99% hit ratio.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'layers',
      heading: 'Caching happens at every layer',
      explanation:
        'Not just in Redis. The **browser** caches images, CSS, JS and some API responses. A **CDN** such as CloudFront caches static assets at edge locations. **Caffeine** keeps hot objects in the JVM heap (L1), and **Redis or Valkey** shares data across app instances (L2).\n\nFurther down, the database’s **buffer pool** caches pages and indexes, Hibernate’s **second-level cache** caches entities, the OS **page cache** keeps disk blocks in RAM, and the CPU has its L1/L2/L3 caches.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'costs',
      heading: 'What it buys, and what it costs',
      explanation:
        '**Buys:** lower latency, less database load, more throughput and lower infrastructure cost.\n\n**Costs:** staleness, invalidation logic, more infrastructure and new failure modes.',
      callout: {
        kind: 'key-idea',
        text: 'Every caching decision trades between these. In an interview, name both sides.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'fundamentals-hit-ratio',
      prompt: 'A cache served 45,000 hits out of 50,000 lookups. What is its hit ratio?',
      options: ['90%', '10%', '45%', '111%'],
      answer: '90%',
      explanation: 'Hit ratio = hits ÷ total lookups = 45,000 ÷ 50,000 = 90%.',
      stepId: 'hit-ratio',
    },
    {
      id: 'fundamentals-high-ratio-correct',
      prompt: 'Your cache has a 99% hit ratio. What does that tell you about correctness?',
      options: [
        'Nothing: a cache serving stale data can still have a 99% hit ratio',
        'The cached data is 99% up to date',
        'Only 1% of responses can be stale',
        'The cache is strongly consistent with the database',
      ],
      answer: 'Nothing: a cache serving stale data can still have a 99% hit ratio',
      explanation: 'Hit ratio only counts how often a copy was found, not whether the copy still matches the database.',
      stepId: 'hit-ratio',
    },
    {
      id: 'fundamentals-miss',
      prompt: 'What usually happens on a cache miss?',
      options: [
        'The app reads from the database and stores the result in the cache',
        'The request fails and the client retries',
        'The cache returns an empty value',
        'The database pushes the value into the cache on its own',
      ],
      answer: 'The app reads from the database and stores the result in the cache',
      explanation: 'A miss means the copy isn’t there, so the app goes to the source and usually populates the cache for next time.',
      stepId: 'miss',
    },
    {
      id: 'fundamentals-source-of-truth',
      prompt: 'In a typical Redis + PostgreSQL setup, which one is the source of truth?',
      options: ['PostgreSQL', 'Redis', 'Whichever was written last', 'Both equally'],
      answer: 'PostgreSQL',
      explanation: 'The database stays the source of truth. The cache is a disposable copy that the app can throw away.',
      stepId: 'a-copy',
    },
    {
      id: 'fundamentals-page-cache',
      prompt: 'Which layer keeps disk blocks in RAM?',
      options: ['The operating system’s page cache', 'The CDN', 'The browser’s HTTP cache', 'Hibernate’s second-level cache'],
      answer: 'The operating system’s page cache',
      explanation: 'The OS page cache holds disk blocks in RAM. The browser and CDN cache HTTP responses, and Hibernate caches entities.',
      stepId: 'layers',
    },
    {
      id: 'fundamentals-l1',
      prompt: 'Caffeine, keeping hot objects in the JVM heap, is an example of which layer?',
      options: [
        'An application-level (L1) cache',
        'A distributed (L2) cache',
        'A CDN edge cache',
        'A database buffer pool',
      ],
      answer: 'An application-level (L1) cache',
      explanation: 'Caffeine lives inside each app instance (L1). Redis or Valkey is the shared, distributed L2.',
      stepId: 'layers',
    },
    {
      id: 'fundamentals-costs',
      prompt: 'Which of these is a cost of adding a cache?',
      options: ['Staleness and invalidation logic', 'Higher database load', 'Higher read latency', 'Lower throughput'],
      answer: 'Staleness and invalidation logic',
      explanation: 'A cache lowers latency and database load, but brings staleness, invalidation logic, more infrastructure and new failure modes.',
      stepId: 'costs',
    },
  ],
}
