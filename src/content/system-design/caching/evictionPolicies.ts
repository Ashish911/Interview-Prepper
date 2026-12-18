import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheShelfVisual, type ShelfFrame } from '../../../visuals/CacheShelf'

/**
 * Built from docs/source/System Design/Caching/Eviction Policies.md (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const LRU_ENDS = ['most recent', 'least recent'] as const

const frames: Record<string, ShelfFrame> = {
  'memory-runs-out': {
    policy: 'Cache: 4 slots',
    slots: [{ key: 'A' }, { key: 'B' }, { key: 'C' }, { key: 'D' }],
    incoming: { key: 'E', meta: 'new' },
    caption: 'Every slot is taken and E needs one. Something has to go.',
  },
  'not-expiry': {
    policy: 'TTL expiry',
    slots: [{ key: 'A', meta: 'ttl 9m' }, { key: 'B', meta: 'ttl 2m' }, { key: 'D', meta: 'ttl 5m' }, null],
    leaving: { key: 'C', meta: 'ttl 0s', tone: 'muted', reason: 'expired' },
    caption: 'C expired with a slot still free. That’s expiry, not eviction.',
  },
  fifo: {
    policy: 'FIFO',
    ends: ['newest in', 'oldest in'],
    slots: [
      { key: 'E', meta: 'in #5', tone: 'orange' },
      { key: 'D', meta: 'in #4' },
      { key: 'C', meta: 'in #3' },
      { key: 'B', meta: 'in #2' },
    ],
    leaving: { key: 'A', meta: 'hits 900', reason: 'evicted: oldest' },
    caption: 'A was the most popular entry, but it arrived first, so FIFO evicts it.',
  },
  'lru-order': {
    policy: 'LRU',
    ends: LRU_ENDS,
    slots: [
      { key: 'A', meta: 'just now', tone: 'green' },
      { key: 'B', meta: '1 min ago' },
      { key: 'C', meta: '5 min ago' },
      { key: 'D', meta: '20 min ago', tone: 'rose' },
    ],
    caption: 'LRU ranks entries by last use. D, untouched longest, is next to go.',
  },
  'lru-hit': {
    policy: 'LRU',
    ends: LRU_ENDS,
    slots: [
      { key: 'C', meta: 'read: hit', tone: 'green' },
      { key: 'A', meta: '1 sec ago' },
      { key: 'B', meta: '1 min ago' },
      { key: 'D', meta: '20 min ago', tone: 'rose' },
    ],
    caption: 'Reading C moves it to the front. The rest slide back one place.',
  },
  'lru-evict': {
    policy: 'LRU',
    ends: LRU_ENDS,
    slots: [
      { key: 'E', meta: 'just added', tone: 'orange' },
      { key: 'C', meta: '5 sec ago' },
      { key: 'A', meta: '6 sec ago' },
      { key: 'B', meta: '1 min ago' },
    ],
    leaving: { key: 'D', meta: '20 min ago', reason: 'evicted: least recent' },
    caption: 'E goes in at the front. D falls off the tail.',
  },
  'lru-scan': {
    policy: 'LRU + scan',
    ends: LRU_ENDS,
    slots: [
      { key: 's4', meta: 'read once', tone: 'orange' },
      { key: 's3', meta: 'read once', tone: 'orange' },
      { key: 's2', meta: 'read once', tone: 'orange' },
      { key: 's1', meta: 'read once', tone: 'orange' },
    ],
    leaving: { key: 'E', meta: 'hot', reason: 'flushed by the scan' },
    caption: 'A batch job read s1 to s4 once each. Now the hot entries are gone.',
  },
  lfu: {
    policy: 'LFU',
    ends: ['most used', 'least used'],
    slots: [
      { key: 'A', meta: 'hits 100', tone: 'green' },
      { key: 'B', meta: 'hits 50' },
      { key: 'D', meta: 'hits 12' },
      { key: 'C', meta: 'hits 1', tone: 'rose' },
    ],
    incoming: { key: 'E', meta: 'new' },
    caption: 'LFU counts uses. C has the fewest hits, so C makes room for E.',
  },
  'lfu-stale': {
    policy: 'LFU, no decay',
    ends: ['most used', 'least used'],
    slots: [
      { key: 'X', meta: 'hits 900 · last week', tone: 'muted' },
      { key: 'A', meta: 'hits 100' },
      { key: 'B', meta: 'hits 50' },
      { key: 'E', meta: 'hits 1 · new', tone: 'rose' },
    ],
    incoming: { key: 'F', meta: 'new' },
    caption: 'Last week’s hit X squats on a slot, while new E is evicted first.',
  },
  'w-tinylfu': {
    policy: 'W-TinyLFU',
    ends: ['keep', 'victim'],
    slots: [
      { key: 'A', meta: '≈ 100', tone: 'green' },
      { key: 'B', meta: '≈ 50' },
      { key: 'D', meta: '≈ 12' },
      { key: 'C', meta: '≈ 1', tone: 'rose' },
    ],
    incoming: { key: 'E', meta: 'est. ≈ 3' },
    caption: 'E is estimated as more popular than victim C (≈3 vs ≈1), so E is admitted.',
  },
}

const shelf = cacheShelfVisual(frames)

const board = boardVisual({
  choosing: {
    title: 'Choosing a policy',
    items: [
      { id: 'unknown', name: 'Unknown workload', detail: 'allkeys-lru: Redis’s suggested default', mark: 'LRU', tone: 'blue', markTone: 'blue' },
      { id: 'scans', name: 'Popular keys + scans', detail: 'allkeys-lfu keeps the stable favourites', mark: 'LFU', tone: 'green', markTone: 'green' },
      { id: 'jvm', name: 'In-process JVM cache', detail: 'Caffeine gives you W-TinyLFU', mark: 'CAFFEINE', tone: 'violet', markTone: 'violet' },
      { id: 'mixed', name: 'Cache + must-keep keys', detail: 'TTL the cache keys, use volatile-*', mark: 'VOLATILE', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'With no TTLs set, volatile-* acts like noeviction. Name the policy, what it tracks, and where it breaks.',
  },
})

export const evictionPolicies: TechnicalTopic = {
  kind: 'technical',
  id: 'eviction-policies',
  title: 'Eviction Policies',
  summary: 'What a full cache throws away to make room, and how to choose the rule.',
  steps: [
    {
      id: 'memory-runs-out',
      heading: 'Memory runs out',
      explanation:
        'A cache is almost always far smaller than the data behind it, so it fills up and stays full. When a new entry arrives, something has to go.\n\nThe **eviction policy** is the rule that picks what goes.',
      callout: {
        kind: 'key-idea',
        text: 'A good policy keeps the entries most likely to be asked for again. Its score is the hit ratio, which drives both latency and database load.',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'not-expiry',
      heading: 'Eviction isn’t expiry',
      explanation:
        'A **TTL** removes an entry because it has lived too long, even when there’s plenty of room. **Eviction** removes an entry because there’s no room, even if that entry is still fresh.\n\nOne answers “is this copy too old to trust?”, the other “what do we give up to make space?”',
      callout: {
        kind: 'watch-out',
        text: 'A classic interview mix-up. You usually want both: a TTL to bound staleness, and a policy for when memory runs out.',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'fifo',
      heading: 'FIFO: first in, first out',
      explanation:
        'FIFO evicts whichever entry was **inserted** longest ago. All it needs is insertion order, so it’s simple and cheap.\n\nBut it never looks at how entries are used.',
      callout: {
        kind: 'watch-out',
        text: 'FIFO will evict your most popular entry just because it arrived early.',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lru-order',
      heading: 'LRU: least recently used',
      explanation:
        'LRU keeps entries ordered by **last access**. Every read or write makes an entry the most recent. The victim is whichever entry has gone untouched the longest.\n\nIt bets that what you used recently, you’ll use again soon.',
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lru-hit',
      heading: 'A hit moves to the front',
      explanation:
        'Reading C is a cache hit, so C jumps to the most-recent end and everything it passed shifts back one place.\n\nThat’s how LRU keeps hot entries safe: as long as they keep being used, they never reach the tail.',
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lru-evict',
      heading: 'LRU evicts the tail',
      explanation:
        'When E arrives in a full cache, it goes in at the front and the entry at the tail, D, is evicted.\n\nLRU adapts well when the hot set shifts, which makes it a safe default when you don’t know the workload.',
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lru-code',
      heading: 'LRU in Java',
      explanation:
        'Interviewers want O(1) `get` and `put`: a **hash map** from key to node, plus a **doubly linked list** ordered by recency. The head is the most recent node and the tail is the victim.\n\nJava’s `LinkedHashMap` already does this in access-order mode. Override `removeEldestEntry` to cap the size.',
      callout: {
        kind: 'watch-out',
        text: 'This is LeetCode 146. Be ready to build the map and the linked list from scratch, not just extend LinkedHashMap.',
      },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LRUCache(int capacity) {
        super(capacity, 0.75f, true); // true = access order
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;     // evict the least recently used
    }
}`,
      },
    },
    {
      id: 'lru-scan',
      heading: 'LRU’s blind spot: scans',
      explanation:
        'A one-off sequential read, such as a report, a batch job or a crawler, touches many keys exactly once. Each one becomes “most recent”, so the scan pushes the genuinely hot entries out of the cache.\n\nThis is called **scan pollution**.',
      callout: {
        kind: 'watch-out',
        text: 'After a nightly batch job, an LRU cache can be full of keys nobody will read again.',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lfu',
      heading: 'LFU: least frequently used',
      explanation:
        'LFU keeps a **use count** per entry and evicts the entry with the lowest count.\n\nIt protects steadily popular entries, and a one-off scan can’t displace them, because scanned keys only ever get a count of one.',
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'lfu-stale',
      heading: 'LFU’s blind spots',
      explanation:
        '**Stale popularity:** an entry that was hugely popular last week keeps its high count, and can stay long after anyone stops asking for it.\n\n**Newcomers:** a brand-new entry starts with a low count, so it can be evicted before it has had a chance to prove itself.',
      callout: {
        kind: 'key-idea',
        text: 'Practical LFU ages its counts so old popularity fades. Redis decays its LFU counters over time (lfu-decay-time).',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'redis-policy',
      heading: 'Redis: choose a maxmemory-policy',
      explanation:
        'Redis’s default is `noeviction`: when `maxmemory` is reached, commands that add data fail with an error, while reads keep working. A Redis cache needs a real policy.\n\nThe options are `allkeys-lru`, `allkeys-lfu`, `allkeys-random`, `allkeys-lrm` (8.6+, which only counts writes), the `volatile-*` versions that only consider keys with a TTL, and `volatile-ttl`, which evicts the key closest to expiring.\n\nRedis **approximates** LRU and LFU by sampling a few keys, rather than keeping every key in order.',
      callout: {
        kind: 'watch-out',
        text: 'The volatile-* policies behave like noeviction when no key has a TTL. Writes start failing.',
      },
      illustration: {
        kind: 'code',
        language: 'conf',
        source: `# redis.conf: Redis as a cache
maxmemory 2gb

# Default is noeviction: writes fail when memory is full.
maxmemory-policy allkeys-lru

# Keys sampled per eviction for approximated LRU/LFU (default 5).
maxmemory-samples 5`,
      },
    },
    {
      id: 'w-tinylfu',
      heading: 'Modern caches mix both',
      explanation:
        '**W-TinyLFU**, the policy behind Java’s Caffeine, puts new entries in a small **admission window** first. To get into the main cache, a candidate must beat the main region’s victim on **estimated frequency**, read from a compact sketch that periodically halves its counts so popularity ages.\n\n**ARC** takes another route: it balances a recency list against a frequency list, using ghost entries of recently evicted keys to decide which list deserves more room.',
      callout: {
        kind: 'key-idea',
        text: 'Caffeine’s benchmarks show W-TinyLFU close to the optimal hit rate across many workloads. In the JVM, reach for Caffeine instead of hand-rolling a policy.',
      },
      illustration: { kind: 'visual', visual: shelf },
    },
    {
      id: 'choosing',
      heading: 'Choosing a policy',
      explanation:
        '**Unknown workload:** LRU (`allkeys-lru`). Redis itself suggests it as a good default.\n\n**Stable popular keys plus periodic scans:** LFU (`allkeys-lfu`).\n\n**An in-process JVM cache:** Caffeine, which gives you W-TinyLFU.\n\n**Cache keys and must-keep keys in one Redis:** give the cache keys a TTL and use a `volatile-*` policy, and remember it acts like `noeviction` when nothing has a TTL.',
      callout: {
        kind: 'key-idea',
        text: 'In the interview, name the policy, say what it tracks, and give the workload where it breaks.',
      },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'eviction-redis-default',
      prompt: 'Redis is used as a cache with maxmemory set and the default policy. What happens when memory fills up?',
      options: [
        'Commands that add data fail with an error; reads still work',
        'Redis evicts the least recently used keys',
        'Redis evicts random keys',
        'Redis writes the overflow to disk',
      ],
      answer: 'Commands that add data fail with an error; reads still work',
      explanation:
        'The default maxmemory-policy is noeviction: Redis evicts nothing and rejects writes that need more memory. A cache needs an explicit policy such as allkeys-lru.',
      stepId: 'redis-policy',
    },
    {
      id: 'eviction-vs-expiry',
      prompt: 'What is the difference between eviction and expiry (TTL)?',
      options: [
        'Eviction is triggered by a full cache; expiry by an entry’s age',
        'They are two names for the same thing',
        'Expiry only happens when the cache is full',
        'Eviction only removes entries that have a TTL',
      ],
      answer: 'Eviction is triggered by a full cache; expiry by an entry’s age',
      explanation:
        'A TTL removes an entry because it has lived too long, even with free memory. Eviction removes an entry because there is no room, even if it is still fresh.',
      stepId: 'not-expiry',
    },
    {
      id: 'eviction-fifo-weakness',
      prompt: 'Why can FIFO evict a very popular entry?',
      options: [
        'It only looks at insertion order, not at how entries are used',
        'It evicts the entry with the most hits',
        'It evicts entries at random',
        'It evicts whichever entry was read most recently',
      ],
      answer: 'It only looks at insertion order, not at how entries are used',
      explanation:
        'FIFO evicts the entry inserted longest ago. An entry that arrived early is evicted however often it is read.',
      stepId: 'fifo',
    },
    {
      id: 'eviction-lru-victim',
      prompt: 'A full LRU cache holds A, B and C, last used 1 minute, 5 minutes and 20 minutes ago. D arrives. Which entry is evicted?',
      options: ['C', 'A', 'B', 'D is rejected instead'],
      answer: 'C',
      explanation:
        'LRU evicts the entry untouched the longest. C was last used 20 minutes ago, so it sits at the tail.',
      stepId: 'lru-evict',
    },
    {
      id: 'eviction-lru-hit',
      prompt: 'In an LRU cache, what happens to an entry when it is read?',
      options: [
        'It moves to the most-recent end, so it is the last to be evicted',
        'Its hit count goes up by one',
        'Nothing: only writes change the order',
        'It becomes the next entry to be evicted',
      ],
      answer: 'It moves to the most-recent end, so it is the last to be evicted',
      explanation:
        'Every access makes an entry the most recent. Counting hits is LFU, and only counting writes is Redis’s LRM.',
      stepId: 'lru-hit',
    },
    {
      id: 'eviction-lru-structure',
      prompt: 'Which data structures give an LRU cache O(1) get and put?',
      options: [
        'A hash map plus a doubly linked list',
        'A sorted array of access times',
        'A min-heap keyed by access time',
        'A single singly linked list',
      ],
      answer: 'A hash map plus a doubly linked list',
      explanation:
        'The map finds a node in O(1), and the doubly linked list moves it to the head or drops the tail in O(1). Java’s LinkedHashMap in access-order mode does exactly this.',
      stepId: 'lru-code',
    },
    {
      id: 'eviction-lru-scan',
      prompt: 'A nightly batch job reads every product once, and afterwards the hot products are missing from the LRU cache. Why?',
      options: [
        'The scan made every product “most recent”, pushing the hot entries out',
        'Their TTLs all expired during the night',
        'LRU evicts the most frequently used entries first',
        'The batch job deleted them from the cache',
      ],
      answer: 'The scan made every product “most recent”, pushing the hot entries out',
      explanation:
        'This is scan pollution. Each key read once becomes most recent under LRU, so a large scan pushes the genuinely hot entries off the tail. LFU resists it.',
      stepId: 'lru-scan',
    },
    {
      id: 'eviction-lfu-weakness',
      prompt: 'What is the main weakness of plain LFU, without aging?',
      options: [
        'Old popularity lingers, so last week’s hit keeps a high count and won’t leave',
        'A single scan flushes all the hot entries',
        'It needs no metadata, so it ignores usage',
        'It evicts the newest entries only when they have a TTL',
      ],
      answer: 'Old popularity lingers, so last week’s hit keeps a high count and won’t leave',
      explanation:
        'Counts only grow, so stale favourites stay and newcomers with low counts are evicted first. Real implementations decay their counts, as Redis does with lfu-decay-time.',
      stepId: 'lfu-stale',
    },
    {
      id: 'eviction-volatile-no-ttl',
      prompt: 'You set maxmemory-policy to volatile-lru, but none of your keys has a TTL. What happens when memory fills up?',
      options: [
        'It behaves like noeviction, so writes start failing',
        'It falls back to allkeys-lru',
        'It evicts random keys',
        'It sets a default TTL on every key',
      ],
      answer: 'It behaves like noeviction, so writes start failing',
      explanation:
        'volatile-* policies only consider keys with an expiry. With no such keys there is nothing to evict, so Redis behaves like noeviction.',
      stepId: 'redis-policy',
    },
    {
      id: 'eviction-w-tinylfu',
      prompt: 'How does W-TinyLFU decide whether a new entry gets into the main cache?',
      options: [
        'It must beat the main region’s eviction victim on estimated frequency',
        'Every new entry is admitted and the oldest entry is evicted',
        'It is admitted only if it has a TTL',
        'It is admitted at random',
      ],
      answer: 'It must beat the main region’s eviction victim on estimated frequency',
      explanation:
        'New entries wait in a small admission window. To enter the main region, a candidate’s frequency estimate from the sketch must beat the victim’s, which keeps one-off keys out.',
      stepId: 'w-tinylfu',
    },
  ],
}
