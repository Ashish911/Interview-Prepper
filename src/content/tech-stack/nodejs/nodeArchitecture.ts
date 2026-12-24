import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 1 and
 * its Spring Boot comparison, with Questions from its interview bank, Q1–16
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  layers: {
    title: 'What Node is',
    layers: [
      { id: 'os', name: 'Operating system', note: 'Network I/O', tone: 'paper' },
      { id: 'libuv', name: 'libuv', note: 'Event loop and a small thread pool', tone: 'violet' },
      { id: 'v8', name: 'V8', note: 'The JavaScript engine from Chrome', tone: 'blue' },
      { id: 'stdlib', name: 'Standard library', note: 'fs, http, crypto, streams', tone: 'green' },
      { id: 'code', name: 'Your code', note: 'One thread', tone: 'orange', focus: true },
    ],
    caption: 'Your code runs on one thread. libuv hands file work to its thread pool and network work to the OS.',
  },
  phases: {
    title: 'One loop, five phases',
    layers: [
      { id: 'timers', name: 'timers', note: 'setTimeout, setInterval', tone: 'orange' },
      { id: 'pending', name: 'pending callbacks', tone: 'paper' },
      { id: 'poll', name: 'poll', note: 'I/O callbacks; waits here when idle', tone: 'blue', focus: true },
      { id: 'check', name: 'check', note: 'setImmediate', tone: 'green' },
      { id: 'close', name: 'close callbacks', tone: 'paper' },
    ],
    caption: 'The loop visits each phase in order, from timers at the bottom up to close, then starts again.',
  },
})

const flow = cacheFlowVisual({
  'io-elsewhere': {
    title: 'Slow I/O happens elsewhere',
    nodes: [
      { id: 'loop', name: 'Event loop', sub: 'your code', tone: 'orange' },
      { id: 'pool', name: 'Thread pool', sub: '4 threads', tone: 'violet' },
      { id: 'os', name: 'OS', sub: 'sockets', tone: 'paper' },
    ],
    arrows: [
      { from: 'loop', to: 'pool', label: 'files, DNS, crypto, zlib' },
      { from: 'loop', to: 'os', label: 'network I/O' },
      { from: 'pool', to: 'loop', label: 'callback in poll', later: true },
      { from: 'os', to: 'loop', label: 'callback in poll', later: true, tone: 'green' },
    ],
    caption: 'While the work happens elsewhere, the loop serves other requests. The results come back as callbacks.',
  },
  'single-threaded': {
    title: 'Threads inside Node',
    nodes: [
      { id: 'loop', name: 'Main thread', sub: 'your JS', holds: '1', tone: 'orange' },
      { id: 'pool', name: 'Thread pool', sub: 'libuv', holds: '4', tone: 'violet' },
      { id: 'v8', name: 'V8 threads', sub: 'GC, compile', tone: 'blue' },
    ],
    arrows: [
      { from: 'loop', to: 'pool', label: 'fs, DNS, crypto, zlib' },
      { from: 'loop', to: 'v8', label: 'garbage collection', later: true },
    ],
    caption: 'Your JavaScript has one thread. Node itself has a thread pool and V8’s background threads.',
  },
})

const compare = compareVisual({
  'thread-per-request': {
    title: 'Spring against Node',
    sides: [{ name: 'Spring (Tomcat)', holds: 'TP', tone: 'orange' }, { name: 'Node.js', holds: 'EL', tone: 'green' }],
    rows: [
      { id: 'model', label: 'Requests served by', values: ['~200 pooled threads', 'One event loop'] },
      { id: 'wait', label: 'While waiting on DB', values: ['A thread is parked', 'The thread is free'] },
      { id: 'idle', label: '10,000 idle conns', values: ['10,000 threads', 'Callbacks in queues'], win: 1 },
      { id: 'cpu', label: 'Long CPU work', values: ['Fine', 'Blocks everyone'], win: 0 },
    ],
    caption: 'Each waiting thread holds ~1 MB of stack. Java’s virtual threads (21+) reach a similar result from the other side.',
  },
})

const board = boardVisual({
  blocking: {
    title: 'What blocks the loop',
    items: [
      { id: 'cpu', name: 'CPU-heavy loops', detail: 'Sync hashing, a 200 MB JSON parse, resizing', mark: 'BLOCKS', markTone: 'rose', tone: 'rose' },
      { id: 'sync', name: '*Sync APIs', detail: 'readFileSync, pbkdf2Sync on a request path', mark: 'BLOCKS', markTone: 'rose', tone: 'orange' },
      { id: 'redos', name: 'ReDoS', detail: 'Catastrophic regular expressions on user input', mark: 'BLOCKS', markTone: 'rose', tone: 'violet' },
      { id: 'stringify', name: 'Huge JSON.stringify', mark: 'BLOCKS', markTone: 'rose', tone: 'blue' },
      { id: 'startup', name: '*Sync at start-up', detail: 'Reading config, CLI scripts', mark: 'FINE', markTone: 'green', tone: 'green' },
    ],
    caption: 'Measure loop health with perf_hooks.monitorEventLoopDelay().',
  },
})

export const nodeArchitecture: TechnicalTopic = {
  kind: 'technical',
  id: 'node-architecture',
  title: 'Node’s Architecture and Event Loop',
  summary: 'V8, libuv and the thread pool, the loop’s phases, ordering questions, and what blocks the loop.',
  steps: [
    {
      id: 'layers',
      heading: 'V8, libuv and a standard library',
      explanation:
        'Node is **V8** (the JavaScript engine from Chrome) plus **libuv** (a C library for asynchronous I/O) plus a standard library.\n\nThat makes it excellent for APIs that mostly **wait** on databases and other services, and a poor fit for long CPU work unless you move it off the main thread.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'io-elsewhere',
      heading: 'Slow work happens elsewhere',
      explanation:
        'libuv hands **file system, DNS lookup, crypto and compression** to a thread pool (4 threads by default), and **network** work to the operating system. When results are ready, it runs your callbacks on the main thread.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'phases',
      heading: 'One loop, five phases',
      explanation:
        'The loop visits **timers → pending callbacks → poll → check → close callbacks** in order, running the callbacks queued in each. When nothing is ready, it waits in **poll** for I/O.\n\n`setImmediate` callbacks run in **check**, right after poll.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'thread-per-request',
      heading: 'Why one thread serves thousands',
      explanation:
        'A typical API request spends most of its time **waiting**. In a thread-per-request server, each waiting request holds a thread and its ~1 MB stack. In Node, a waiting request is just a callback in a queue, so 10,000 idle connections cost memory, not threads.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'ordering',
      heading: 'Ordering questions',
      explanation:
        '`process.nextTick` runs **before** promise microtasks; overusing it can starve the loop. Inside an I/O callback, `setImmediate` always beats `setTimeout(fn, 0)`, because check comes right after poll. From the main module, their order depends on process timing.',
      callout: { kind: 'watch-out', text: 'In an ES module, the promise can print before nextTick: the module body itself runs as a microtask.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `setTimeout(() => console.log('timeout'), 0);
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
console.log('sync');
// CommonJS: sync, nextTick, promise,
// then timeout and immediate in either order`,
      },
    },
    {
      id: 'blocking',
      heading: 'What blocks the event loop',
      explanation:
        'Anything long and synchronous on the main thread blocks **every** request. The `*Sync` APIs are fine at start-up and in CLI scripts, never inside a request handler.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'single-threaded',
      heading: 'Is Node single-threaded?',
      explanation:
        'The JavaScript runs on one thread, but Node itself uses the libuv **thread pool** (4 threads by default) for file system, DNS lookup, crypto and compression, plus V8’s own background threads for garbage collection and compilation.',
      callout: { kind: 'key-idea', text: 'One thread for your JavaScript; several more inside Node.' },
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'node-arch-libuv',
      prompt: 'What does libuv do in Node?',
      options: ['Runs the event loop and asynchronous I/O, with a small thread pool', 'Compiles JavaScript to machine code', 'Manages npm packages', 'Renders the DOM'],
      answer: 'Runs the event loop and asynchronous I/O, with a small thread pool',
      explanation: 'V8 runs the JavaScript; libuv handles I/O and the loop.',
      stepId: 'layers',
    },
    {
      id: 'node-arch-pool',
      prompt: 'Which work goes to the libuv thread pool?',
      options: ['File system, DNS lookup, crypto and compression', 'Network sockets', 'Your route handlers', 'Promise callbacks'],
      answer: 'File system, DNS lookup, crypto and compression',
      explanation: 'Network I/O goes to the operating system instead.',
      stepId: 'io-elsewhere',
    },
    {
      id: 'node-arch-poll',
      prompt: 'In which phase does the event loop wait when nothing is ready?',
      options: ['poll', 'timers', 'check', 'close callbacks'],
      answer: 'poll',
      explanation: 'It waits in poll for I/O; setImmediate runs in check, right after.',
      stepId: 'phases',
    },
    {
      id: 'node-arch-idle',
      prompt: 'Why can Node hold 10,000 idle connections cheaply?',
      options: ['A waiting request is just a callback in a queue, not a parked thread', 'It drops idle connections', 'It runs 10,000 threads', 'V8 compresses them'],
      answer: 'A waiting request is just a callback in a queue, not a parked thread',
      explanation: 'In a thread-per-request server each waiting request holds a thread and its stack.',
      stepId: 'thread-per-request',
    },
    {
      id: 'node-arch-nexttick',
      prompt: 'In a CommonJS file, which prints first: a process.nextTick callback or a promise callback?',
      options: ['nextTick', 'The promise', 'Either, at random', 'Neither prints'],
      answer: 'nextTick',
      explanation: 'nextTick runs before promise microtasks. In an ES module the promise can win.',
      stepId: 'ordering',
    },
    {
      id: 'node-arch-immediate',
      prompt: 'Inside an I/O callback, which runs first: setImmediate or setTimeout(fn, 0)?',
      options: ['setImmediate', 'setTimeout', 'Either, depending on timing', 'They run together'],
      answer: 'setImmediate',
      explanation: 'Check comes right after poll, before the loop wraps round to timers.',
      stepId: 'ordering',
    },
    {
      id: 'node-arch-sync',
      prompt: 'Where is fs.readFileSync acceptable?',
      options: ['At start-up and in CLI scripts', 'Inside request handlers', 'Never', 'Only in worker threads'],
      answer: 'At start-up and in CLI scripts',
      explanation: 'On a request path it blocks every other request.',
      stepId: 'blocking',
    },
    {
      id: 'node-arch-threads',
      prompt: 'Is Node single-threaded?',
      options: ['Your JavaScript is, but Node uses a thread pool and V8 background threads', 'Yes, entirely', 'No: each request gets a thread', 'Only on Windows'],
      answer: 'Your JavaScript is, but Node uses a thread pool and V8 background threads',
      explanation: 'The pool has 4 threads by default.',
      stepId: 'single-threaded',
    },
  ],
}
