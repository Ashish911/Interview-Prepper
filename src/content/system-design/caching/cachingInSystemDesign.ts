import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 10 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const frames: Record<string, FlowFrame> = {
  'right-question': {
    title: 'Layered caching',
    nodes: [
      { id: 'browser', name: 'Browser', sub: 'HTTP cache', tone: 'violet' },
      { id: 'cdn', name: 'CDN', sub: 'CloudFront', tone: 'orange' },
      { id: 'app', name: 'App · L1', sub: 'Caffeine', tone: 'blue' },
      { id: 'l2', name: 'L2', sub: 'ElastiCache', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'PostgreSQL', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'cdn', label: 'miss' },
      { from: 'cdn', to: 'app', label: 'miss' },
      { from: 'app', to: 'l2', label: 'L1 miss' },
      { from: 'app', to: 'db', label: 'L2 miss' },
    ],
    caption: 'Each layer absorbs what it can. The database only sees what missed everywhere above.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'what-to-cache': {
    title: 'What to cache',
    items: [
      { id: 'often', name: 'Read often', mark: 'AND', tone: 'green' },
      { id: 'expensive', name: 'Expensive to fetch', mark: 'AND', tone: 'green' },
      { id: 'stale', name: 'Tolerates staleness', mark: 'CACHE IT', tone: 'green', markTone: 'green' },
      { id: 'assets', name: 'Thumbnails, videos', detail: 'Immutable, versioned URLs', mark: 'CDN', tone: 'violet', markTone: 'violet' },
      { id: 'catalogue', name: 'Course catalogue', detail: 'Caffeine 1–5 min + Redis 30 min', mark: 'L1 + L2', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'A learning platform with 1M users and 10k courses: each kind of data gets the layer that fits it.',
  },
  'per-kind-of-data': {
    title: 'Per kind of data',
    items: [
      { id: 'profile', name: 'Student profile', detail: 'Cache-aside, evicted after commit', mark: 'FRESH', tone: 'blue', markTone: 'blue' },
      { id: 'count', name: 'Enrolment count', detail: 'Redis INCR, flushed periodically', mark: 'WRITE-BACK', tone: 'orange', markTone: 'orange' },
      { id: 'progress', name: 'Learning progress', detail: 'Write the DB, cache reads briefly', mark: 'ACCURATE', tone: 'green', markTone: 'green' },
      { id: 'payment', name: 'Payment status', detail: 'Always read the source of truth', mark: 'NO CACHE', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Saying what you won’t cache, and why, is as strong a signal as what you will.',
  },
  aws: {
    title: 'Mapping to AWS',
    items: [
      { id: 'edge', name: 'Edge, static assets', detail: 'CloudFront with an S3 origin', tone: 'violet' },
      { id: 'api', name: 'API responses', detail: 'API Gateway stage cache, or CloudFront', tone: 'blue' },
      { id: 'distributed', name: 'Distributed cache', detail: 'ElastiCache, or ElastiCache Serverless', tone: 'green' },
      { id: 'durable', name: 'Durable Redis store', detail: 'MemoryDB', tone: 'orange' },
      { id: 'dax', name: 'DynamoDB reads', detail: 'DAX', tone: 'orange' },
      { id: 'replicas', name: 'Relational reads', detail: 'Read replicas: not a cache, an option', tone: 'paper' },
    ],
    caption: 'Every layer of the caching story has a managed service on AWS.',
  },
  monitor: {
    title: 'What to watch',
    items: [
      { id: 'hit', name: 'Hit ratio', detail: 'Per cache', tone: 'green' },
      { id: 'latency', name: 'p95 / p99', detail: 'With and without a hit', tone: 'blue' },
      { id: 'evictions', name: 'Eviction rate', detail: 'And memory usage', tone: 'orange' },
      { id: 'db', name: 'Database QPS', detail: 'What the cache is saving you', tone: 'violet' },
      { id: 'cpu', name: 'Busiest node’s CPU', detail: 'Spots hot keys', tone: 'rose' },
    ],
    caption: 'In Spring, Micrometer exposes cache metrics through Actuator.',
  },
})

const compare = compareVisual({
  'l1-l2': {
    title: 'L1 and L2',
    sides: [{ name: 'L1 Caffeine', holds: 'heap', tone: 'blue' }, { name: 'L2 Redis', holds: 'net', tone: 'green' }],
    rows: [
      { id: 'speed', label: 'Read cost', values: ['Nanoseconds, no hop', '~0.5–1 ms round trip'], win: 0 },
      { id: 'shared', label: 'Shared', values: ['No: a copy each, drifts', 'Across all instances'], win: 1 },
      { id: 'restart', label: 'App restart', values: ['Lost', 'Survives'], win: 1 },
      { id: 'limit', label: 'Limited by', values: ['Heap size', 'One more thing to run'] },
    ],
    caption: 'Keep L1 TTLs short, so drift between instances stays small.',
  },
})

const stack = stackVisual({
  'interview-answer': {
    title: 'Cache in layers',
    layers: [
      { id: 'db', name: 'Database', note: 'Payments, enrolments: always read it', tone: 'paper' },
      { id: 'redis', name: 'Redis L2', note: 'ElastiCache; TTL + jitter', tone: 'green' },
      { id: 'caffeine', name: 'Caffeine L1', note: 'Short TTL; sync = true for hot keys', tone: 'blue' },
      { id: 'cdn', name: 'CloudFront', note: 'Static assets, versioned URLs', tone: 'violet' },
    ],
    caption: 'Evict after commit, cache negatives, fall back behind a circuit breaker, and tune by hit ratio.',
  },
})

export const cachingInSystemDesign: TechnicalTopic = {
  kind: 'technical',
  id: 'caching-in-system-design',
  title: 'Caching in System Design',
  summary: 'Layering caches, choosing per kind of data, mapping to AWS, and the interview answer.',
  steps: [
    {
      id: 'right-question',
      heading: 'The right question',
      explanation:
        'In a design interview, caching is **layered**, and each kind of data gets its own strategy and TTL based on how fresh it has to be.\n\nThe question is never “should we use Redis?” but “what can be stale, and for how long?”',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'what-to-cache',
      heading: 'What to cache',
      explanation:
        'Cache data that is **read often**, **expensive to fetch**, and **tolerant of some staleness**.\n\nTake a learning platform with 1M users and 10k courses. Course thumbnails and videos are read very often and rarely change: serve them from a **CDN** with `immutable`, versioned URLs. The catalogue is read a lot and minutes of staleness is fine: **Caffeine L1 (1–5 min) plus Redis L2 (30 min)**, evicted on update.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'per-kind-of-data',
      heading: 'One approach per kind of data',
      explanation:
        '**Student profile** must be fresh after edits: Redis cache-aside, evicted after commit. **Enrolment count** can be approximate: a Redis `INCR` counter flushed to the database periodically (write-back). **Learning progress** must be accurate: write to the database, cache reads briefly, evict on write.\n\n**Payment status** must be exact, so **don’t cache it**: read the source of truth.',
      callout: {
        kind: 'key-idea',
        text: 'Saying what you won’t cache, and why, is as strong a signal as what you will.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'l1-l2',
      heading: 'L1 and L2',
      explanation:
        '**L1 (local, e.g. Caffeine):** nanosecond reads with no network hop. But each instance holds its own copy, which can drift, and it’s limited by heap size. Keep its TTLs short.\n\n**L2 (distributed, e.g. Redis):** shared across instances and survives app restarts. It costs a network round trip (about 0.5–1 ms) and is one more thing to run.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'aws',
      heading: 'Mapping to AWS',
      explanation:
        '**Edge and static assets:** CloudFront, with an S3 origin. **API responses:** an API Gateway stage cache, or CloudFront in front of the API. **Distributed cache:** ElastiCache (Valkey, Redis OSS or Memcached), or ElastiCache Serverless.\n\n**Durable Redis-compatible primary store:** MemoryDB. **DynamoDB read cache:** DAX. **Relational read scaling:** RDS or Aurora read replicas, which aren’t a cache, but are often the alternative.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'monitor',
      heading: 'What to monitor',
      explanation:
        'Track the **hit ratio** per cache, p95/p99 latency with and without a hit, the **eviction rate**, memory usage, database queries per second, and Redis CPU on the busiest node, to spot hot keys.\n\nIn Spring, Micrometer exposes cache metrics through Actuator.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'interview-answer',
      heading: 'The answer, out loud',
      explanation:
        '“How would you add caching to a high-traffic learning platform?”\n\n“I’d cache in layers, depending on how fresh each kind of data needs to be. Static assets go through CloudFront with long-lived versioned URLs. For catalogue and course data, I’d use cache-aside with a short Caffeine L1 and Redis L2 on ElastiCache. Each cache gets a TTL with jitter as a safety net, plus eviction after the transaction commits so updates show quickly. For hot keys I’d use `sync = true` or a distributed lock to stop stampedes, and negative caching against penetration. Redis failures fall back to the database behind a circuit breaker. Payments and enrolment confirmations always read the database. I’d watch the hit ratio, eviction rate and database load to tune the TTLs.”',
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'design-what-to-cache',
      prompt: 'Which data is the best candidate for caching?',
      options: [
        'Read often, expensive to fetch, and tolerant of some staleness',
        'Written often and read rarely',
        'Anything that must be exactly up to date',
        'Data that is cheap to fetch from the database',
      ],
      answer: 'Read often, expensive to fetch, and tolerant of some staleness',
      explanation: 'Those three together are where a cache pays for its staleness and complexity.',
      stepId: 'what-to-cache',
    },
    {
      id: 'design-payments',
      prompt: 'How should a learning platform cache payment status?',
      options: [
        'It shouldn’t: payment status must be exact, so read the source of truth',
        'Redis cache-aside with a 30-minute TTL',
        'Write-back through a Redis counter',
        'CDN with immutable URLs',
      ],
      answer: 'It shouldn’t: payment status must be exact, so read the source of truth',
      explanation: 'Payments and enrolment confirmations always read the database.',
      stepId: 'per-kind-of-data',
    },
    {
      id: 'design-enrolment-count',
      prompt: 'An enrolment count is read constantly but only needs to be approximately right. What fits?',
      options: [
        'A Redis INCR counter flushed to the database periodically',
        'Read it from the database on every request',
        'Never cache it',
        'Serve it from the CDN with immutable',
      ],
      answer: 'A Redis INCR counter flushed to the database periodically',
      explanation: 'This is write-back: fast and atomic in Redis, with occasional flushes. Fine because approximate is acceptable.',
      stepId: 'per-kind-of-data',
    },
    {
      id: 'design-l1-drawback',
      prompt: 'What is the main drawback of a local L1 cache such as Caffeine?',
      options: [
        'Each instance holds its own copy, which can drift, and it’s limited by heap size',
        'Every read needs a network round trip',
        'It doesn’t survive a Redis restart',
        'It can’t have a TTL',
      ],
      answer: 'Each instance holds its own copy, which can drift, and it’s limited by heap size',
      explanation: 'L1 is nanoseconds with no network hop, but copies drift between instances, so keep L1 TTLs short.',
      stepId: 'l1-l2',
    },
    {
      id: 'design-dax',
      prompt: 'Which AWS service is a read cache for DynamoDB?',
      options: ['DAX', 'MemoryDB', 'CloudFront', 'Aurora read replicas'],
      answer: 'DAX',
      explanation: 'DAX (DynamoDB Accelerator) caches DynamoDB reads. MemoryDB is a durable Redis-compatible primary store.',
      stepId: 'aws',
    },
    {
      id: 'design-memorydb',
      prompt: 'You need a durable, Redis-compatible primary store on AWS rather than a cache. Which service fits?',
      options: ['MemoryDB', 'ElastiCache Serverless', 'DAX', 'API Gateway stage cache'],
      answer: 'MemoryDB',
      explanation: 'ElastiCache is the distributed cache. MemoryDB is the durable Redis-compatible primary store.',
      stepId: 'aws',
    },
    {
      id: 'design-hot-key-metric',
      prompt: 'Which metric helps you spot a hot key?',
      options: [
        'Redis CPU on the busiest node',
        'Total number of keys',
        'Average TTL across keys',
        'Number of app instances',
      ],
      answer: 'Redis CPU on the busiest node',
      explanation: 'A hot key overloads the one node that holds it, so that node’s CPU stands out from the rest.',
      stepId: 'monitor',
    },
  ],
}
