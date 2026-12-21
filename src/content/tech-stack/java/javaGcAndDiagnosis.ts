import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 7, sections 7.4–7.8, with Questions from its interview
 * bank, Q130–138 (ADR-0001). Nothing here may contradict them; new facts go
 * back into them.
 */

const flow = cacheFlowVisual({
  generations: {
    title: 'Generational collection',
    nodes: [
      { id: 'eden', name: 'Eden', sub: 'new objects', holds: 'most die', tone: 'green' },
      { id: 'survivor', name: 'Survivor', sub: 'young gen', tone: 'blue' },
      { id: 'old', name: 'Old gen', sub: 'promoted', tone: 'violet' },
    ],
    arrows: [
      { from: 'eden', to: 'survivor', label: 'minor GC copies survivors' },
      { from: 'survivor', to: 'old', label: 'survive enough: promote' },
      { from: 'old', to: 'old', label: 'major GC: costly', later: true, tone: 'rose' },
    ],
    caption: 'A minor collection costs about the number of survivors, so collecting a mostly-dead Eden is cheap.',
  },
})

const bars = barsVisual({
  collectors: {
    title: 'Typical pause times',
    scale: 'log',
    bars: [
      { id: 'parallel', name: 'Parallel', value: 300, label: '100s of ms', tone: 'orange' },
      { id: 'g1', name: 'G1 (default)', value: 30, label: '10s of ms', tone: 'blue' },
      { id: 'shen', name: 'Shenandoah', value: 2, label: 'very low', tone: 'violet' },
      { id: 'zgc', name: 'ZGC', value: 0.5, label: '< 1 ms', tone: 'green' },
    ],
    caption: 'Illustrative orders of magnitude on a large heap. Start with G1, and move to ZGC if GC shows up in your p99.',
  },
})

const board = boardVisual({
  references: {
    title: 'Reference strengths',
    items: [
      { id: 'strong', name: 'Strong', detail: 'Ordinary assignments: keep it alive', tone: 'blue' },
      { id: 'soft', name: 'Soft', detail: 'Cleared when memory runs low: caches', tone: 'green' },
      { id: 'weak', name: 'Weak', detail: 'Cleared at the next GC: WeakHashMap keys', tone: 'orange' },
      { id: 'phantom', name: 'Phantom', detail: 'Notice after collection: Cleaner', tone: 'violet' },
    ],
    caption: 'Cleaner builds on phantom references and replaces the deprecated finalize().',
  },
  jit: {
    title: 'What C2 does',
    items: [
      { id: 'inline', name: 'Inlining', detail: 'The key one: opens every other optimisation', mark: 'KEY', markTone: 'green', tone: 'green' },
      { id: 'escape', name: 'Escape analysis', detail: 'Skip heap allocation; drop unneeded locks', tone: 'blue' },
      { id: 'loops', name: 'Loops and dead code', detail: 'Unroll; one-implementation calls go direct', tone: 'violet' },
      { id: 'intrinsics', name: 'Intrinsics', detail: 'Hand-written code for arraycopy, Math', tone: 'orange' },
      { id: 'deopt', name: 'Deoptimisation', detail: 'A broken assumption falls back and recompiles', tone: 'rose' },
    ],
    caption: 'That’s why benchmarks need warm-up (use JMH), and a fresh service is slower for its first minutes.',
  },
  leaks: {
    title: 'An OutOfMemoryError',
    items: [
      { id: 'read', name: 'Read the message', detail: 'Heap, Metaspace, direct buffers, threads', holds: '1', tone: 'blue' },
      { id: 'capture', name: 'Capture evidence', detail: 'HeapDumpOnOutOfMemoryError, GC logs', holds: '2', tone: 'violet' },
      { id: 'trend', name: 'Read the trend', detail: 'Heap after GC creeping up: a leak', holds: '3', tone: 'orange' },
      { id: 'mat', name: 'Open the dump', detail: 'Eclipse MAT: dominators, path to GC roots', holds: '4', tone: 'green' },
      { id: 'fix', name: 'Fix and alert', detail: 'Bound caches, clear ThreadLocals, stream', holds: '5', tone: 'rose' },
    ],
    caption: 'A container kill leaves no Java message at all, only exit code 137.',
  },
})

export const javaGcAndDiagnosis: TechnicalTopic = {
  kind: 'technical',
  id: 'java-gc-and-diagnosis',
  title: 'Garbage Collection, the JIT and Diagnosis',
  summary: 'How GC finds live objects, generations and collectors, the JIT, sizing in containers, and leaks.',
  steps: [
    {
      id: 'gc-roots',
      heading: 'How garbage collection works',
      explanation:
        'Java doesn’t count references. An object is **live** if a chain of references reaches it from a **GC root**: a local in an active frame, a static field, an active thread, a JNI reference, a monitor in use. Anything unreachable is garbage, even groups that only point at each other.\n\nCollectors **mark** live objects, then reclaim the rest, usually compacting or copying survivors.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `class Node { Node other; }

void cycle() {
    Node a = new Node(), b = new Node();
    a.other = b; b.other = a;   // they point at each other...
}                                // ...but no root reaches them: garbage

System.gc();                     // only a request; tuned apps never need it`,
      },
    },
    {
      id: 'generations',
      heading: 'Generations',
      explanation:
        'The **generational hypothesis**: most objects die young. New objects go into **Eden**. A **minor** collection copies survivors into a survivor space, and objects that survive enough are **promoted** to the old generation. Collecting the old generation is far more expensive.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'collectors',
      heading: 'Choosing a collector',
      explanation:
        '**G1**, the default, collects the most garbage-filled regions first against a pause target (200 ms by default). **ZGC** marks and moves objects while the application runs, with sub-millisecond pauses whatever the heap size. **Parallel** suits throughput-focused batch jobs.\n\nMany apparent GC problems are really allocation-rate or heap-size problems.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'references',
      heading: 'Soft, weak and phantom',
      explanation:
        'You can choose how strongly you hold an object. **Soft** references suit memory-sensitive caches; **weak** ones suit `WeakHashMap` keys and listener registries; **phantom** ones tell you after collection, for cleaning up native resources.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'jit',
      heading: 'The JIT compiler',
      explanation:
        '**Tiered compilation** sends hot methods to **C1** (quick, lightly optimised, with profiling) and the hottest to **C2**, which optimises aggressively from the profile. C2 speculates; if an assumption breaks, it **deoptimises**.\n\nCDS and AOT caches, and GraalVM native images, attack the start-up cost.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'containers',
      heading: 'Sizing the JVM in containers',
      explanation:
        'Since Java 10 the JVM is **container-aware**, but by default it gives the heap only **25%** of the container’s memory. About 70–80% is a common setting. Leave headroom for Metaspace, stacks, the code cache and direct buffers.\n\nIf the whole process exceeds the limit, the container is killed with **exit code 137** and no Java error.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `java -XX:MaxRAMPercentage=75 \\
     -XX:+UseG1GC \\
     -XX:+HeapDumpOnOutOfMemoryError \\
     -XX:+ExitOnOutOfMemoryError \\
     -Xlog:gc* \\
     -jar app.jar`,
      },
    },
    {
      id: 'leaks',
      heading: 'Leaks and OutOfMemoryError',
      explanation:
        'GC frees only **unreachable** objects, so a Java leak is an object still reachable but never used again: unbounded caches or static maps, `ThreadLocal`s never removed, listeners never unregistered, mutated `HashMap` keys, unclosed resources, class-loader leaks, huge result sets.\n\nWhen an `OutOfMemoryError` comes, work from evidence. Java Flight Recorder shows where allocations come from.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stuck',
      heading: 'Pinned CPU or hung requests',
      explanation:
        'Find the busy thread with `top -H -p <pid>`, convert its id to hex, and take several **thread dumps** a few seconds apart. The same frames each time mean a hot loop; many threads `BLOCKED` on one lock mean contention; threads all waiting for a connection mean an exhausted pool or a slow downstream with no timeout.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `top -H -p 4211                 # busiest native thread: 4290
printf '%x\\n' 4290             # 10c2: find nid=0x10c2 in the dump
jcmd 4211 Thread.print         # repeat a few seconds apart
jcmd 4211 GC.class_histogram   # quick look at what fills the heap
jcmd 4211 JFR.start            # ~1–2% overhead`,
      },
    },
  ],
  questions: [
    {
      id: 'java-gc-cycle',
      prompt: 'Two objects reference only each other. Are they collected?',
      options: ['Yes: no GC root reaches them', 'No: they have references', 'Only with System.gc()', 'Only in the old generation'],
      answer: 'Yes: no GC root reaches them',
      explanation: 'Java traces from roots instead of counting references.',
      stepId: 'gc-roots',
    },
    {
      id: 'java-gc-root',
      prompt: 'Which is a GC root?',
      options: ['A local variable in an active stack frame', 'Any object in the old generation', 'An object with a finalize method', 'Every object in Eden'],
      answer: 'A local variable in an active stack frame',
      explanation: 'Static fields, active threads and JNI references are roots too.',
      stepId: 'gc-roots',
    },
    {
      id: 'java-gc-minor',
      prompt: 'Why is a minor collection of a mostly-dead Eden cheap?',
      options: ['Its cost depends on the number of survivors', 'It skips marking', 'Eden is tiny', 'It runs on another machine'],
      answer: 'Its cost depends on the number of survivors',
      explanation: 'Most objects die young, so few are copied.',
      stepId: 'generations',
    },
    {
      id: 'java-gc-zgc',
      prompt: 'A low-latency service sees GC pauses in its p99. Which collector fits?',
      options: ['ZGC', 'Serial', 'Parallel', 'None: call System.gc()'],
      answer: 'ZGC',
      explanation: 'It moves objects while the application runs, with sub-millisecond pauses.',
      stepId: 'collectors',
    },
    {
      id: 'java-gc-soft',
      prompt: 'Which reference type suits a memory-sensitive cache?',
      options: ['Soft', 'Strong', 'Phantom', 'Weak'],
      answer: 'Soft',
      explanation: 'Soft references are cleared only when memory runs low.',
      stepId: 'references',
    },
    {
      id: 'java-gc-warmup',
      prompt: 'Why do Java benchmarks need warm-up?',
      options: ['The JIT optimises hot code only after profiling it', 'The heap starts empty', 'Class loading is random', 'They don’t'],
      answer: 'The JIT optimises hot code only after profiling it',
      explanation: 'Use JMH.',
      stepId: 'jit',
    },
    {
      id: 'java-gc-25',
      prompt: 'By default, how much of a container’s memory does the JVM use for the heap?',
      options: ['25%', '75%', '100%', '50%'],
      answer: '25%',
      explanation: 'Raise it with -XX:MaxRAMPercentage, leaving headroom.',
      stepId: 'containers',
    },
    {
      id: 'java-gc-137',
      prompt: 'A Java container dies with exit code 137 and no Java error. What happened?',
      options: ['The whole process exceeded the container’s memory limit and was killed', 'A StackOverflowError', 'A heap OutOfMemoryError', 'A deadlock'],
      answer: 'The whole process exceeded the container’s memory limit and was killed',
      explanation: 'Leave room for non-heap memory.',
      stepId: 'containers',
    },
    {
      id: 'java-gc-leak',
      prompt: 'What is a memory leak in Java?',
      options: ['An object still reachable but never used again', 'An unreachable object', 'Memory the GC forgot', 'A native crash'],
      answer: 'An object still reachable but never used again',
      explanation: 'GC can only free unreachable objects.',
      stepId: 'leaks',
    },
    {
      id: 'java-gc-blocked',
      prompt: 'Thread dumps show many threads BLOCKED on one lock. What does it mean?',
      options: ['Lock contention', 'A hot loop', 'A memory leak', 'GC pressure'],
      answer: 'Lock contention',
      explanation: 'The same frames in every dump would mean a hot loop.',
      stepId: 'stuck',
    },
  ],
}
