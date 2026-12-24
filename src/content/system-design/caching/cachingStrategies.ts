import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 2 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App' }
const cache = (holds?: string, sub = 'Redis'): FlowNode => ({ id: 'cache', name: 'Cache', sub, holds, tone: 'blue' })
const db = (holds?: string): FlowNode => ({ id: 'db', name: 'Database', sub: 'PostgreSQL', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'cache-aside': {
    title: 'Cache-aside',
    nodes: [app, cache('empty'), db('v1')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get: miss', tone: 'rose' },
      { from: 'app', to: 'db', label: 'query' },
      { from: 'app', to: 'cache', label: 'set, TTL 10m' },
    ],
    caption: 'The app owns the miss: it checks, goes to the database, then populates.',
  },
  'read-through': {
    title: 'Read-through',
    nodes: [app, cache('empty', 'with a loader'), db('v1')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get' },
      { from: 'cache', to: 'db', label: 'loader: query' },
      { from: 'cache', to: 'app', label: 'value' },
    ],
    caption: 'The app only ever asks the cache. The cache’s loader handles the miss.',
  },
  'refresh-ahead': {
    title: 'Refresh-ahead',
    nodes: [app, cache('v1', 'TTL nearly up'), db('v1')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get: hit' },
      { from: 'cache', to: 'db', label: 'reload early', later: true },
    ],
    caption: 'A popular entry is reloaded before it expires, so nobody hits the expiry miss.',
  },
  'write-through': {
    title: 'Write-through',
    nodes: [app, cache('v2', 'cache layer'), db('v2')],
    arrows: [
      { from: 'app', to: 'cache', label: 'write v2' },
      { from: 'cache', to: 'db', label: 'write v2 (sync)' },
      { from: 'cache', to: 'app', label: 'ok' },
    ],
    caption: 'The write is acknowledged only after the database has it too.',
  },
  'write-around': {
    title: 'Write-around',
    nodes: [app, cache('empty'), db('v2')],
    arrows: [
      { from: 'app', to: 'db', label: 'write v2' },
      { from: 'app', to: 'cache', label: 'evict old copy', tone: 'orange' },
    ],
    caption: 'Writes skip the cache. The next read fills it.',
  },
  'write-back': {
    title: 'Write-back',
    nodes: [app, cache('v2'), db('v1')],
    arrows: [
      { from: 'app', to: 'cache', label: 'write v2' },
      { from: 'cache', to: 'app', label: 'ack' },
      { from: 'cache', to: 'db', label: 'flush batch', later: true, tone: 'orange' },
    ],
    caption: 'Acknowledged before the database has it. Until the flush, only the cache knows.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'three-answers': {
    title: 'Three answers',
    items: [
      { id: 'miss', name: 'Who loads on a miss?', detail: 'The app, or the cache itself', holds: '1', tone: 'blue' },
      { id: 'write', name: 'Where does a write go?', detail: 'The cache, the database, or both', holds: '2', tone: 'orange' },
      { id: 'when', name: 'When is the DB updated?', detail: 'In the request, or later', holds: '3', tone: 'violet' },
    ],
    caption: 'Answer these three and you’ve named the strategy. Different data in one app can answer differently.',
  },
  'in-practice': {
    title: 'What apps actually do',
    items: [
      { id: 'aside', name: 'Cache-aside', detail: 'Catalogues, profiles, most CRUD reads', mark: 'MOST', tone: 'green', markTone: 'green' },
      { id: 'read', name: 'Read-through', detail: 'Centralises the loading logic', tone: 'green' },
      { id: 'write-through', name: 'Write-through', detail: 'Read-after-write freshness', tone: 'blue' },
      { id: 'around', name: 'Write-around', detail: 'Write-heavy, rarely read data', tone: 'blue' },
      { id: 'back', name: 'Write-back', detail: 'Metrics, counters, analytics', mark: 'SPECIALIST', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Most Spring apps: cache-aside or read-through for reads, plus evict-on-write.',
  },
})

export const cachingStrategies: TechnicalTopic = {
  kind: 'technical',
  id: 'caching-strategies',
  title: 'Caching Strategies',
  summary: 'Cache-aside, read-through, refresh-ahead, and the three ways to write.',
  steps: [
    {
      id: 'three-answers',
      heading: 'Three answers define a strategy',
      explanation:
        'Don’t memorise six definitions. Every strategy is defined by three answers: **who handles a read miss**, **where a write goes**, and **when the database gets updated**.\n\nDifferent data in the same app can use different strategies.',
      callout: {
        kind: 'key-idea',
        text: 'In the visuals that follow, solid arrows happen in the request and dashed ones happen separately or later.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cache-aside',
      heading: 'Cache-aside (lazy loading)',
      explanation:
        'The **application** checks the cache, queries the database on a miss, then stores the result.\n\nIt’s the most common pattern, and the default in most Spring apps.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cache-aside-code',
      heading: 'Cache-aside by hand',
      explanation:
        'This is what you write yourself with `RedisTemplate`.\n\n**Pros:** simple, only caches what’s actually requested, and if Redis goes down you can fall back to the database. **Cons:** the first request is slow, invalidation is your job, and many simultaneous misses can cause a stampede.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public Product getProduct(Long id) {
    String key = "product:" + id;
    Product cached = redis.opsForValue().get(key);      // 1. check cache
    if (cached != null) return cached;                  //    hit
    Product p = repository.findById(id).orElseThrow();  // 2. miss -> DB
    redis.opsForValue().set(key, p, Duration.ofMinutes(10)); // 3. populate
    return p;
}`,
      },
    },
    {
      id: 'read-through',
      heading: 'Read-through',
      explanation:
        'The app asks **only the cache**. On a miss, the cache’s configured **loader** fetches from the database and fills itself.\n\nRedis can’t query PostgreSQL on its own, so the loader lives in a library: a Caffeine `LoadingCache`, or Spring’s `@Cacheable`, which behaves like read-through from the caller’s point of view.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'refresh-ahead',
      heading: 'Refresh-ahead',
      explanation:
        'The cache reloads a popular entry **before** its TTL runs out, so users never hit the expiry miss. Caffeine’s `refreshAfterWrite` does this.\n\nIt suits hot keys with predictable access.',
      callout: {
        kind: 'watch-out',
        text: 'It wastes work refreshing entries nobody asks for again.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'write-through',
      heading: 'Write-through',
      explanation:
        'Writes go through the cache layer, which writes to the database **synchronously** and keeps its own copy.\n\nThe cache stays fresh after successful writes, but every write is slower.',
      callout: {
        kind: 'watch-out',
        text: 'Atomicity across two systems is still not guaranteed.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'write-around',
      heading: 'Write-around',
      explanation:
        'Writes go **straight to the database** and skip the cache. The next read fills the cache.\n\nThis avoids filling the cache with write-heavy, rarely read data such as logs and events.',
      callout: {
        kind: 'watch-out',
        text: 'If an old copy is already cached, you must evict it, or readers keep getting it.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'write-back',
      heading: 'Write-back (write-behind)',
      explanation:
        'Writes land in the cache and are **acknowledged immediately**. A background process updates the database **later**, often in batches.\n\nWrites are very fast, but anything not yet flushed is **lost if the cache dies**. It needs durable queues, retries and recovery.',
      callout: {
        kind: 'watch-out',
        text: 'Never use write-back for money. It suits metrics, counters and analytics.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'in-practice',
      heading: 'What most apps actually do',
      explanation:
        '**Cache-aside** suits catalogues, profiles and most CRUD reads. **Read-through** centralises the loading logic. **Write-through** gives read-after-write freshness. **Write-around** suits write-heavy, rarely read data. **Write-back** suits metrics, counters and analytics.\n\nIn practice, most Spring apps use cache-aside or read-through for reads, plus **evict-on-write**.',
      callout: {
        kind: 'key-idea',
        text: 'Write-back is a specialist tool. Reach for it only when write speed matters more than losing recent writes.',
      },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'strategies-cache-aside-miss',
      prompt: 'In cache-aside, who handles a read miss?',
      options: ['The cache’s loader', 'The application', 'A background refresher', 'The database'],
      answer: 'The application',
      explanation: 'In cache-aside the app checks the cache, queries the database on a miss, then stores the result itself.',
      stepId: 'cache-aside',
    },
    {
      id: 'strategies-read-through-miss',
      prompt: 'In read-through, who handles a read miss?',
      options: ['The cache’s configured loader', 'Nobody: the miss is returned as null', 'The database trigger', 'The application'],
      answer: 'The cache’s configured loader',
      explanation: 'The app asks only the cache. On a miss, the cache’s loader fetches from the database and fills the cache.',
      stepId: 'read-through',
    },
    {
      id: 'strategies-redis-loader',
      prompt: 'Why does read-through with Redis and PostgreSQL need a library such as Caffeine’s LoadingCache or Spring’s @Cacheable?',
      options: [
        'Redis can’t query PostgreSQL on its own, so the loader has to live somewhere',
        'Redis doesn’t support TTLs',
        'PostgreSQL can’t be read by more than one client',
        'Read-through only works with in-process caches',
      ],
      answer: 'Redis can’t query PostgreSQL on its own, so the loader has to live somewhere',
      explanation: 'Read-through needs a loader that fetches on a miss. Redis has no way to call PostgreSQL, so the loader lives in a library.',
      stepId: 'read-through',
    },
    {
      id: 'strategies-refresh-ahead-cost',
      prompt: 'What is the main downside of refresh-ahead?',
      options: [
        'It fills the cache with write-heavy data',
        'Users always hit the expiry miss',
        'Writes are lost if the cache dies',
        'It wastes work refreshing entries nobody asks for again',
      ],
      answer: 'It wastes work refreshing entries nobody asks for again',
      explanation: 'Refresh-ahead reloads entries before they expire. That helps hot keys, but is wasted on keys that won’t be read again.',
      stepId: 'refresh-ahead',
    },
    {
      id: 'strategies-write-through-trade',
      prompt: 'What do you trade with write-through?',
      options: [
        'Faster writes for a risk of losing unflushed data',
        'Fewer cache entries for more cache misses',
        'Guaranteed atomicity for higher memory use',
        'Slower writes for a cache that stays fresh after successful writes',
      ],
      answer: 'Slower writes for a cache that stays fresh after successful writes',
      explanation: 'The cache layer writes to the database synchronously, so every write is slower. Atomicity across the two is still not guaranteed.',
      stepId: 'write-through',
    },
    {
      id: 'strategies-write-around-evict',
      prompt: 'You use write-around, and an old copy of the record is already cached. What must you do on a write?',
      options: [
        'Evict the cached copy',
        'Write the new value to the cache first',
        'Nothing: the next read fills the cache',
        'Flush the database in a batch',
      ],
      answer: 'Evict the cached copy',
      explanation: 'Write-around skips the cache, so the old copy stays there and keeps being served unless you evict it.',
      stepId: 'write-around',
    },
    {
      id: 'strategies-write-back-risk',
      prompt: 'What is the risk of write-back (write-behind)?',
      options: [
        'The first read is always a miss',
        'Every write is slower',
        'Writes not yet flushed are lost if the cache dies',
        'The cache can’t hold counters',
      ],
      answer: 'Writes not yet flushed are lost if the cache dies',
      explanation: 'Writes are acknowledged from the cache and reach the database later, so anything still unflushed disappears with the cache.',
      stepId: 'write-back',
    },
    {
      id: 'strategies-logs',
      prompt: 'Which write strategy avoids filling the cache with write-heavy, rarely read data such as logs?',
      options: ['Write-back', 'Write-through', 'Refresh-ahead', 'Write-around'],
      answer: 'Write-around',
      explanation: 'Write-around sends writes straight to the database. Only data that is actually read ends up cached.',
      stepId: 'write-around',
    },
    {
      id: 'strategies-in-practice',
      prompt: 'What combination do most Spring apps use in practice?',
      options: [
        'No TTLs, only write-around',
        'Write-through with refresh-ahead on every key',
        'Write-back for everything',
        'Cache-aside or read-through for reads, plus evict-on-write',
      ],
      answer: 'Cache-aside or read-through for reads, plus evict-on-write',
      explanation: 'That pairing is simple and safe. Write-back is a specialist tool for metrics and counters.',
      stepId: 'in-practice',
    },
  ],
}
