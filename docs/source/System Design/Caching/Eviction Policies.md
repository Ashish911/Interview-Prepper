# Eviction Policies

Dec 17, 2026 · Drafted with Claude for #12 · **Not yet checked against sources.** Tick this off in #12 once every claim below has been checked against the link that backs it.

Source Document for the **Eviction Policies** Topic (System Design → Caching). The Topic is built from this document and may never contradict it (ADR-0001). Module-level background lives in `docs/source/System Design/Caching Masterclass from fundamentals to Redis, Spring Boot and system design.md`, section 3.

## What it is

An **eviction policy** is the rule a size-bounded cache uses to choose which entry to remove when it is full and something new must go in. The goal is a high **hit ratio**: keep the entries most likely to be asked for again, and drop the ones least likely to be. [1][2]

Eviction is not expiry. A **TTL** removes an entry because it has lived too long, even with plenty of free memory. **Eviction** removes an entry because the cache is out of room, even if that entry is still fresh. They answer different questions: "is this copy too old to trust?" against "what do we give up to make space?" [2][3]

## Why it matters

- A cache is almost always far smaller than the data behind it, so it is full most of the time and the policy runs constantly. [1]
- The policy decides the hit ratio, and the hit ratio decides latency and how much load reaches the database. Evicting the wrong entries turns hits into misses. [1][5]
- Redis's default policy is `noeviction`. When `maxmemory` is reached, Redis does not evict anything: it returns an error to commands that would add data. Reads keep working. A Redis used as a cache must have a real policy configured. [3]
- "What happens when your cache is full?" is a standard system design follow-up, and "design an LRU cache" is a standard coding question (LeetCode 146). [8]

## How it works

### FIFO: first in, first out

Evict the entry that was **inserted** longest ago. It only needs insertion order, so it is simple and cheap. But it ignores how entries are used, so it will evict a very popular entry just because it arrived early. [1]

### LRU: least recently used

Keep entries ordered by **last access**. Every read or write moves an entry to the most-recent end, and the eviction victim is the entry at the least-recent end. [1]

- **O(1) implementation:** a hash map from key to node, plus a doubly linked list ordered by recency. `get` finds the node through the map and moves it to the head. `put` inserts at the head and, when over capacity, removes the tail. [8]
- **Java shortcut:** `LinkedHashMap` built with `accessOrder = true` keeps entries in access order, and overriding `removeEldestEntry` to return `size() > capacity` evicts the least recently used entry after each insert. [7]
- **Weakness, scan pollution:** a one-off sequential read of many keys (a report, a batch job, a crawler) touches each key once. Each scanned key becomes "most recent", so the scan pushes the genuinely hot entries out. [1][5]

### LFU: least frequently used

Keep a **use count** per entry and evict the entry with the lowest count. [1]

- It protects steadily popular entries, and a one-off scan doesn't displace them because scanned keys have low counts.
- **Weakness, stale popularity:** an entry that was hugely popular last week keeps its high count and can stay in the cache long after anyone stops asking for it. Practical LFU implementations **age** (decay) their counts so old popularity fades. [1][3][5]
- **Weakness, newcomers:** a brand-new entry starts with a low count, so it can be evicted before it has had a chance to prove itself. [5]

### Random

Evict any entry. It needs no metadata at all, which makes it the cheapest policy, but it ignores usage completely. [1][3]

### TTL-based eviction

Redis's `volatile-ttl` evicts, among keys that have an expiry set, the one with the **shortest remaining TTL**: the entry that was going to disappear soonest anyway. [3]

### LRM: least recently modified (Redis 8.6+)

Starting with Redis 8.6, Redis offers **LRM**. It is like LRU, but only **writes** update an entry's timestamp, not reads. It evicts keys that haven't been modified recently, however often they are read. [3]

### How Redis does it

`maxmemory-policy` chooses what Redis does when `maxmemory` is reached. [3]

| Policy | Evicts |
| --- | --- |
| `noeviction` (default) | Nothing: commands that add data return an error, reads still work |
| `allkeys-lru` | Least recently used key |
| `allkeys-lrm` | Least recently modified key (Redis 8.6+) |
| `allkeys-lfu` | Least frequently used key |
| `allkeys-random` | A random key |
| `volatile-lru` | Least recently used key **that has a TTL** |
| `volatile-lrm` | Least recently modified key that has a TTL (Redis 8.6+) |
| `volatile-lfu` | Least frequently used key that has a TTL |
| `volatile-random` | A random key that has a TTL |
| `volatile-ttl` | The key with the shortest remaining TTL |

- The `volatile-*` policies **behave like `noeviction` when no keys have a TTL**. [3]
- Redis's own rule of thumb: use `allkeys-lru` when a subset of keys is accessed far more often than the rest, which makes it a good default when you're unsure. [3]
- Redis **approximates** LRU and LFU. Instead of keeping every key in a perfectly ordered list, it samples a few keys and evicts the best candidate among them. `maxmemory-samples` (default `5`) trades CPU for accuracy. [3]
- Redis LFU uses a small logarithmic counter per key, so frequently used keys are told apart without storing large counts. It is tuned with `lfu-log-factor` (default `10`) and `lfu-decay-time` (default `1`, in minutes), which is how counts decay over time. [3]

### Adaptive policies: ARC and W-TinyLFU

- **ARC** (Adaptive Replacement Cache, Megiddo and Modha, FAST 2003) keeps two LRU lists: entries seen once (recency) and entries seen at least twice (frequency). It also keeps "ghost" lists of recently evicted keys. Hits in the ghost lists tell ARC which side deserves more space, so it adapts between recency and frequency as the workload shifts. [6]
- **W-TinyLFU** (Einziger, Friedman and Manes) is the policy behind the Java caching library **Caffeine**. New entries land in a small **admission window**. To get into the main region, a candidate must beat that region's eviction victim on **estimated frequency**, which is read from a compact frequency sketch rather than exact per-key counts. The sketch periodically **halves** its counts, so popularity ages. [4][5][9]
- Caffeine's benchmarks show W-TinyLFU close to the optimal hit rate across many workload traces, ahead of LRU and comparable to or better than ARC. [5]

## Trade-offs

| Policy | Tracks | Cost | Good for | Weakness |
| --- | --- | --- | --- | --- |
| FIFO | Insertion order | Very low | Simple bounded buffers | Evicts popular entries that arrived early |
| LRU | Last access | Low; O(1) with map + linked list | Shifting hot sets, a safe default | One big scan flushes hot data |
| LFU | Access counts | Higher; counts plus aging | Steady, long-lived popularity | Stale popularity without decay; newcomers evicted early |
| Random | Nothing | Lowest | Cheap baseline; roughly uniform access | Ignores usage entirely |
| TTL (`volatile-ttl`) | Expiry time | Low | Data with meaningful lifetimes | Ignores how often a key is read |
| LRM | Last write | Low | Evicting data that is no longer updated | Ignores reads |
| W-TinyLFU / ARC | Recency **and** frequency | Moderate, more complex | Mixed workloads; near-optimal hit rates | More moving parts to explain and tune |

Choosing, as a rule of thumb:

- **Don't know the workload:** LRU (`allkeys-lru` in Redis). [3]
- **A stable set of popular keys, plus periodic scans or batch reads:** LFU (`allkeys-lfu`). [3][5]
- **An in-process JVM cache:** Caffeine, which gives you W-TinyLFU without having to choose. [4][5]
- **Redis holds both cache data and data that must never be evicted:** give the cache keys TTLs and use a `volatile-*` policy, but remember it behaves like `noeviction` if no key has a TTL. [3]

## Common interview angles

- **"What happens when your Redis cache is full?"** It depends on `maxmemory-policy`. The default `noeviction` makes writes fail, so a cache should use `allkeys-lru` or `allkeys-lfu`. Mention that Redis approximates LRU by sampling. [3]
- **"Design an LRU cache with O(1) get and put."** Hash map plus doubly linked list, with head = most recent and tail = victim. In Java, mention `LinkedHashMap(capacity, 0.75f, true)` with `removeEldestEntry`. [7][8]
- **"LRU or LFU? Give a workload where each wins."** LRU wins when the hot set shifts (today's news). LFU wins when popularity is stable and a periodic scan would otherwise flush LRU (a product catalogue with a nightly batch export). [1][5]
- **"What's the difference between eviction and expiry?"** Eviction is driven by capacity, expiry by age. You usually want both: a TTL to bound staleness and a policy for when memory runs out. [2][3]
- **"What's wrong with plain LFU?"** Stale popularity and newcomers being evicted early. The fixes are aging or decay, as in Redis's `lfu-decay-time` and W-TinyLFU's halving, plus an admission window. [3][5]
- **"Why doesn't Redis use exact LRU?"** A perfectly ordered list per key costs memory and CPU on every access. Sampling gets close to LRU much more cheaply. [3]
- **Trap:** choosing `volatile-lru` and then never setting TTLs. It quietly behaves like `noeviction`. [3]

## Sources

1. Wikipedia, "Cache replacement policies": <https://en.wikipedia.org/wiki/Cache_replacement_policies>
2. Caching Masterclass (this repo), section 3 "Eviction policies": `docs/source/System Design/Caching Masterclass from fundamentals to Redis, Spring Boot and system design.md`
3. Redis docs, "Key eviction" (policies, defaults, approximated LRU, LFU tuning, LRM): <https://redis.io/docs/latest/develop/reference/eviction/>
4. Caffeine wiki, "Design" (W-TinyLFU structure): <https://github.com/ben-manes/caffeine/wiki/Design>
5. Caffeine wiki, "Efficiency" (W-TinyLFU, LRU/LFU weaknesses, hit-rate comparisons): <https://github.com/ben-manes/caffeine/wiki/Efficiency>
6. Megiddo and Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", FAST 2003: <https://www.usenix.org/conference/fast-03/arc-self-tuning-low-overhead-replacement-cache>
7. Java SE 21 API, `LinkedHashMap` (access order, `removeEldestEntry`): <https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html>
8. LeetCode 146, "LRU Cache": <https://leetcode.com/problems/lru-cache/>
9. Einziger, Friedman and Manes, "TinyLFU: A Highly Efficient Cache Admission Policy": <https://arxiv.org/abs/1512.00727>
