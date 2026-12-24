import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 5 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const requests = (sub: string): FlowNode => ({ id: 'app', name: 'Requests', sub, tone: 'violet' })
const cache = (holds: string): FlowNode => ({ id: 'cache', name: 'Cache', sub: 'Redis', holds, tone: 'blue' })
const db = (holds?: string): FlowNode => ({ id: 'db', name: 'Database', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  stampede: {
    title: 'Cache stampede',
    nodes: [requests('500 at once'), cache('expired'), db('500 q')],
    arrows: [
      { from: 'app', to: 'cache', label: '500 × get: miss', tone: 'rose' },
      { from: 'app', to: 'db', label: '500 × rebuild', tone: 'rose' },
    ],
    caption: 'A hot key expired, and every request rebuilds it at the same moment.',
  },
  coalescing: {
    title: 'Request coalescing',
    nodes: [requests('500 at once'), cache('course'), db('1 q')],
    arrows: [
      { from: 'app', to: 'cache', label: '500 × get: miss' },
      { from: 'app', to: 'db', label: '1 rebuild', tone: 'green' },
      { from: 'app', to: 'cache', label: 'set; 499 reuse it' },
    ],
    caption: 'One request rebuilds the value. The other 499 wait for its result.',
  },
  'stale-while-revalidate': {
    title: 'Stale-while-revalidate',
    nodes: [requests('hot key'), cache('v1'), db('v2')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get: stale v1' },
      { from: 'app', to: 'db', label: 'refresh', later: true },
      { from: 'app', to: 'cache', label: 'set v2', later: true },
    ],
    caption: 'The old value is served at once, and refreshed in the background.',
  },
  penetration: {
    title: 'Cache penetration',
    nodes: [requests('bots, bad ids'), cache('miss'), db('none')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get id 999999: miss', tone: 'rose' },
      { from: 'app', to: 'db', label: 'query: not found', tone: 'rose' },
    ],
    caption: 'Nothing is ever cached for an id that doesn’t exist, so every request reaches the database.',
  },
  'penetration-fixes': {
    title: 'Bloom filter',
    nodes: [requests('bots, bad ids'), { id: 'bloom', name: 'Bloom filter', sub: 'might exist?', tone: 'orange' }, cache('miss'), db()],
    arrows: [
      { from: 'app', to: 'bloom', label: 'id 999999?' },
      { from: 'bloom', to: 'app', label: 'definitely not', tone: 'green' },
    ],
    caption: 'The filter answers “definitely not”, so the cache and database are never asked.',
  },
  'hot-key': {
    title: 'Hot key',
    nodes: [
      { id: 'app', name: 'Requests', sub: 'flash sale', tone: 'violet' },
      { id: 'node-a', name: 'Node A', sub: 'course:101', holds: 'hot', tone: 'rose' },
      { id: 'node-b', name: 'Node B', holds: 'idle', tone: 'blue' },
      { id: 'node-c', name: 'Node C', holds: 'idle', tone: 'blue' },
    ],
    arrows: [{ from: 'app', to: 'node-a', label: 'most reads: course:101', tone: 'rose' }],
    caption: 'One key gets a huge share of traffic, and the one Redis node holding it overloads.',
  },
  'hot-key-fixes': {
    title: 'Key replicas',
    nodes: [
      { id: 'app', name: 'Requests', sub: 'L1 in front', holds: 'L1', tone: 'violet' },
      { id: 'node-a', name: 'Node A', sub: 'course:101#1', tone: 'blue' },
      { id: 'node-b', name: 'Node B', sub: 'course:101#2', tone: 'blue' },
      { id: 'node-c', name: 'Node C', sub: 'course:101#3', tone: 'blue' },
    ],
    arrows: [
      { from: 'app', to: 'node-a', label: 'get #1' },
      { from: 'app', to: 'node-b', label: 'get #2' },
      { from: 'app', to: 'node-c', label: 'get #3' },
    ],
    caption: 'Copies under different keys spread the reads, and a local L1 absorbs most of them.',
  },
  'cold-start': {
    title: 'Cache warming',
    nodes: [{ id: 'job', name: 'Warm-up job', sub: 'before traffic', tone: 'orange' }, cache('top 100'), db('courses')],
    arrows: [
      { from: 'job', to: 'db', label: 'load popular data' },
      { from: 'job', to: 'cache', label: 'preload' },
    ],
    caption: 'After a deploy or restart, popular data is loaded before users arrive.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'same-ending': {
    title: 'Same ending',
    items: [
      { id: 'stampede', name: 'Stampede', detail: 'One hot key expires', mark: 'DB FLOOD', tone: 'rose', markTone: 'rose' },
      { id: 'avalanche', name: 'Avalanche', detail: 'Many keys expire at once', mark: 'DB FLOOD', tone: 'rose', markTone: 'rose' },
      { id: 'penetration', name: 'Penetration', detail: 'Keys that don’t exist always miss', mark: 'DB FLOOD', tone: 'rose', markTone: 'rose' },
      { id: 'hot', name: 'Hot key', detail: 'One key outgrows one node', mark: 'DB FLOOD', tone: 'rose', markTone: 'rose' },
      { id: 'cold', name: 'Cold start', detail: 'An empty cache meets full traffic', mark: 'DB FLOOD', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Every one floods the database, from a different trigger. Name the trigger, then its fix.',
  },
})

const timeline = timelineVisual({
  'thundering-herd': {
    title: 'Thundering herd',
    events: [
      { id: 'event', at: 0.04, label: 'one event', tone: 'orange' },
      { id: 'wake', at: 0.16, label: 'all wake', detail: 'together', tone: 'rose' },
      { id: 'a', at: 0.45, label: 'retry A', tone: 'green' },
      { id: 'b', at: 0.66, label: 'retry B', tone: 'green' },
      { id: 'c', at: 0.9, label: 'retry C', tone: 'green' },
    ],
    ranges: [{ id: 'jitter', from: 0.4, to: 0.95, label: 'jittered retries', tone: 'green' }],
    caption: 'Many waiters wake for the same event. Coalesce them, and jitter retries so they spread out.',
  },
})

export const cacheFailureModes: TechnicalTopic = {
  kind: 'technical',
  id: 'cache-failure-modes',
  title: 'Cache Failure Modes',
  summary: 'Stampede, avalanche, penetration, hot keys and cold starts, and their fixes.',
  steps: [
    {
      id: 'same-ending',
      heading: 'Same ending, different causes',
      explanation:
        'These are the “buzzword” failure modes. Each one ends with the **database getting flooded**, but the causes differ, and so do the fixes.\n\nIn an interview, name the trigger first, then the fix that targets it.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stampede',
      heading: 'Cache stampede (dog-piling)',
      explanation:
        'Many requests miss the **same** key at once, and all of them rebuild it.\n\nThe trigger is a hot key expiring or being evicted.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'coalescing',
      heading: 'Fix: request coalescing',
      explanation:
        '**Single-flight:** the first miss rebuilds the value while the other requests wait for that result.\n\nIn Spring this is `@Cacheable(sync = true)`, which applies within one JVM. Across instances you need a distributed lock, for example Redis `SET key val NX PX 5000`, or Redisson.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'stale-while-revalidate',
      heading: 'Fix: refresh before anyone waits',
      explanation:
        '**Stale-while-revalidate:** serve the old value immediately and refresh it in the background.\n\n**Probabilistic early expiration (XFetch):** each request has a small chance of refreshing the entry before it expires, and that chance grows as expiry gets closer. Refreshes spread out, so no single moment produces a herd.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'thundering-herd',
      heading: 'Thundering herd',
      explanation:
        'The general term: many waiting processes wake for the **same event**. A cache stampede is the caching example of it.\n\nFixes: coalescing, and jittered retries so the waiters don’t all try again together.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'avalanche',
      heading: 'Cache avalanche',
      explanation:
        '**Many different keys** expire together, or the whole cache goes down. Triggers: the same TTL set in one batch, a Redis restart, a deploy.\n\nFixes: **TTL jitter**, warming, highly available Redis, and a circuit breaker or rate limit in front of the database.',
      callout: {
        kind: 'key-idea',
        text: 'Jitter adds randomness to each TTL, so keys cached together don’t expire together.',
      },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// 30 minutes, plus a random 1 to 5 minutes
Duration ttl = Duration.ofMinutes(30)
    .plusSeconds(ThreadLocalRandom.current().nextLong(60, 300));

redis.opsForValue().set(key, course, ttl);`,
      },
    },
    {
      id: 'penetration',
      heading: 'Cache penetration',
      explanation:
        'Requests for data that **doesn’t exist** always miss, because there’s nothing to cache.\n\nTriggers: bad ids, bots, enumeration attacks.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'penetration-fixes',
      heading: 'Fix: remember what isn’t there',
      explanation:
        '**Negative caching:** cache `NOT_FOUND` with a **short** TTL (30–60 s), because the record might be created later.\n\n**Bloom filter:** a compact, probabilistic check of whether an id **might** exist. It can give false positives but never false negatives, and a standard Bloom filter can’t delete items. Add **input validation** too.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hot-key',
      heading: 'Hot key',
      explanation:
        'One key gets a huge share of traffic and overloads a single Redis node.\n\nTriggers: a viral item, a celebrity post, a flash sale.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hot-key-fixes',
      heading: 'Fix: spread the hot key',
      explanation:
        'Put a **local L1 cache** in front, so most reads never leave the app. Keep **key replicas** (`course:101#1` to `#N`) and read a random one. Or add **read replicas**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cold-start',
      heading: 'Cold start',
      explanation:
        'The cache is empty after a deploy, a restart, a failover or a new region, so every request misses at once.\n\nThe fix is **cache warming**: preload popular data (the homepage, top courses, reference data) before traffic arrives.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'failure-stampede',
      prompt: 'A hot product key expires and hundreds of requests all rebuild it from the database at once. What is this called?',
      options: ['Cache stampede', 'Cache avalanche', 'Cache penetration', 'Cold start'],
      answer: 'Cache stampede',
      explanation: 'A stampede is many requests missing the same key at once. An avalanche is many different keys, or the whole cache.',
      stepId: 'stampede',
    },
    {
      id: 'failure-avalanche',
      prompt: 'You cached 1,000 courses in one batch with the same 30-minute TTL. Thirty minutes later the database is flooded. What is the fix?',
      options: [
        'Cache NOT_FOUND results',
        'Add a Bloom filter',
        'Use @Cacheable(sync = true)',
        'Add jitter to the TTLs so they expire at different times',
      ],
      answer: 'Add jitter to the TTLs so they expire at different times',
      explanation: 'This is an avalanche: many keys expiring together. Random jitter spreads the expiries out.',
      stepId: 'avalanche',
    },
    {
      id: 'failure-penetration',
      prompt: 'Bots request random product ids that don’t exist, and every request hits the database. Which fix targets this?',
      options: [
        'Negative caching or a Bloom filter',
        'Cache warming',
        'TTL jitter',
        'Key replicas',
      ],
      answer: 'Negative caching or a Bloom filter',
      explanation: 'This is penetration. Cache NOT_FOUND briefly, or check a Bloom filter before going to the database.',
      stepId: 'penetration-fixes',
    },
    {
      id: 'failure-negative-ttl',
      prompt: 'Why should a negative cache entry (NOT_FOUND) have a short TTL?',
      options: [
        'Short TTLs use less memory',
        'Redis can’t store empty values for long',
        'The record might be created later',
        'Bloom filters require it',
      ],
      answer: 'The record might be created later',
      explanation: 'A long-lived NOT_FOUND would hide a record created after it was cached. 30–60 seconds is typical.',
      stepId: 'penetration-fixes',
    },
    {
      id: 'failure-bloom',
      prompt: 'What can a standard Bloom filter tell you?',
      options: [
        'The exact value stored for an id',
        'An id definitely exists, or might not: false negatives, never false positives',
        'An id might exist, or definitely doesn’t: false positives, never false negatives',
        'How many times an id was requested',
      ],
      answer: 'An id might exist, or definitely doesn’t: false positives, never false negatives',
      explanation: 'A Bloom filter is a compact probabilistic check. A “no” is certain. A standard one also can’t delete items.',
      stepId: 'penetration-fixes',
    },
    {
      id: 'failure-sync-scope',
      prompt: 'Your service runs on four instances. Does @Cacheable(sync = true) stop a stampede across all of them?',
      options: [
        'No: it applies within one JVM; across instances you need a distributed lock',
        'No: sync = true has no effect on stampedes',
        'Yes, but only with Caffeine',
        'Yes: Spring coordinates through Redis automatically',
      ],
      answer: 'No: it applies within one JVM; across instances you need a distributed lock',
      explanation: 'sync = true lets one thread per key per JVM load the value. Across instances, use something like Redis SET NX PX or Redisson.',
      stepId: 'coalescing',
    },
    {
      id: 'failure-hot-key',
      prompt: 'A celebrity post makes one Redis key overload a single node. Which fix spreads the load?',
      options: [
        'Key replicas such as course:101#1 to #N, plus a local L1 cache',
        'TTL jitter',
        'Negative caching',
        'A longer TTL on the key',
      ],
      answer: 'Key replicas such as course:101#1 to #N, plus a local L1 cache',
      explanation: 'Copies under different keys land on different nodes, and an L1 cache stops most reads from reaching Redis at all.',
      stepId: 'hot-key-fixes',
    },
    {
      id: 'failure-herd',
      prompt: 'How does a thundering herd relate to a cache stampede?',
      options: [
        'A stampede involves many keys, a herd only one',
        'A herd is the general problem of many waiters waking for one event; a stampede is the caching example',
        'A herd only happens when Redis is down',
        'They are unrelated',
      ],
      answer: 'A herd is the general problem of many waiters waking for one event; a stampede is the caching example',
      explanation: 'Both are fixed by making one party do the work while the others wait, plus jittered retries.',
      stepId: 'thundering-herd',
    },
    {
      id: 'failure-cold-start',
      prompt: 'After every deploy, the first few minutes of traffic hammer the database. What is the fix?',
      options: ['Negative caching', 'Write-back', 'A Bloom filter', 'Cache warming: preload popular data before traffic arrives'],
      answer: 'Cache warming: preload popular data before traffic arrives',
      explanation: 'The cache starts empty after a deploy or restart. Warming fills it with the homepage, top courses and reference data first.',
      stepId: 'cold-start',
    },
  ],
}
