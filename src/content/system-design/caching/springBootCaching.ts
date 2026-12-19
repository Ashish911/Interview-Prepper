import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 8 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const caller: FlowNode = { id: 'caller', name: 'Controller', tone: 'violet' }
const proxy: FlowNode = { id: 'proxy', name: 'Spring proxy', sub: 'AOP', tone: 'orange' }
const cache = (holds: string): FlowNode => ({ id: 'cache', name: 'Cache', sub: 'courses', holds, tone: 'blue' })
const service: FlowNode = { id: 'service', name: 'CourseService', sub: 'your bean', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'through-the-proxy': {
    title: '@Cacheable: a hit',
    nodes: [caller, proxy, cache('7'), service],
    arrows: [
      { from: 'caller', to: 'proxy', label: 'getCourse(7)' },
      { from: 'proxy', to: 'cache', label: 'get 7: hit', tone: 'green' },
      { from: 'proxy', to: 'caller', label: 'cached course' },
    ],
    caption: 'The proxy answers from the cache. The method body never runs.',
  },
  'proxy-trap': {
    title: 'The self-invocation trap',
    nodes: [caller, proxy, cache('—'), service],
    arrows: [
      { from: 'caller', to: 'proxy', label: 'getCourseSummary(7)' },
      { from: 'proxy', to: 'service', label: 'not cached: run it' },
      { from: 'service', to: 'service', label: 'this.getCourse(7)', tone: 'rose' },
    ],
    caption: 'The inner call never passes through the proxy, so the cache is never consulted.',
  },
  'two-level': {
    title: 'L1 + L2',
    nodes: [
      { id: 'app1', name: 'App 1', holds: 'L1', tone: 'blue' },
      { id: 'redis', name: 'Redis', sub: 'L2', holds: 'shared', tone: 'green' },
      { id: 'app2', name: 'App 2', holds: 'L1', tone: 'blue' },
    ],
    arrows: [
      { from: 'app1', to: 'redis', label: 'L1 miss → L2' },
      { from: 'redis', to: 'app2', label: 'pub/sub: evict L1', later: true, tone: 'orange' },
    ],
    caption: 'Caffeine as L1 with maximumSize and expireAfterWrite; Redis as L2; pub/sub evicts other L1 copies.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  'condition-unless': {
    title: 'When each is checked',
    ends: ['call', 'cached?'],
    events: [
      { id: 'condition', at: 0.08, label: 'condition', detail: 'before the call', tone: 'blue' },
      { id: 'sync', at: 0.3, label: 'sync = true', detail: 'one thread per key loads', tone: 'green' },
      { id: 'run', at: 0.55, label: 'method runs', tone: 'paper' },
      { id: 'unless', at: 0.88, label: 'unless', detail: 'after: sees #result', tone: 'violet' },
    ],
    caption: 'sync = true is a stampede guard within one JVM. It can’t be combined with unless.',
  },
})

const compare = compareVisual({
  serialization: {
    title: 'Serialize as JSON',
    sides: [{ name: 'JSON', holds: '{ }', tone: 'green' }, { name: 'JDK', holds: 'bin', tone: 'rose' }],
    rows: [
      { id: 'cli', label: 'Readable in redis-cli', values: ['Yes', 'No'], win: 0 },
      { id: 'langs', label: 'Other languages', values: ['Yes', 'Java only'], win: 0 },
      { id: 'risk', label: 'Deserialization', values: ['Allow-list your types', 'Known JDK risks'], win: 0 },
    ],
    caption: 'Redis stores bytes. Prefer JSON, and be explicit about which types may be deserialized.',
  },
})

export const springBootCaching: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-boot-caching',
  title: 'Caching in Spring Boot',
  summary: 'The cache annotations, the proxy trap, TTLs, serialization and a two-level cache.',
  steps: [
    {
      id: 'two-levels',
      heading: 'Annotations or RedisTemplate',
      explanation:
        'Spring offers two levels of control. The **cache abstraction** (`@EnableCaching` plus annotations) handles everyday caching. **`RedisTemplate`** gives you raw access to Redis commands, structures and Lua scripts.\n\n**Setup:** add `spring-boot-starter-data-redis`, set `spring.data.redis.host` and `port`, and put `@EnableCaching` on a config class.',
      callout: {
        kind: 'key-idea',
        text: 'Locally, run Redis in Docker (or valkey/valkey), and pin a version rather than using latest.',
      },
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker run -d -p 6379:6379 redis:7`,
      },
    },
    {
      id: 'three-annotations',
      heading: 'The three annotations',
      explanation:
        '**`@Cacheable`** runs the method only on a miss: it returns the cached value, or stores the result. Use it on reads.\n\n**`@CachePut`** always runs the method and overwrites the entry with its result: updates that return the new object. **`@CacheEvict`** always runs and removes one key, or every key with `allEntries = true`: updates and deletes.',
      callout: {
        kind: 'watch-out',
        text: 'allEntries = true on a busy cache empties it at once, which can trigger an avalanche.',
      },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Cacheable(value = "courses", key = "#id", sync = true)
public Course getCourse(Long id) { return repo.findById(id).orElseThrow(); }

@CachePut(value = "courses", key = "#id")
public Course updateCourse(Long id, CourseDto dto) { /* save */ }

@CacheEvict(value = "courses", key = "#id")
public void deleteCourse(Long id) { repo.deleteById(id); }`,
      },
    },
    {
      id: 'through-the-proxy',
      heading: 'It works through a proxy',
      explanation:
        'Caching annotations work through a **Spring AOP proxy** that wraps your bean. A call from another bean goes through the proxy, which checks the cache before deciding whether to run your method.\n\nOn a hit, your method doesn’t run at all.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'proxy-trap',
      heading: 'The proxy trap',
      explanation:
        'If `getCourseSummary()` calls `this.getCourse(id)` in the same class, the call bypasses the proxy and **nothing is cached**. The same applies to `private` methods.\n\nFixes: move the cached method into a separate bean, inject the bean into itself, or call the `CacheManager` directly.',
      callout: {
        kind: 'watch-out',
        text: 'The same trap affects @Transactional. It’s an interview favourite.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'condition-unless',
      heading: 'condition, unless and sync',
      explanation:
        '`condition` is checked **before** the call. `unless` is checked **after** it, so it can see `#result`.\n\n**`sync = true`** lets only one thread per key in a JVM load the value while the others wait. It’s your built-in stampede guard.',
      callout: {
        kind: 'watch-out',
        text: 'sync = true can’t be combined with unless, and it only protects within one instance.',
      },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'ttl-per-cache',
      heading: 'A TTL per cache',
      explanation:
        'Configure a `RedisCacheManager` with a default TTL, then override it per cache.\n\nHere every cache lives 30 minutes except `students`, which lives 10. Null values aren’t cached, and key names get a `v1:` prefix.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Bean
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
}`,
      },
    },
    {
      id: 'serialization',
      heading: 'Serialize as JSON',
      explanation:
        'Redis stores bytes, so objects need a serializer. Prefer **JSON** over JDK serialization: it’s readable in `redis-cli`, works across languages, and avoids JDK deserialization risks.\n\nBe explicit about which types may be deserialized.',
      callout: {
        kind: 'watch-out',
        text: 'Spring Data Redis 4.0 (Spring Boot 4) moved to Jackson 3, and the JSON serializer changed name. Check the upgrade guide for your version.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'two-level',
      heading: 'A two-level cache',
      explanation:
        '**Caffeine** handles L1 with `spring-boot-starter-cache` and `com.github.ben-manes.caffeine`: use `maximumSize` plus `expireAfterWrite`, and `refreshAfterWrite` for refresh-ahead.\n\nCombining it with Redis as L2 needs a composite cache manager or a small library, plus Pub/Sub messages to evict L1 copies on other instances.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'spring-cacheable',
      prompt: 'When does a @Cacheable method’s body run?',
      options: ['Only on a cache miss', 'On every call', 'Only on a cache hit', 'Only when the TTL expires'],
      answer: 'Only on a cache miss',
      explanation: 'On a hit the proxy returns the cached value. On a miss it runs the method and stores the result.',
      stepId: 'three-annotations',
    },
    {
      id: 'spring-cacheput',
      prompt: 'What does @CachePut do?',
      options: [
        'Always runs the method and overwrites the cache entry with its result',
        'Runs the method only on a miss',
        'Removes the entry from the cache',
        'Locks the key while the value loads',
      ],
      answer: 'Always runs the method and overwrites the cache entry with its result',
      explanation: '@CachePut suits updates that return the new object. @CacheEvict removes entries instead.',
      stepId: 'three-annotations',
    },
    {
      id: 'spring-self-invocation',
      prompt: 'getCourseSummary() calls this.getCourse(id), which is @Cacheable, in the same class. Why is nothing cached?',
      options: [
        'The self-call bypasses the Spring proxy that applies the caching',
        'Redis can’t cache objects from the same class',
        'The cache key is missing',
        '@Cacheable only works on private methods',
      ],
      answer: 'The self-call bypasses the Spring proxy that applies the caching',
      explanation: 'Caching works through an AOP proxy, and a call on this never passes through it. The same applies to private methods.',
      stepId: 'proxy-trap',
    },
    {
      id: 'spring-proxy-fix',
      prompt: 'Which of these fixes the self-invocation trap?',
      options: [
        'Move the cached method into a separate bean',
        'Make the cached method private',
        'Add allEntries = true',
        'Set sync = true',
      ],
      answer: 'Move the cached method into a separate bean',
      explanation: 'A call from another bean goes through the proxy. Self-injection or calling the CacheManager directly also work.',
      stepId: 'proxy-trap',
    },
    {
      id: 'spring-condition-unless',
      prompt: 'What is the difference between condition and unless on @Cacheable?',
      options: [
        'condition is checked before the call; unless after it, so it can see #result',
        'condition is checked after the call; unless before it',
        'They are aliases',
        'unless only works with sync = true',
      ],
      answer: 'condition is checked before the call; unless after it, so it can see #result',
      explanation: 'Because unless runs after the method, it can veto caching based on the result, e.g. unless = "#result == null".',
      stepId: 'condition-unless',
    },
    {
      id: 'spring-sync',
      prompt: 'What does @Cacheable(sync = true) protect against, and where?',
      options: [
        'A stampede on one key, within one JVM',
        'A stampede on one key, across every instance',
        'Stale data after an update',
        'Redis going down',
      ],
      answer: 'A stampede on one key, within one JVM',
      explanation: 'Only one thread per key in a JVM loads the value. Across instances you still need a distributed lock.',
      stepId: 'condition-unless',
    },
    {
      id: 'spring-json',
      prompt: 'Why prefer a JSON serializer over JDK serialization for Redis values?',
      options: [
        'It’s readable in redis-cli, works across languages and avoids JDK deserialization risks',
        'It’s the only format Redis accepts',
        'It makes values expire automatically',
        'It compresses values to half the size',
      ],
      answer: 'It’s readable in redis-cli, works across languages and avoids JDK deserialization risks',
      explanation: 'Redis stores bytes. JSON keeps them inspectable and portable. Be explicit about which types may be deserialized.',
      stepId: 'serialization',
    },
    {
      id: 'spring-all-entries',
      prompt: 'What is the risk of @CacheEvict(allEntries = true) on a busy cache?',
      options: [
        'It empties the cache at once, which can trigger an avalanche',
        'It evicts only one key',
        'It runs the method twice',
        'It disables the TTL',
      ],
      answer: 'It empties the cache at once, which can trigger an avalanche',
      explanation: 'Every key is gone together, so the next wave of requests all miss and hit the database.',
      stepId: 'three-annotations',
    },
  ],
}
