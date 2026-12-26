import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 6, sections 6.1–6.4 and 6.9, with Questions from its
 * interview bank, Q104–116 and Q125 (ADR-0001). Nothing here may contradict
 * them; new facts go back into them.
 */

const timeline = timelineVisual({
  'lost-update': {
    title: 'count++ on two threads',
    ends: ['count = 5', 'count = 6?'],
    events: [
      { id: 'a-read', at: 0.06, label: 'A reads 5', tone: 'blue' },
      { id: 'b-read', at: 0.24, label: 'B reads 5', tone: 'violet' },
      { id: 'a-write', at: 0.52, label: 'A writes 6', tone: 'blue' },
      { id: 'b-write', at: 0.78, label: 'B writes 6', detail: 'an update lost', tone: 'rose' },
    ],
    caption: 'count++ is a read, an add and a write. volatile doesn’t make it atomic; a lock or an AtomicInteger does.',
  },
})

const board = boardVisual({
  'happens-before': {
    title: 'Happens-before',
    items: [
      { id: 'program', name: 'Program order', detail: 'Within one thread, each action before the next', tone: 'paper' },
      { id: 'monitor', name: 'Unlock → later lock', detail: 'Of the same monitor', tone: 'blue' },
      { id: 'volatile', name: 'volatile write → read', detail: 'Of the same field', tone: 'green' },
      { id: 'thread', name: 'start() and join()', detail: 'Into and out of a thread', tone: 'violet' },
      { id: 'juc', name: 'java.util.concurrent', detail: 'Queue put → take; Future done → get', tone: 'orange' },
    ],
    caption: 'If A happens-before B, B sees everything A did. The relationship is transitive.',
  },
  locks: {
    title: 'Choosing a lock',
    items: [
      { id: 'sync', name: 'synchronized', detail: 'Mutual exclusion + visibility; reentrant', mark: 'DEFAULT', markTone: 'green', tone: 'green' },
      { id: 'reentrant', name: 'ReentrantLock', detail: 'tryLock, timeouts, fairness, Conditions', tone: 'blue' },
      { id: 'rw', name: 'ReadWriteLock', detail: 'Many readers or one writer', tone: 'violet' },
      { id: 'stamped', name: 'StampedLock', detail: 'Optimistic reads; not reentrant', tone: 'orange' },
      { id: 'atomic', name: 'AtomicInteger, LongAdder', detail: 'Lock-free CAS; LongAdder for hot counters', tone: 'paper' },
    ],
    caption: 'Default to synchronized; reach for the others when you need one of their features.',
  },
})

const flow = cacheFlowVisual({
  deadlock: {
    title: 'A circular wait',
    nodes: [
      { id: 't1', name: 'Transfer 1', sub: 'holds A', tone: 'blue' },
      { id: 'a', name: 'Lock A', holds: 'T1', tone: 'paper' },
      { id: 'b', name: 'Lock B', holds: 'T2', tone: 'paper' },
      { id: 't2', name: 'Transfer 2', sub: 'holds B', tone: 'violet' },
    ],
    arrows: [
      { from: 't1', to: 'b', label: 'wants B', tone: 'rose' },
      { from: 't2', to: 'a', label: 'wants A', tone: 'rose' },
    ],
    caption: 'Each holds one lock and waits for the other’s. Taking locks in one global order breaks the circle.',
  },
})

export const javaThreadsAndLocks: TechnicalTopic = {
  kind: 'technical',
  id: 'java-threads-and-locks',
  title: 'Threads, Locks and the Memory Model',
  summary: 'Thread lifecycle and interruption, the Java Memory Model and volatile, locks, atomics and deadlock.',
  steps: [
    {
      id: 'threads',
      heading: 'Threads and their lifecycle',
      explanation:
        'Threads **share the heap**; each has its own stack. Calling `start()` creates a new thread that runs `run()`; calling `run()` yourself is an ordinary call on the **current** thread. `Callable` returns a value and may throw; `Runnable` does neither.\n\nStates: NEW, RUNNABLE, BLOCKED (waiting for a monitor), WAITING, TIMED_WAITING and TERMINATED. **Daemon** threads don’t keep the JVM alive.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `new Thread(() -> process(batch)).start();          // a Runnable lambda
Thread.ofPlatform().name("importer").start(task);  // builder (Java 21)
executor.submit(() -> priceFor(sku));               // a pool: the normal way
Thread.ofVirtual().start(task);                     // a virtual thread`,
      },
    },
    {
      id: 'interruption',
      heading: 'Interruption',
      explanation:
        '`interrupt()` politely asks a thread to stop by setting a flag. Blocking calls like `sleep`, `wait` and `take` respond by throwing `InterruptedException` and **clearing** the flag.\n\nCode that catches it should stop, or restore the flag so callers can see the request.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `try {
    Order o = queue.take();
    fulfil(o);
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();   // restore the flag
}`,
      },
    },
    {
      id: 'happens-before',
      heading: 'The Java Memory Model',
      explanation:
        'CPUs cache values and compilers **reorder** instructions, so without rules a thread might never see a flag another thread set. The JMM defines **happens-before**: if A happens-before B, B sees everything A did.\n\nA **data race** is two threads touching one variable, at least one writing, with no happens-before order between them.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'volatile',
      heading: 'volatile',
      explanation:
        '`volatile` guarantees **visibility** and **ordering**, and makes `long` and `double` reads and writes atomic. It does **not** make compound actions atomic: `count++` on a volatile is still a race. Use it for flags and published references.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `private volatile boolean running = true;
void stop() { running = false; }
void loop() { while (running) pollQueue(); }
// without volatile, loop() might never see the change`,
      },
    },
    {
      id: 'lost-update',
      heading: 'Lost updates and CAS',
      explanation:
        '`count++` loses updates under concurrency. A lock fixes it, but **compare-and-swap** is lighter: one CPU instruction that replaces a value only if it still holds what you expected. `AtomicInteger` retries CAS in a loop; `LongAdder` spreads updates across cells and scales far better for hot counters.\n\nCAS’s weakness is **ABA**: A to B and back to A goes unnoticed. `AtomicStampedReference` adds a version.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'synchronized',
      heading: 'synchronized and wait',
      explanation:
        'Every object has a **monitor**. `synchronized` gives mutual exclusion and visibility, and is **reentrant**. An instance method locks `this`; a `static synchronized` one locks the `Class`. Lock on a private object, and keep the locked region small.\n\n`wait()` releases the monitor; `sleep()` keeps its locks. Always call `wait` in a **loop** that rechecks the condition.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `private final Object lock = new Object();

synchronized (lock) {
    while (queue.isEmpty()) lock.wait();   // a loop: wake-ups can be spurious
    return queue.poll();
}

if (rlock.tryLock(500, TimeUnit.MILLISECONDS)) {
    try { transfer(from, to, amount); } finally { rlock.unlock(); }
} else { throw new BusyException(); }`,
      },
    },
    {
      id: 'locks',
      heading: 'Explicit locks and atomics',
      explanation:
        '`ReentrantLock` adds `tryLock`, interruptible waits, fairness and several conditions, but you must unlock in `finally`. `ReadWriteLock` lets many readers in at once. `StampedLock` reads optimistically and checks a stamp afterwards.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'deadlock',
      heading: 'Deadlock, livelock and starvation',
      explanation:
        'Deadlock needs mutual exclusion, hold-and-wait, no preemption and a **circular wait**. Break the circle by taking locks in a **global order**. Detect one with a thread dump (`jcmd <pid> Thread.print`): “Found one Java-level deadlock”.\n\n**Livelock** is threads reacting to each other forever; **starvation** is a thread that never wins the lock.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'java-thr-run',
      prompt: 'What happens if you call thread.run() instead of thread.start()?',
      options: ['Nothing runs', 'run() executes on the current thread, like any method', 'It throws', 'A new thread starts'],
      answer: 'run() executes on the current thread, like any method',
      explanation: 'Only start() creates a new thread.',
      stepId: 'threads',
    },
    {
      id: 'java-thr-interrupt',
      prompt: 'You catch InterruptedException and can’t stop right away. What should you do?',
      options: ['Ignore it', 'Call System.exit', 'Call Thread.currentThread().interrupt() to restore the flag', 'Throw a RuntimeException always'],
      answer: 'Call Thread.currentThread().interrupt() to restore the flag',
      explanation: 'Throwing InterruptedException cleared the flag.',
      stepId: 'interruption',
    },
    {
      id: 'java-thr-data-race',
      prompt: 'What is a data race?',
      options: ['A deadlock', 'A slow lock', 'Two threads access one variable, at least one writes, with no happens-before order', 'Two threads read the same variable'],
      answer: 'Two threads access one variable, at least one writes, with no happens-before order',
      explanation: 'Race-free programs behave as if sequential.',
      stepId: 'happens-before',
    },
    {
      id: 'java-thr-volatile-atomic',
      prompt: 'Does volatile make count++ thread-safe?',
      options: ['Only on 64-bit JVMs', 'No: count++ is a read, an add and a write', 'Only for longs', 'Yes'],
      answer: 'No: count++ is a read, an add and a write',
      explanation: 'Use a lock or an AtomicInteger.',
      stepId: 'volatile',
    },
    {
      id: 'java-thr-longadder',
      prompt: 'Many threads update one counter. Which scales best?',
      options: ['LongAdder', 'AtomicLong', 'A synchronized long', 'A volatile long'],
      answer: 'LongAdder',
      explanation: 'It spreads updates across cells and sums them on read.',
      stepId: 'lost-update',
    },
    {
      id: 'java-thr-aba',
      prompt: 'What is the ABA problem?',
      options: ['A memory leak', 'A value changes A → B → A and a CAS expecting A wrongly succeeds', 'Two threads lock A and B', 'An array bounds error'],
      answer: 'A value changes A → B → A and a CAS expecting A wrongly succeeds',
      explanation: 'AtomicStampedReference adds a version number.',
      stepId: 'lost-update',
    },
    {
      id: 'java-thr-wait-sleep',
      prompt: 'How does wait() differ from sleep()?',
      options: ['sleep releases locks', 'wait releases the monitor; sleep keeps any locks', 'wait doesn’t need a lock', 'They are the same'],
      answer: 'wait releases the monitor; sleep keeps any locks',
      explanation: 'You must hold the monitor to call wait.',
      stepId: 'synchronized',
    },
    {
      id: 'java-thr-wait-loop',
      prompt: 'Why call wait() inside a while loop?',
      options: ['wait returns immediately otherwise', 'For performance', 'Wake-ups can be spurious, and another thread may take the item first', 'The compiler requires it'],
      answer: 'Wake-ups can be spurious, and another thread may take the item first',
      explanation: 'Recheck the condition every time you wake.',
      stepId: 'synchronized',
    },
    {
      id: 'java-thr-unlock',
      prompt: 'Where must ReentrantLock.unlock() go?',
      options: ['At the end of the try', 'In a catch block', 'Nowhere: it unlocks itself', 'In a finally block'],
      answer: 'In a finally block',
      explanation: 'Unlike synchronized, it isn’t released automatically.',
      stepId: 'locks',
    },
    {
      id: 'java-thr-deadlock-fix',
      prompt: 'Two transfers deadlock locking accounts in opposite orders. What’s the standard fix?',
      options: ['Always take locks in one global order, such as by account id', 'Add Thread.sleep', 'Use more threads', 'Use volatile'],
      answer: 'Always take locks in one global order, such as by account id',
      explanation: 'That removes the circular wait.',
      stepId: 'deadlock',
    },
  ],
}
