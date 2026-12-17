# Caching Masterclass

Dec 14, 2026 · @Ashish Dongol

Source Document for the Caching Module (System Design → Caching). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001): sections 1, 2 and 4–10 each have a Topic of their own, in order. Eviction Policies (section 3) has its own, more detailed Source Document beside this one, `Eviction Policies.md`.

Caching means keeping a copy of expensive-to-get data somewhere faster, then deciding when that copy is too old to trust. Every term in this guide answers one of three questions: **who reads and writes the cache, what gets removed when it fills up, and how stale data is prevented.**

This guide covers the 9-lesson ChatGPT course, rearranged for revision. It also adds the topics that course skipped: refresh-ahead, `@Cacheable(sync = true)`, the Spring proxy self-invocation trap, Redis Cluster hash tags, HTTP validation (ETag / 304), TanStack Query and the AWS services. Examples use Java, Spring Boot, Redis and PostgreSQL.

**How to study each concept:** understand why it exists, picture the data flow, compare it with its neighbours, implement it in Spring Boot, then practise explaining it out loud as an interview answer.

## 1. Fundamentals

A cache is a fast, temporary storage layer that holds copies of frequently used data. The database stays the **source of truth**. The cache is a disposable copy, and the application decides when to read it, write it or throw it away.

If 10,000 users request `GET /api/products/123`, you don't need 10,000 identical database queries. Fetch it once, keep a copy, and serve the rest from memory.

### Hit, miss and hit ratio

- **Cache hit:** the data is in the cache, so no database call is made.
- **Cache miss:** the data isn't there, so the app goes to the database and usually stores the result.
- **Hit ratio** = hits ÷ total lookups. 80,000 hits out of 100,000 lookups is 80%.

A high hit ratio is good, but it doesn't prove the cache is correct. A cache serving stale data can still have a 99% hit ratio.

### Where caching happens

Caching happens at many layers, not just in Redis. The diagram at the top of section 10 shows how these layers stack in a real system.

| Layer | Example | What it caches |
| --- | --- | --- |
| CPU | L1 / L2 / L3 | Instructions and data |
| Operating system | Page cache | Disk blocks in RAM |
| Browser | HTTP cache | Images, CSS, JS, some API responses |
| CDN | CloudFront | Static assets at edge locations |
| Application (L1) | Caffeine | Hot objects in the JVM heap |
| Distributed (L2) | Redis / Valkey | Data shared across app instances |
| Database | Buffer pool | Pages and indexes |
| ORM | Hibernate second-level cache | Entities across sessions |

### Why it's worth it, and what it costs

Caching gives you lower latency, less database load, more throughput and lower infrastructure cost. The price is staleness, invalidation logic, more infrastructure and new failure modes. Every caching decision trades between these.

## 2. Caching strategies

Don't memorise six definitions. Every strategy is defined by three answers: **who handles a read miss, where a write goes, and when the database gets updated.** Different data in the same app can use different strategies.

*Diagram: Strategies differ in who touches the cache and when the DB is written (Four strategies · who talks to the cache and the database)*

Solid arrows happen in the request, and dashed ones happen separately or later. Cache-aside is highlighted because it's the default in most Spring apps.

### Read strategies

**Cache-aside (lazy loading).** The *application* checks the cache, queries the database on a miss, then stores the result. This is the most common pattern, and it's what you write by hand with `RedisTemplate`.

```java
public Product getProduct(Long id) {
    String key = "product:" + id;
    Product cached = redis.opsForValue().get(key);      // 1. check cache
    if (cached != null) return cached;                  //    hit
    Product p = repository.findById(id).orElseThrow();  // 2. miss -> DB
    redis.opsForValue().set(key, p, Duration.ofMinutes(10)); // 3. populate
    return p;
}
```

- Pros: simple, only caches what's actually requested, and if Redis goes down you can fall back to the database.
- Cons: the first request is slow, invalidation is your job, and many simultaneous misses can cause a stampede.

**Read-through.** The app asks *only the cache*. On a miss, the cache's configured **loader** fetches from the database and fills itself. Redis can't query PostgreSQL on its own, so the loader lives in a library: for example a Caffeine `LoadingCache`, or Spring's `@Cacheable`, which behaves like read-through from the caller's point of view.

**Refresh-ahead.** The cache reloads a popular entry *before* its TTL runs out, so users never hit the expiry miss. Caffeine's `refreshAfterWrite` does this. It suits hot keys with predictable access, but it wastes work refreshing entries nobody asks for again.

### Write strategies

**Write-through.** Writes go through the cache layer, which writes to the database *synchronously* and keeps its own copy. The cache stays fresh after successful writes, but every write is slower. Atomicity across two systems is still not guaranteed.

**Write-around.** Writes go straight to the database and skip the cache. The next read fills the cache. This avoids filling the cache with write-heavy, rarely-read data such as logs and events. **If an old copy is already cached, you must evict it.**

**Write-back (write-behind).** Writes land in the cache and are acknowledged immediately. The database is updated *later* by a background process, often in batches. Writes are very fast, but **anything not yet flushed is lost if the cache dies**. It needs durable queues, retries and recovery, so never use it for money.

### Comparison

| Strategy | Who handles a read miss | Where a write goes | When the DB is updated | Typical use |
| --- | --- | --- | --- | --- |
| Cache-aside | Application | DB, then app evicts cache | Immediately | Catalogues, profiles, most CRUD reads |
| Read-through | Cache loader | Depends on paired write strategy | — | Centralised loading logic |
| Refresh-ahead | Cache refreshes before expiry | — | — | Hot, predictable keys |
| Write-through | Cache | Cache + DB together | Synchronously | Read-after-write freshness |
| Write-around | Application | DB only | Immediately | Write-heavy, rarely read data |
| Write-back | Cache | Cache first | Asynchronously, later | Metrics, counters, analytics |

In practice, most Spring apps use **cache-aside or read-through for reads, plus evict-on-write**. Write-back is a specialist tool.

## 3. Eviction policies

Eviction decides **what to remove** when the cache is full. TTL decides **when an entry expires**, even if there's plenty of free memory. They solve related but different problems.

| Policy | Removes | Tracks | Good for | Weakness |
| --- | --- | --- | --- | --- |
| LRU (least recently used) | Entry untouched the longest | Last access time | Shifting access patterns | One big scan can push out hot data |
| LFU (least frequently used) | Entry with fewest accesses | Access counts | Steadily popular data | Old popularity lingers unless counts decay |
| FIFO | Oldest inserted entry | Insertion order | Simple bounded queues | Can evict a very popular item |
| Random | Any entry | Nothing | Cheap approximation | Ignores usage completely |
| TTL (expiry, not eviction) | Entry past its lifetime | Expiry time | Freshness limits | Old data is still served until it expires |

**Worked example.** The cache holds 3 items: A (used 1 min ago, 100 hits), B (5 min ago, 50 hits) and C (20 min ago, 1 hit). New item D arrives. LRU evicts C because it's the least recent. LFU also evicts C because it has the fewest hits. Now suppose C was used *just now* but has only 1 hit: LRU evicts B instead (it is now the least recent, at 5 min), while LFU still evicts C.

### Redis `maxmemory-policy`

| Policy | Behaviour when memory is full |
| --- | --- |
| `noeviction` | Rejects writes with an error (the default) |
| `allkeys-lru` / `allkeys-lfu` | Approximate LRU / LFU across all keys |
| `allkeys-random` | Random key |
| `volatile-lru` / `volatile-lfu` / `volatile-random` | Same, but only among keys that have a TTL |
| `volatile-ttl` | Key with the shortest remaining TTL |

Redis *samples* keys to approximate LRU and LFU instead of keeping a perfectly ordered list. For a pure cache, `allkeys-lru` or `allkeys-lfu` is the usual choice.

### LRU in Java: the interview classic

The quick version uses `LinkedHashMap` in access-order mode:

```java
class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;
    LRUCache(int capacity) {
        super(capacity, 0.75f, true); // true = access order
        this.capacity = capacity;
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;   // evict least recently used
    }
}
```

In an interview you'll usually be asked to build it from scratch: a **HashMap of key → node plus a doubly linked list**. The most recently used node sits at the head and the eviction candidate at the tail. `get` and `put` are both O(1). This is LeetCode 146, so practise it.

## 4. Invalidation and consistency

*"There are only two hard things in computer science: cache invalidation and naming things."* It's hard because you now have two copies of the truth, and they drift apart.

**Stale data** is a cached value that is older than the database. A counsellor changes a student's course to Software Engineering in PostgreSQL, but Redis still says Computer Science, so the app shows the wrong course.

### Three ways to invalidate

| Approach | How | Trade-off |
| --- | --- | --- |
| **Delete on write** (most common) | Save to DB, then `redis.delete(key)`. The next read repopulates | Simple and safe, but you must know *every* key affected (profile, dashboard, search results…) |
| **Update on write** | Save to DB, then `set(key, newValue)` | Keeps the cache warm, but concurrent writers can race and leave an older value behind |
| **TTL only** | Let the entry expire | Easiest, but data can be stale for up to the full TTL |

**Best practice:** always set a TTL as a safety net, and add explicit invalidation where freshness matters.

**Expiration vs invalidation:** expiration is time-based and automatic ("after 10 minutes"). Invalidation is event-based and deliberate ("the course was updated, so delete it now").

### Consistency models

- **Strong consistency:** every read sees the latest committed write. This is hard to guarantee across a database plus a separate cache. Deleting a key after a write does *not* give you this.
- **Eventual consistency:** copies can disagree for a while but converge once updates stop. Most cached systems live here, so decide how much staleness each kind of data can tolerate.
- **Cache coherence:** keeping *several* caches in agreement. For example, three Spring Boot instances each with a local Caffeine cache. Fixes: broadcast invalidation events (Redis Pub/Sub, Kafka, RabbitMQ), short local TTLs, or versioned keys. **Redis Pub/Sub is fire-and-forget**, so a subscriber that is disconnected misses the message.

### The stale repopulation race

This is the subtle bug interviewers love. Two requests interleave like this:

1. A reader misses the cache and reads the **old** row from the database.
2. A writer updates the database.
3. The writer deletes the cache key.
4. The reader, which is slow, now writes its **old** value into the cache.

*Diagram: A slow reader can write old data back after the writer's delete (Stale repopulation race · 5 steps across reader, writer, DB and cache)*

The writer did everything right. The bug is that the reader read v1 (step 1) *before* the update (step 2), but wrote it back (step 4) *after* the delete (step 3).

The cache is stale again, possibly until the TTL expires. Mitigations: short TTLs, versioned entries (reject a write if its version is older), **delayed double delete** (delete, then delete again a few hundred ms later), per-key locks, or invalidation driven by change data capture (Debezium reading the database log). No option removes the race for free.

### Invalidate after the transaction commits

If you evict inside a transaction that later rolls back, or before it commits, another request can re-cache the old value. Evict **after commit** instead:

```java
@Transactional
public Course updateCourse(Long id, String name) {
    Course c = courseRepository.findById(id).orElseThrow();
    c.setName(name);
    publisher.publishEvent(new CourseUpdatedEvent(id));
    return c;
}

@Component
class CourseCacheListener {
    @CacheEvict(value = "courses", key = "#event.courseId")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(CourseUpdatedEvent event) { }
}
```

The app can still crash between the commit and the eviction. For guaranteed delivery, use the **transactional outbox pattern**: write the event to an outbox table *in the same transaction*, and have a separate relay publish it.

## 5. Advanced caching problems

These are the "buzzword" failure modes. Each one ends with the database getting flooded, but the causes differ, and so do the fixes.

| Problem | What happens | Trigger | Main fixes |
| --- | --- | --- | --- |
| **Cache stampede** (dog-piling) | Many requests miss the *same* key at once and all rebuild it | A hot key expires or is evicted | Per-key lock / request coalescing, `@Cacheable(sync = true)`, stale-while-revalidate, probabilistic early expiry |
| **Thundering herd** | Many waiting processes wake for the *same* event | General term; a stampede is the caching example | Coalescing, jittered retries |
| **Cache avalanche** | *Many different* keys expire together, or the whole cache goes down | Same TTL set in one batch, Redis restart, deploy | TTL jitter, warming, HA Redis, circuit breaker / rate limit on the DB |
| **Cache penetration** | Requests for data that *doesn't exist* always miss | Bad IDs, bots, enumeration attacks | Negative caching, Bloom filter, input validation |
| **Hot key** | One key gets a huge share of traffic and overloads a single Redis node | Viral item, celebrity post, flash sale | Local L1 cache, key replicas (`course:101#1..#N`), read replicas |
| **Cold start** | Empty cache after a deploy or restart | Restart, failover, new region | Cache warming |

### The fixes in a sentence each

- **Request coalescing / single-flight:** the first miss rebuilds the value while the other requests wait for that result. In Spring this is `@Cacheable(sync = true)`, which applies within one JVM. Across instances you need a distributed lock, e.g. Redis `SET key val NX PX 5000` or Redisson.
- **Stale-while-revalidate:** serve the old value immediately and refresh it in the background.
- **TTL jitter:** add randomness so keys don't all expire together, e.g. `Duration.ofMinutes(30).plusSeconds(ThreadLocalRandom.current().nextLong(60, 300))`.
- **Probabilistic early expiration (XFetch):** each request has a small chance of refreshing the entry before it expires, and that chance grows as expiry gets closer. Refreshes spread out, so no single moment produces a herd.
- **Negative caching:** cache `NOT_FOUND` with a *short* TTL (30–60 s), because the record might be created later.
- **Bloom filter:** a compact, probabilistic check of whether an ID *might* exist. It can give false positives but never false negatives, and a standard Bloom filter can't delete items.
- **Cache warming:** preload popular data (homepage, top courses, reference data) before traffic arrives.

## 6. Redis fundamentals

Redis is an in-memory data store. Because its dataset lives in RAM, reads and writes take well under a millisecond. Besides caching, it's used for sessions, counters, rate limiting, leaderboards, queues and pub/sub.

**Why it's fast:** it serves everything from memory, uses compact data structures and a lightweight protocol, and executes commands on essentially **one thread**. Single-threaded execution also makes each command **atomic**. Redis 6+ uses extra threads for network I/O and background work.

### Data structures

| Type | Example | Use it for |
| --- | --- | --- |
| String | `SET student:101 "Ashish"` · `INCR course:101:views` | Cached JSON, counters, tokens, flags |
| Hash | `HSET student:101 name Ashish course Java` | Objects whose fields you read or update separately |
| List | `LPUSH notifications:101 "New course"` | Queues, recent-activity feeds |
| Set | `SADD student:101:courses Java React` | Unique members, tags |
| Sorted set | `ZADD leaderboard 250 John` | Leaderboards, rankings, scheduled jobs |
| Also | Streams, bitmaps, HyperLogLog, geo | Event logs, flags, unique counts, location |

**Key naming:** `entity:id:field`, for example `user:123:profile`. Colons are only a convention, not a hierarchy. Prefix keys with a version (`v2:course:101`) so a serialization change doesn't read old-format data.

### Redis vs Memcached vs Valkey

|  | Redis | Memcached | Valkey |
| --- | --- | --- | --- |
| Data model | Rich structures | Plain key → blob | Same as Redis |
| Persistence | RDB / AOF (optional) | None | Same as Redis |
| Replication / cluster | Built in | Client-side sharding | Built in |
| Threads | Mostly single-threaded execution | Multi-threaded | Similar to Redis, more I/O threading |
| Licence | Changed from BSD in 2024; AGPL option added in Redis 8 | BSD | BSD, Linux Foundation |

**Why Valkey matters for interviews:** after Redis changed its licence in 2024, the Linux Foundation forked it as **Valkey**. AWS ElastiCache and MemoryDB now offer Valkey, and it's API-compatible, so your Spring code doesn't change. In AWS-flavoured interviews, "Redis" and "ElastiCache for Valkey" are often used interchangeably.

## 7. Redis persistence, replication and clustering

For a pure cache, losing Redis means slow responses, not lost data. Once Redis holds sessions or counters, durability and availability start to matter.

### Persistence

|  | RDB (snapshot) | AOF (append-only file) |
| --- | --- | --- |
| How | Point-in-time dump, e.g. `save 900 1` = snapshot if at least 1 change in 900 s | Logs every write command and replays them on restart |
| Data loss | Everything since the last snapshot | `always` ≈ none, `everysec` ≈ up to 1 s, `no` = OS decides |
| Size / restart | Compact, fast to restore | Larger, slower to replay (rewritten in the background) |

You can run both: RDB for backups and AOF for durability.

```conf
# RDB: snapshot if at least 1 change in 900 s
save 900 1

# AOF: log every write, fsync once a second
appendonly yes
appendfsync everysec
```

### Replication, Sentinel and Cluster

- **Replication:** one primary, many replicas. Replication is **asynchronous**, so a write acknowledged by the primary can be lost if the primary dies before replicas copy it. Replicas give you read scaling and failover candidates.
- **Sentinel:** watches the primary. When enough Sentinels (a **quorum**) agree it's down, they promote a replica and tell clients the new address. **Sentinel gives high availability but no sharding**, so all your data still has to fit on one node.
- **Cluster:** splits data across several primaries, each with its own replicas. Every key maps to one of **16,384 hash slots**: `slot = CRC16(key) mod 16384`. Each primary owns a range of slots: with three primaries, for example, 0–5460, 5461–10922 and 10923–16383. Use it when the data or write load is bigger than one node can handle.

*Diagram: Sentinel adds failover; Cluster adds failover and sharding (Sentinel vs Cluster · failover only vs failover plus sharding)*

Rule of thumb: if all your data fits on one node, use Sentinel (or a managed primary plus replicas). If it doesn't, use Cluster.

### Two interview traps

**Hash slots are not consistent hashing.** Consistent hashing places nodes and keys on a ring, and each key goes to the next node clockwise. Adding a node only moves roughly 1/N of the keys, and *virtual nodes* even out the load. Memcached clients, Cassandra and DynamoDB use it. Redis Cluster uses a fixed slot table instead, and moves whole slots between nodes.

**Multi-key commands need hash tags.** In a cluster, `MGET user:1:profile user:1:cart` fails with `CROSSSLOT` if the keys land in different slots. Wrap the shared part in braces, as in `{user:1}:profile` and `{user:1}:cart`. Only the part inside `{}` is hashed, so both keys go to the same slot. Don't overuse this, or one slot becomes a hot spot.

### Graceful degradation

A cache must never become the single point of failure. Wrap Redis calls with **short timeouts**, catch connection errors, fall back to the database, and put a **circuit breaker** (e.g. Resilience4j) in front of it. Protect the database itself with connection-pool limits and rate limiting, because when Redis dies, every request becomes a miss.

```java
try {
    Course cached = redis.opsForValue().get(key);
    if (cached != null) return cached;
} catch (RedisConnectionFailureException e) {
    log.warn("Redis unavailable, falling back to DB");
}
return courseRepository.findById(id).orElseThrow();
```

## 8. Caching in Spring Boot

Spring offers two levels of control. The **cache abstraction** (`@EnableCaching` + annotations) handles everyday caching, and **`RedisTemplate`** gives you raw access to Redis commands, structures and Lua scripts.

**Setup:** add `spring-boot-starter-data-redis`, set `spring.data.redis.host` / `port`, and put `@EnableCaching` on a config class. Locally, run `docker run -d -p 6379:6379 redis:7` (or `valkey/valkey`). Pin a version rather than using `latest`.

### The three annotations

| Annotation | Runs the method? | Cache effect | Use on |
| --- | --- | --- | --- |
| `@Cacheable` | Only on a miss | Returns the cached value, or stores the result | Reads |
| `@CachePut` | Always | Overwrites the entry with the result | Updates that return the new object |
| `@CacheEvict` | Always | Removes one key, or `allEntries = true` | Updates and deletes |

```java
@Cacheable(value = "courses", key = "#id", sync = true)
public Course getCourse(Long id) { return repo.findById(id).orElseThrow(); }

@CachePut(value = "courses", key = "#id")
public Course updateCourse(Long id, CourseDto dto) { /* save */ }

@CacheEvict(value = "courses", key = "#id")
public void deleteCourse(Long id) { repo.deleteById(id); }
```

- `condition` is checked *before* the call, and `unless` is checked *after* it, so it can see `#result`.
- **`sync = true`** lets only one thread per key in a JVM load the value while the others wait. This is your built-in stampede guard. It can't be combined with `unless`, and it only protects within one instance.
- `allEntries = true` on a busy cache empties it at once, which can trigger an avalanche.

### The proxy trap (interview favourite)

Caching annotations work through a **Spring AOP proxy**. If `getCourseSummary()` calls `this.getCourse(id)` in the same class, the call bypasses the proxy and **nothing is cached**. The same applies to `private` methods. Fixes: move the cached method into a separate bean, inject the bean into itself, or call the `CacheManager` directly. The same trap affects `@Transactional`.

### TTL per cache

```java
@Bean
RedisCacheManager cacheManager(RedisConnectionFactory cf) {
    var defaults = RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofMinutes(30))
        .disableCachingNullValues()
        .prefixCacheNameWith("v1:");
    return RedisCacheManager.builder(cf)
        .cacheDefaults(defaults)
        .withInitialCacheConfigurations(Map.of(
            "students", defaults.entryTtl(Duration.ofMinutes(10))))
        .build();
}
```

### Serialization

Redis stores bytes, so objects need a serializer. Prefer **JSON** over JDK serialization: it's readable in `redis-cli`, works across languages, and avoids JDK deserialization risks. Be explicit about which types may be deserialized.

**Version note:** Spring Data Redis 4.0 (Spring Boot 4) moved to **Jackson 3**. `GenericJackson2JsonRedisSerializer` is deprecated in favour of `GenericJacksonJsonRedisSerializer`, which doesn't enable default typing unless you turn it on. Newer versions may also run cache evictions asynchronously with reactive connection factories. Check the [Spring Data Redis upgrade guide](https://docs.spring.io/spring-data/redis/reference/upgrading.html) for your version.

### Two-level cache in Spring

Caffeine handles L1 with `spring-boot-starter-cache` + `com.github.ben-manes.caffeine`, using `maximumSize` + `expireAfterWrite` and `refreshAfterWrite` for refresh-ahead. Combining it with Redis L2 needs a composite cache manager or a small library, plus Pub/Sub messages to evict L1 copies on other instances.

## 9. HTTP, CDN and frontend caching

The cheapest request is one that never reaches your server. Browser and CDN caches are controlled by **HTTP response headers** your API sends.

### `Cache-Control` directives

| Directive | Meaning |
| --- | --- |
| `max-age=N` | Fresh for N seconds; reuse without asking the server |
| `s-maxage=N` | Same, but only for shared caches (CDN, proxy). Overrides `max-age` there |
| `public` / `private` | Any cache may store it / only the user's browser may (anything personalised) |
| `no-cache` | *May* store, but **must revalidate** with the server before each reuse |
| `no-store` | Must not store at all (banking pages, secrets) |
| `immutable` | Never changes. Use it with fingerprinted files like `app.3f9a1c.js` |
| `stale-while-revalidate=N` | Serve stale content for up to N s while fetching a fresh copy in the background |

A common setup is `public, max-age=31536000, immutable` for hashed static assets and `no-cache` for `index.html`. A deploy changes the asset hashes, which acts as automatic cache busting.

### Validation: ETag and 304

When a cached response goes stale, the browser checks with the server instead of downloading it again. The server's earlier response carried an `ETag` (a content hash) or `Last-Modified`. The browser sends back `If-None-Match: "abc123"`. If nothing has changed, the server replies **`304 Not Modified`** with no body, which saves bandwidth. In Spring, add a `ShallowEtagHeaderFilter`, or return `ResponseEntity.ok().eTag(...)`.

### CDN (CloudFront)

A CDN caches content at edge locations close to users. A student in Perth gets the course thumbnail from a nearby edge instead of `ap-southeast-2`. Important terms:

- **Cache key:** what makes two requests "the same": path + selected headers, cookies and query strings. Include too little and users see each other's data. Include too much and the hit ratio collapses.
- **TTL:** set by `Cache-Control` / `s-maxage` or a CloudFront cache policy.
- **Invalidation:** `aws cloudfront create-invalidation --paths "/img/*"`. Prefer versioned filenames over invalidations.
- **Origin shield:** an extra caching layer that cuts the load on your origin.

### Frontend data caching: TanStack Query (React Query)

React apps also cache server state in the browser. TanStack Query uses the same ideas as this guide, under different names:

| TanStack term | Caching concept |
| --- | --- |
| `queryKey: ['course', id]` | Cache key |
| `staleTime` | How long data counts as fresh (TTL). The default is 0 |
| `gcTime` | How long unused data stays in memory before removal (eviction) |
| Background refetch on focus / mount | Stale-while-revalidate |
| `queryClient.invalidateQueries({ queryKey: ['course'] })` after a mutation | Invalidate on write |
| Request deduplication | Request coalescing |
| `prefetchQuery` | Cache warming |

Being able to say "`staleTime` is my TTL and `invalidateQueries` is my evict-on-write" shows full stack depth in interviews.

## 10. Caching in system design

In a design interview, caching is layered, and each kind of data gets its own strategy and TTL based on how fresh it has to be. The question is never "should we use Redis?" but "what can be stale, and for how long?"

*Diagram: Each layer answers what it can; only misses travel further down (Layered caching architecture · browser to database)*

Each layer absorbs the requests it can answer, so the database only sees what misses everywhere above it. The highlighted L2 layer is where most backend caching work happens.

### Deciding what to cache

Cache data that is **read often, expensive to fetch, and tolerant of some staleness**. For a learning platform with 1M users and 10k courses:

| Data | Reads | Freshness need | Approach |
| --- | --- | --- | --- |
| Course thumbnails, videos | Very high | Rarely changes | CDN + `immutable` versioned URLs |
| Course descriptions / catalogue | High | Minutes is fine | Caffeine L1 (1–5 min) + Redis L2 (30 min), evict on update |
| Student profile | Medium | Fresh after edits | Redis cache-aside, evict after commit |
| Enrolment count / popularity | High | Approximate is fine | Redis `INCR` counter, flushed to the DB periodically (write-back) |
| Learning progress | High | Accurate | Write to the DB; cache reads briefly, evict on write |
| Payment status | Low | Must be exact | **Don't cache**; read the source of truth |

### L1 + L2

- **L1 (local, e.g. Caffeine):** nanosecond reads with no network hop. But each instance holds its own copy, which can drift, and it's limited by heap size. Keep TTLs short.
- **L2 (distributed, e.g. Redis):** shared across instances and survives app restarts. Costs a network round trip (about 0.5–1 ms) and is one more thing to run.

### Mapping to AWS

| Layer | AWS service |
| --- | --- |
| Edge / static assets | CloudFront (+ S3 origin) |
| API response caching | API Gateway stage cache, or CloudFront in front of the API |
| Distributed cache | ElastiCache (Valkey, Redis OSS or Memcached), or ElastiCache Serverless |
| Durable Redis-compatible primary store | MemoryDB |
| DynamoDB read cache | DAX (DynamoDB Accelerator) |
| Relational read scaling | RDS / Aurora read replicas (not a cache, but often the alternative) |

### What to monitor

Track the hit ratio per cache, p95/p99 latency with and without a hit, eviction rate, memory usage, database queries per second, and Redis CPU on the busiest node (to spot hot keys). In Spring, Micrometer exposes cache metrics through Actuator.

### Interview answer: "How would you add caching to a high-traffic learning platform?"

> "I'd cache in layers, depending on how fresh each kind of data needs to be. Static assets go through CloudFront with long-lived versioned URLs. For catalogue and course data, I'd use cache-aside with a short Caffeine L1 and Redis L2 on ElastiCache. Each cache gets a TTL with jitter as a safety net, plus eviction after the transaction commits so updates show quickly. For hot keys I'd use `sync = true` or a distributed lock to stop stampedes, and negative caching against penetration. Redis failures fall back to the database behind a circuit breaker. Payments and enrolment confirmations always read the database. I'd watch the hit ratio, eviction rate and database load to tune the TTLs."

## 11. Interview cheat sheet

| Term | One-line meaning |
| --- | --- |
| Cache hit / miss | Found in the cache / had to go to the source |
| Hit ratio | Hits ÷ total lookups |
| Cache-aside | App checks the cache, loads from the DB on a miss, then populates |
| Read-through | The cache's loader fetches from the DB on a miss |
| Refresh-ahead | Reload hot entries before they expire |
| Write-through | Write to cache + DB synchronously |
| Write-around | Write to the DB only; the cache fills on the next read |
| Write-back / write-behind | Write to the cache now, the DB later (risk of loss) |
| LRU / LFU / FIFO | Evict least recent / least frequent / oldest inserted |
| TTL | Lifetime of an entry (expiry, not memory eviction) |
| Invalidation | Remove or refresh an entry because the source changed |
| Stale data | Cached copy older than the source |
| Strong vs eventual consistency | Always latest / converges after a delay |
| Cache coherence | Keeping several caches in agreement |
| Stampede / dog-pile | Many concurrent misses on one key |
| Thundering herd | Many waiters wake for one event |
| Avalanche | Many keys expire, or the cache dies, at once |
| Penetration | Repeated lookups for non-existent data |
| Negative caching | Caching "not found" with a short TTL |
| Bloom filter | Probabilistic "might exist" check; no false negatives |
| Hot key | One key with outsized traffic |
| Cache warming | Preloading before traffic arrives |
| TTL jitter | Randomised TTLs to spread out expiries |
| Request coalescing / single-flight | One loader, everyone else waits for its result |
| Stale-while-revalidate | Serve old content, refresh in the background |
| L1 / L2 | Local in-process cache / shared distributed cache |
| Sharding vs replication | Split the data / copy the data |
| Hash slot | One of Redis Cluster's 16,384 key buckets |
| Hash tag | `{...}` part of a key that forces keys into the same slot |
| Consistent hashing | Ring placement; adding a node moves \~1/N of keys |
| Sentinel | Redis failover without sharding |
| RDB / AOF | Snapshot / write-log persistence |
| ETag / 304 | Content hash for revalidation / "not modified" response |
| Transactional outbox | Write the event in the same DB transaction, publish later |
| Graceful degradation | Keep working (more slowly) when the cache is down |

### Practice these questions out loud

1. Cache-aside vs read-through: who owns the miss?
2. Write-through vs write-back: what do you trade, and when is each acceptable?
3. LRU vs LFU: give a workload where each one wins.
4. Why delete the cache key on update rather than overwrite it?
5. Walk through the stale repopulation race and two mitigations.
6. Stampede vs avalanche vs penetration: cause and fix for each.
7. How do you handle a hot key in Redis Cluster?
8. Redis vs Memcached vs Valkey: which would you choose on AWS, and why?
9. Sentinel vs Cluster, and why `MGET` can fail with `CROSSSLOT`.
10. Why does `@Cacheable` sometimes do nothing? (proxy self-invocation)
11. What happens to your app when Redis goes down?
12. Design caching for a high-traffic platform: which data, which layer, what TTL?

## 12. Practice project: Course Management API

Build one Spring Boot service that shows every idea above, then measure it. A before/after latency chart from this project makes a strong portfolio piece and interview story.

**Stack:** Java 21, Spring Boot, PostgreSQL, Redis or Valkey, Caffeine, Docker Compose, JUnit + Testcontainers, k6 or JMeter for load. Endpoints: `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/{id}`.

- [ ] **Phase 1 — Baseline (no cache yet)**
  - Write a `docker-compose.yml` with PostgreSQL. Create a `Course` entity (id, title, description, price, updatedAt), a `CourseRepository`, a `CourseService` and a `CourseController` with the 5 endpoints.
  - Seed about 10,000 courses so queries have real work to do. Add an artificial `Thread.sleep(50)` in the service to imitate an expensive call.
  - Turn on `spring.jpa.show-sql=true` so each DB query is visible in the logs.
  - Load test `GET /api/courses/{id}` with k6 (e.g. 50 virtual users for 60 s, random IDs from a hot set of 100).
  - **Done when:** you've written down p95 latency, requests/sec and DB queries/sec. This is the "before" number for your README.
- [ ] **Phase 2 — Manual cache-aside with `RedisTemplate`**
  - Add Redis to Compose and `spring-boot-starter-data-redis`. Configure a `RedisTemplate<String, Course>` with a JSON value serializer.
  - Implement `getCourse` exactly as in section 2: check, miss → DB, `set` with a 10-minute TTL. On `PUT` and `DELETE`, save to the DB then `delete` the key.
  - Run `redis-cli MONITOR` while calling the API. Use `KEYS course:*` (dev only), `TTL course:1` and `GET course:1` to see what is stored.
  - **Done when:** the second request for the same ID produces no SQL in the logs, an update is visible immediately on the next read, and the load test shows the improvement.
- [ ] **Phase 3 — Spring Cache annotations**
  - Replace the manual code with `@EnableCaching`, `@Cacheable(value = "courses", key = "#id")`, `@CacheEvict` on update/delete, and try `@CachePut` on update as a comparison.
  - Configure a `RedisCacheManager` with a 30-minute default, 10 minutes for a `students` cache, `disableCachingNullValues()` and a JSON serializer.
  - Add a `getCourseSummary(id)` method in the *same* class that calls `getCourse(id)`. Confirm it hits the DB every time (the proxy trap), then fix it by moving the cached method into its own bean.
  - **Done when:** you can explain why the self-call wasn't cached, and `redis-cli` shows readable JSON values with the right TTLs.
- [ ] **Phase 4 — Correctness under concurrency**
  - Move eviction into a `@TransactionalEventListener(phase = AFTER_COMMIT)` listener, as in section 4.
  - Reproduce the stale repopulation race in an integration test with Testcontainers: slow the reader down (a `CountDownLatch` or a sleep between its DB read and its cache write), run the writer in between, and assert the cache ends up with the old value.
  - Fix it with one mitigation, e.g. a `version` column with the cache write skipped when the cached version is newer, or a delayed second delete. Re-run the test.
  - **Done when:** the race test fails before the fix and passes after it.
- [ ] **Phase 5 — Failure modes**
  - **Penetration:** request 1,000 non-existent IDs. Count the DB queries, then add negative caching (`NOT_FOUND` marker, 60 s TTL) and count again.
  - **Stampede:** expire one hot key, fire 500 concurrent requests at it, and count DB queries with and without `@Cacheable(sync = true)`.
  - **Avalanche:** cache 1,000 courses with the same TTL and watch them all expire together. Then add jitter (`30 min + random 1–5 min`) and compare.
  - **Redis down:** run `docker stop redis` during a load test. Add short Lettuce timeouts, a `CacheErrorHandler` that logs and falls through to the DB, and a Resilience4j circuit breaker.
  - **Done when:** every experiment has a before/after number, and the API keeps answering (more slowly) with Redis stopped.
- [ ] **Phase 6 — L1 + L2 across two instances**
  - Add Caffeine (`maximumSize(10_000)`, `expireAfterWrite(2 min)`) in front of Redis, checking L1 → L2 → DB.
  - Run two app instances behind nginx (or Compose with two replicas).
  - On update, publish the changed ID on a Redis Pub/Sub channel. Each instance listens and evicts that ID from its own Caffeine cache.
  - **Done when:** an update through instance 1 is visible through instance 2 straight away, and you can explain what happens if a Pub/Sub message is missed (the L1 TTL limits how long it stays stale).
- [ ] **Phase 7 — Observe and write up**
  - Add Actuator + Micrometer and expose `/actuator/metrics/cache.gets` (filtered by `result=hit` and `miss`), `cache.evictions` and HTTP latency. Optionally add Prometheus + Grafana in Compose.
  - Write a README with an architecture diagram, the strategy and TTL chosen for each cache and why, and a before/after table: p95 latency, requests/sec and DB queries/sec for phases 1, 2 and 6.
  - **Done when:** someone could clone the repo, run `docker compose up` and reproduce your numbers, and the README reads like an interview answer.
- [ ] **Stretch — Frontend and HTTP caching**
  - Build a small React page listing courses with TanStack Query (`staleTime: 60_000`), plus an edit form whose mutation calls `invalidateQueries({ queryKey: ['course', id] })`.
  - Add `ShallowEtagHeaderFilter` (or return `ResponseEntity.ok().eTag(...)`) and confirm in DevTools that a repeat request returns `304 Not Modified`.
  - **Done when:** you can point at each layer in the section 10 diagram and show it working in your own project.

**Done when** you can explain every choice in the project out loud: why this strategy, why this TTL, and what happens when Redis dies.
