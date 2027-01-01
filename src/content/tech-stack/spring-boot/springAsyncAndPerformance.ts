import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 8, sections 8.7–8.10, with Questions from its
 * interview bank, Q136–145 (ADR-0001). Nothing here may contradict them; new
 * facts go back into them.
 */

const board = boardVisual({
  'async-caveats': {
    title: '@Async caveats',
    items: [
      { id: 'future', name: 'Return CompletableFuture', detail: 'void methods only log failures by default', tone: 'blue' },
      { id: 'bounded', name: 'A bounded executor', detail: 'Boot’s default queue is unbounded', tone: 'orange' },
      { id: 'context', name: 'Outside the caller’s tx', detail: 'And outside its security context', tone: 'violet' },
      { id: 'self', name: 'Self-invocation', detail: 'Bypasses @Async, like every proxy', tone: 'rose' },
      { id: 'durable', name: 'Lost on a crash', detail: 'Must-not-lose work: a durable queue', tone: 'paper' },
    ],
    caption: 'Async work runs in memory: fine for an email, wrong for a payment.',
  },
  scheduled: {
    title: 'Every instance runs every job',
    items: [
      { id: 'problem', name: '3 instances', detail: 'The nightly report goes out three times', mark: 'BUG', markTone: 'rose', tone: 'rose' },
      { id: 'shedlock', name: 'ShedLock', detail: 'A lock in a shared database', mark: 'FIX', markTone: 'green', tone: 'green' },
      { id: 'skip', name: 'Idempotent + SKIP LOCKED', detail: 'Jobs claim their own work', mark: 'FIX', markTone: 'green', tone: 'blue' },
      { id: 'external', name: 'EventBridge, CronJob', detail: 'Move the schedule out of the app', mark: 'FIX', markTone: 'green', tone: 'violet' },
    ],
    caption: 'Always give cron jobs an explicit zone, so daylight-saving changes behave predictably.',
  },
  performance: {
    title: 'Faster start-up',
    items: [
      { id: 'trim', name: 'Trim dependencies', holds: '1', tone: 'paper' },
      { id: 'lazy', name: 'Lazy initialisation', detail: 'With its trade-offs', holds: '2', tone: 'blue' },
      { id: 'cds', name: 'CDS and the AOT cache', detail: 'Records class loading from a training run', holds: '3', tone: 'violet' },
      { id: 'aot', name: 'Spring AOT', detail: 'Bean definitions computed at build', holds: '4', tone: 'green' },
      { id: 'native', name: 'GraalVM native image', detail: 'Tens of ms; long builds, limits', holds: '5', tone: 'orange' },
    ],
    caption: 'In increasing order of effort and effect. /actuator/startup shows which beans are slow.',
  },
})

const compare = compareVisual({
  concurrency: {
    title: 'Virtual threads or WebFlux',
    sides: [{ name: 'MVC + virtual', holds: 'VT', tone: 'green' }, { name: 'WebFlux', holds: 'RX', tone: 'violet' }],
    rows: [
      { id: 'style', label: 'Code style', values: ['Ordinary blocking', 'Mono and Flux'] },
      { id: 'enable', label: 'Turn on', values: ['One property', 'A new stack'], win: 0 },
      { id: 'data', label: 'Data access', values: ['JPA, JDBC', 'R2DBC: never block'] },
      { id: 'strength', label: 'Shines at', values: ['Most business APIs', 'Streaming, back-pressure'] },
      { id: 'limit', label: 'New bottleneck', values: ['The DB pool', 'Any blocking call'] },
    ],
    caption: 'For most business APIs, MVC with virtual threads is the simpler choice.',
  },
})

export const springAsyncAndPerformance: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-async-and-performance',
  title: 'Async, Caching and Performance',
  summary: '@Async and @Scheduled, the cache abstraction, virtual threads against WebFlux, start-up and rate limits.',
  steps: [
    {
      id: 'async',
      heading: '@Async',
      explanation:
        'With `@EnableAsync`, an `@Async` method is submitted to an executor through a proxy, and the caller carries on. Give important work its own **bounded** executor.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Async("mailExecutor")
public CompletableFuture<Receipt> sendConfirmation(Order order) {
    return CompletableFuture.completedFuture(mailer.send(order));
}`,
      },
    },
    {
      id: 'async-caveats',
      heading: 'What @Async doesn’t give you',
      explanation:
        'A `void` async method sends exceptions to an `AsyncUncaughtExceptionHandler` that only logs by default, so register one that records a metric too. Async work runs outside the caller’s transaction and security context, and is lost on a crash.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scheduled',
      heading: '@Scheduled',
      explanation:
        '`fixedRate` runs start to start, `fixedDelay` end to start, and `cron` on a calendar. All scheduled methods share **one** thread by default.\n\nThe real issue is scaling: every instance runs every job.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'caching',
      heading: 'Caching',
      explanation:
        '`@Cacheable` runs the method only on a miss; `@CachePut` always runs and refreshes the entry; `@CacheEvict` removes it. **Caffeine** keeps a copy per instance, fast but able to disagree; **Redis** shares one cache, at a network hop.\n\nThe hard part is **invalidation**: always set a TTL, evict on change, cache immutable DTOs, and use `sync = true` against stampedes.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Cacheable(cacheNames = "products", key = "#sku", sync = true)
public ProductView product(String sku) { return catalogue.load(sku); }  // only on a miss

@CachePut(cacheNames = "products", key = "#result.sku")
public ProductView update(UpdateProduct command) { ... }               // runs, then refreshes

@CacheEvict(cacheNames = "products", key = "#sku")
public void delete(String sku) { ... }`,
      },
    },
    {
      id: 'concurrency',
      heading: 'Virtual threads or WebFlux',
      explanation:
        'Tomcat’s 200 platform threads run out long before CPU on a waiting-heavy service. **Virtual threads** keep blocking code and lift the limit with `spring.threads.virtual.enabled: true`. **WebFlux** uses a few event-loop threads and reactive code end to end; its rule is **never block**, or move blocking work to `Schedulers.boundedElastic()`.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'performance',
      heading: 'Start-up time and memory',
      explanation:
        'Start-up time and memory matter for autoscaling and serverless. The options run from trimming dependencies to compiling a GraalVM native image.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rate-limits',
      heading: 'Rate limiting and memory growth',
      explanation:
        'Coarse limits belong at the edge; per-customer ones in the gateway or service. The **token bucket** allows bursts and refills steadily. Counters must be **shared** (Bucket4j or Spring Cloud Gateway with Redis), or ten instances allow ten times the limit.\n\nMemory that keeps growing in Spring apps is usually unbounded caches, huge persistence contexts, unbounded queues, leftover ThreadLocals or unbounded metric tags.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/problem+json

{ "title": "Rate limit exceeded", "status": 429 }`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-async-void',
      prompt: 'A void @Async method throws. What happens by default?',
      options: ['The caller gets the exception', 'The app crashes', 'The AsyncUncaughtExceptionHandler only logs it', 'It retries'],
      answer: 'The AsyncUncaughtExceptionHandler only logs it',
      explanation: 'Return CompletableFuture when the caller needs the failure.',
      stepId: 'async-caveats',
    },
    {
      id: 'spring-async-tx',
      prompt: 'Does an @Async method run inside its caller’s transaction?',
      options: ['Only with REQUIRED', 'Only if the caller is @Async too', 'No: it runs on another thread, outside it', 'Yes'],
      answer: 'No: it runs on another thread, outside it',
      explanation: 'It runs outside the caller’s security context too.',
      stepId: 'async-caveats',
    },
    {
      id: 'spring-async-default-queue',
      prompt: 'What is risky about Boot’s default task executor?',
      options: ['It is synchronous', 'Its queue is unbounded unless configured', 'It ignores @Async', 'It has one thread'],
      answer: 'Its queue is unbounded unless configured',
      explanation: 'Give important work its own bounded executor.',
      stepId: 'async',
    },
    {
      id: 'spring-async-scheduled-scale',
      prompt: 'Three instances each have @Scheduled nightly reports. How many go out?',
      options: ['One', 'None', 'It depends on the cron', 'Three'],
      answer: 'Three',
      explanation: 'Use ShedLock, idempotent claiming, or an external scheduler.',
      stepId: 'scheduled',
    },
    {
      id: 'spring-async-cacheput',
      prompt: 'How does @CachePut differ from @Cacheable?',
      options: ['They are the same', 'It never runs the method', 'It evicts the entry', '@CachePut always runs the method and refreshes the entry'],
      answer: '@CachePut always runs the method and refreshes the entry',
      explanation: '@Cacheable runs it only on a miss.',
      stepId: 'caching',
    },
    {
      id: 'spring-async-caffeine',
      prompt: 'Ten instances use Caffeine for product data. What’s the risk after an update?',
      options: ['Ten separate copies that can disagree', 'A network hop per read', 'None', 'Data loss in Redis'],
      answer: 'Ten separate copies that can disagree',
      explanation: 'Redis shares one cache; a TTL bounds the staleness.',
      stepId: 'caching',
    },
    {
      id: 'spring-async-webflux-block',
      prompt: 'What is the one strict rule of WebFlux?',
      options: ['Always use JPA', 'Never block inside a reactive pipeline', 'Use one thread per request', 'Avoid Mono'],
      answer: 'Never block inside a reactive pipeline',
      explanation: 'A blocking call stalls an event-loop thread and every request on it.',
      stepId: 'concurrency',
    },
    {
      id: 'spring-async-virtual-bottleneck',
      prompt: 'After enabling virtual threads, where does the bottleneck usually move?',
      options: ['Tomcat’s thread pool', 'Garbage collection', 'The database connection pool', 'The CPU'],
      answer: 'The database connection pool',
      explanation: 'Size pools deliberately and keep timeouts tight.',
      stepId: 'concurrency',
    },
    {
      id: 'spring-async-native',
      prompt: 'What does a GraalVM native image trade for millisecond start-up?',
      options: ['No garbage collection', 'Larger memory use', 'Long builds, reflection configuration and some library limits', 'Nothing'],
      answer: 'Long builds, reflection configuration and some library limits',
      explanation: 'CDS and the AOT cache are cheaper first steps.',
      stepId: 'performance',
    },
    {
      id: 'spring-async-shared-limit',
      prompt: 'Why must rate-limit counters be shared across instances?',
      options: ['Otherwise ten instances allow ten times the limit', 'For faster reads', 'Redis requires it', 'They needn’t be'],
      answer: 'Otherwise ten instances allow ten times the limit',
      explanation: 'Bucket4j or Spring Cloud Gateway with Redis.',
      stepId: 'rate-limits',
    },
  ],
}
