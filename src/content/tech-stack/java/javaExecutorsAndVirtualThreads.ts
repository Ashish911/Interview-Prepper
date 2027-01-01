import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 6, sections 6.5–6.8 and 6.10–6.11, with Questions from its
 * interview bank, Q52–53, Q64, Q117–124 and Q146–147 (ADR-0001). Nothing here
 * may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  'pool-rules': {
    title: 'A new task arrives',
    layers: [
      { id: 'core', name: '1. Core threads', note: 'Fewer than core running? Start one', tone: 'green' },
      { id: 'queue', name: '2. The queue', note: 'Otherwise, queue it', tone: 'blue', focus: true },
      { id: 'max', name: '3. Up to maximum', note: 'Only if the queue is full', tone: 'orange' },
      { id: 'reject', name: '4. Rejection policy', note: 'Throw, CallerRuns, or discard', tone: 'rose' },
    ],
    caption: 'So a pool with an unbounded queue never grows past its core size.',
  },
})

const board = boardVisual({
  completable: {
    title: 'CompletableFuture verbs',
    items: [
      { id: 'apply', name: 'thenApply', detail: 'Transform a value: like map', tone: 'blue' },
      { id: 'compose', name: 'thenCompose', detail: 'Chain another async call: like flatMap', tone: 'violet' },
      { id: 'combine', name: 'thenCombine', detail: 'Merge two independent futures', tone: 'green' },
      { id: 'all', name: 'allOf, anyOf', detail: 'Wait for many, or take the first', tone: 'orange' },
      { id: 'errors', name: 'exceptionally, handle', detail: 'Recover; see result and error', tone: 'rose' },
    ],
    caption: '...Async methods without an executor run on the common ForkJoinPool. For blocking I/O, pass your own.',
  },
  coordination: {
    title: 'Coordination tools',
    items: [
      { id: 'latch', name: 'CountDownLatch', detail: 'Wait until a count hits zero; single-use', tone: 'blue' },
      { id: 'barrier', name: 'CyclicBarrier', detail: 'A group meets, then all continue; resets', tone: 'violet' },
      { id: 'semaphore', name: 'Semaphore', detail: 'At most N at once: a rate-limited API', tone: 'green' },
      { id: 'queue', name: 'BlockingQueue', detail: 'put blocks when full: back-pressure', tone: 'orange' },
    ],
    caption: 'A poison-pill value tells a consumer to stop; send one per consumer.',
  },
  'virtual-rules': {
    title: 'Virtual thread rules',
    items: [
      { id: 'pool', name: 'One per task', detail: 'Never pool them', tone: 'green' },
      { id: 'io', name: 'I/O-bound only', detail: 'No help for CPU-bound work', tone: 'blue' },
      { id: 'limit', name: 'Guard scarce resources', detail: 'A Semaphore for 20 DB connections', tone: 'orange' },
      { id: 'tl', name: 'Small ThreadLocals', detail: 'There can be millions of threads', tone: 'violet' },
      { id: 'pin', name: 'Pinning', detail: 'Fixed for synchronized in JDK 24; JNI still pins', tone: 'rose' },
    ],
    caption: 'The JFR event jdk.VirtualThreadPinned reports pinning.',
  },
})

const compare = compareVisual({
  chm: {
    title: 'Synchronised or concurrent',
    sides: [{ name: 'synchronizedMap', holds: '1L', tone: 'orange' }, { name: 'ConcurrentHashMap', holds: 'CHM', tone: 'green' }],
    rows: [
      { id: 'reads', label: 'Reads', values: ['Take the lock', 'No lock'], win: 1 },
      { id: 'writes', label: 'Writes', values: ['One lock for all', 'Lock one bucket'], win: 1 },
      { id: 'nulls', label: 'null keys, values', values: ['Allowed', 'Refused'] },
      { id: 'size', label: 'size() under writes', values: ['Exact', 'An estimate'] },
      { id: 'compound', label: 'Atomic compound ops', values: ['No', 'merge, compute'], win: 1 },
    ],
    caption: 'Empty-bucket writes use a single CAS; threads arriving during a resize help move buckets.',
  },
})

const flow = cacheFlowVisual({
  virtual: {
    title: 'Mount and unmount',
    nodes: [
      { id: 'vt', name: 'Virtual', sub: 'millions', tone: 'violet' },
      { id: 'carrier', name: 'Carrier', sub: 'a few', tone: 'blue' },
      { id: 'heap', name: 'Heap', sub: 'saved stacks', tone: 'paper' },
      { id: 'io', name: 'I/O', tone: 'green' },
    ],
    arrows: [
      { from: 'vt', to: 'carrier', label: 'mount and run' },
      { from: 'carrier', to: 'io', label: 'blocking call' },
      { from: 'vt', to: 'heap', label: 'unmount: stack saved', later: true },
      { from: 'io', to: 'vt', label: 'ready: mount again', later: true, tone: 'green' },
    ],
    caption: 'When a virtual thread blocks, the JVM frees its carrier to run another. Each costs bytes to kilobytes.',
  },
})

export const javaExecutorsAndVirtualThreads: TechnicalTopic = {
  kind: 'technical',
  id: 'java-executors-and-virtual-threads',
  title: 'Executors, Async and Virtual Threads',
  summary: 'Thread pools, CompletableFuture, coordination tools, concurrent collections, ThreadLocal and virtual threads.',
  steps: [
    {
      id: 'pool-rules',
      heading: 'Executors and thread pools',
      explanation:
        'A platform thread is expensive: an OS thread with about 1 MB of reserved stack. Pools **reuse**, **cap** and **queue**. How `ThreadPoolExecutor` handles a new task explains most production surprises.\n\n`newFixedThreadPool` uses an **unbounded** queue that can fill memory; `newCachedThreadPool` allows unlimited threads. In production, use bounded queues, named threads and an explicit rejection policy.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'shutdown',
      heading: 'Sizing and shutting down',
      explanation:
        'Start CPU-bound pools at about the number of cores; I/O-bound work needs far more threads, or virtual threads.\n\n`shutdown()` stops new submissions and lets queued work finish; `shutdownNow()` also interrupts running tasks. Since Java 19 an `ExecutorService` works in try-with-resources.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `pool.shutdown();
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
    pool.shutdownNow();            // interrupt what's still running
}

try (var executor = Executors.newFixedThreadPool(8)) {
    executor.submit(task);
}   // closes and waits for you (Java 19+)`,
      },
    },
    {
      id: 'completable',
      heading: 'CompletableFuture',
      explanation:
        'A plain `Future` can only be checked or blocked on. `CompletableFuture` builds non-blocking pipelines. A failure skips later transformation steps until a handler, arriving wrapped in a `CompletionException`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'completable-code',
      heading: 'A dashboard in parallel',
      explanation: 'Orders depend on the customer, so they **compose**; credit is independent, so it **combines**. One timeout and one fallback cover the lot.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Executor io = Executors.newVirtualThreadPerTaskExecutor();

var customer = CompletableFuture.supplyAsync(() -> customers.get(id), io);
var orders = customer.thenCompose(c ->
        CompletableFuture.supplyAsync(() -> orderClient.forCustomer(c.id()), io));
var credit = CompletableFuture.supplyAsync(() -> creditClient.score(id), io);

CompletableFuture<Dashboard> dashboard = orders
        .thenCombine(credit, Dashboard::new)
        .orTimeout(2, TimeUnit.SECONDS)
        .exceptionally(ex -> Dashboard.unavailable());`,
      },
    },
    {
      id: 'coordination',
      heading: 'Coordination and producer–consumer',
      explanation:
        '`java.util.concurrent` ships ready-made tools. A bounded `BlockingQueue` handles all the locking for producer–consumer: `put` blocks when full, which is **back-pressure**, and `take` blocks when empty.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'chm',
      heading: 'ConcurrentHashMap',
      explanation:
        '`ConcurrentHashMap` scales where `Hashtable` and `synchronizedMap` queue every thread behind one lock. It refuses `null`, because `get(k) == null` would be ambiguous and checking with `containsKey` would race.\n\nUse its **atomic compound operations**, never check-then-act.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'chm-code',
      heading: 'Atomic, not check-then-act',
      explanation:
        '`merge` and `computeIfAbsent` happen as one step. `CopyOnWriteArrayList` copies its array on every write, which suits small, read-mostly lists such as listener registries.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `stock.merge(sku, -qty, Integer::sum);                                 // atomic
hitsByPage.computeIfAbsent(page, p -> new LongAdder()).increment();  // atomic

// Wrong: another thread can act between the two calls
if (!map.containsKey(k)) map.put(k, v);`,
      },
    },
    {
      id: 'threadlocal',
      heading: 'ThreadLocal and scoped values',
      explanation:
        'A `ThreadLocal` gives each thread its own value: Spring Security’s current user, the current transaction, the logging MDC. Pool threads live forever, so a value never `remove()`d can leak to the **next request**: a real security bug.\n\nJava 25’s **scoped values** are immutable, bound for one call, and can’t leak.',
      callout: { kind: 'watch-out', text: 'Always remove a ThreadLocal in a finally block.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `try { REQUEST_CONTEXT.set(ctx); chain.doFilter(request, response); }
finally { REQUEST_CONTEXT.remove(); }

ScopedValue.where(CURRENT_USER, user).run(() -> handle(request));`,
      },
    },
    {
      id: 'virtual',
      heading: 'Virtual threads',
      explanation:
        'Platform threads are scarce, so I/O-heavy servers run out of threads before CPU. **Virtual threads** (final in Java 21) keep plain blocking code: many run on a few **carrier** threads, and a blocked one is **unmounted**, freeing its carrier.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'virtual-rules',
      heading: 'Using virtual threads well',
      explanation:
        'One per task, never pooled. They help I/O-bound work only. Protect scarce resources with a `Semaphore`, because the bottleneck just moves downstream.\n\nStructured concurrency, still in preview in Java 25, treats related subtasks as one unit.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-exec-unbounded',
      prompt: 'A ThreadPoolExecutor has core 10, max 50 and an unbounded queue. How many threads can it run?',
      options: ['10: extra threads start only when the queue is full, and it never is', '50', '1', 'Unlimited'],
      answer: '10: extra threads start only when the queue is full, and it never is',
      explanation: 'Core threads, then queue, then up to max, then reject.',
      stepId: 'pool-rules',
    },
    {
      id: 'java-exec-shutdownnow',
      prompt: 'How does shutdownNow() differ from shutdown()?',
      options: ['It accepts new tasks', 'They are the same', 'It also interrupts running tasks and returns those not started', 'It waits longer'],
      answer: 'It also interrupts running tasks and returns those not started',
      explanation: 'shutdown lets queued work finish.',
      stepId: 'shutdown',
    },
    {
      id: 'java-exec-compose',
      prompt: 'Which CompletableFuture method chains a dependent async call?',
      options: ['thenApply', 'thenCombine', 'thenCompose', 'allOf'],
      answer: 'thenCompose',
      explanation: 'thenApply transforms a value; thenCombine merges two independent futures.',
      stepId: 'completable',
    },
    {
      id: 'java-exec-async-pool',
      prompt: 'supplyAsync(task) with no executor runs where?',
      options: ['The calling thread', 'A new thread each time', 'A virtual thread', 'The common ForkJoinPool'],
      answer: 'The common ForkJoinPool',
      explanation: 'For blocking I/O, always pass your own executor.',
      stepId: 'completable-code',
    },
    {
      id: 'java-exec-semaphore',
      prompt: 'At most 10 concurrent calls may go to a partner API. Which tool?',
      options: ['CyclicBarrier', 'Semaphore', 'CountDownLatch', 'volatile'],
      answer: 'Semaphore',
      explanation: 'acquire and release permits around each call.',
      stepId: 'coordination',
    },
    {
      id: 'java-exec-chm-null',
      prompt: 'Why does ConcurrentHashMap refuse null values?',
      options: ['get(k) == null would be ambiguous, and checking with containsKey would race', 'Nulls are slow', 'It uses arrays', 'For serialization'],
      answer: 'get(k) == null would be ambiguous, and checking with containsKey would race',
      explanation: 'Absent and mapped-to-null would look the same.',
      stepId: 'chm',
    },
    {
      id: 'java-exec-check-act',
      prompt: 'What’s wrong with if (!map.containsKey(k)) map.put(k, v) on a ConcurrentHashMap?',
      options: ['containsKey locks the map', 'Another thread can act between the two calls; use putIfAbsent or computeIfAbsent', 'It doesn’t compile', 'Nothing'],
      answer: 'Another thread can act between the two calls; use putIfAbsent or computeIfAbsent',
      explanation: 'Use the map’s atomic compound operations.',
      stepId: 'chm-code',
    },
    {
      id: 'java-exec-threadlocal-leak',
      prompt: 'Why must a ThreadLocal be removed after each request on a pool thread?',
      options: ['The thread is reused, so the next request could see the previous user’s data', 'For performance only', 'It needn’t be', 'ThreadLocals expire otherwise'],
      answer: 'The thread is reused, so the next request could see the previous user’s data',
      explanation: 'Clear it in a finally block.',
      stepId: 'threadlocal',
    },
    {
      id: 'java-exec-vt-cpu',
      prompt: 'Do virtual threads speed up CPU-bound work?',
      options: ['No: they help I/O-bound work only', 'Yes, greatly', 'Only on many cores', 'Only with pooling'],
      answer: 'No: they help I/O-bound work only',
      explanation: 'Use a fixed pool of platform threads for CPU-bound work.',
      stepId: 'virtual-rules',
    },
    {
      id: 'java-exec-vt-pool',
      prompt: 'Should you pool virtual threads?',
      options: ['Yes, like platform threads', 'Only for databases', 'Only in Spring', 'No: create one per task'],
      answer: 'No: create one per task',
      explanation: 'Pooling exists to ration expensive threads, and virtual threads are cheap.',
      stepId: 'virtual-rules',
    },
  ],
}
