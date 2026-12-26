import type { TechnicalTopic } from '../../../catalogue/types'
import { eventLoopVisual, type LoopFrame } from '../../../visuals/EventLoopScene'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 5's event loop and its "One turn of the loop, in detail" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const program = [
  "console.log('1')",
  "setTimeout(() => console.log('2'), 0)",
  "Promise.resolve().then(() => console.log('3'))",
  "console.log('4')",
]

const frames: Record<string, LoopFrame> = {
  'one-thread': {
    line: 1,
    stack: ['script', "console.log('1')"],
    webApis: [],
    microtasks: [],
    tasks: [],
    console: ['1'],
    phase: 'task',
    caption: 'The script is a task. Line 1 is pushed onto the stack, runs, prints 1 and pops.',
  },
  'hand-off': {
    line: 2,
    stack: ['script', 'setTimeout(cb, 0)'],
    webApis: ['timer 0 ms → log 2'],
    microtasks: [],
    tasks: [],
    console: ['1'],
    phase: 'task',
    caption: 'setTimeout hands the callback to a host timer and returns at once.',
    from: 'host',
  },
  'task-queue': {
    line: 2,
    stack: ['script'],
    webApis: [],
    microtasks: [],
    tasks: ['log 2'],
    console: ['1'],
    phase: 'task',
    caption: 'The timer is due, so its callback joins the task queue and waits.',
    from: 'due',
  },
  microtasks: {
    line: 3,
    stack: ['script', 'Promise.then(cb)'],
    webApis: [],
    microtasks: ['log 3'],
    tasks: ['log 2'],
    console: ['1'],
    phase: 'task',
    caption: 'The promise is already resolved, so its then-callback is queued as a microtask.',
    from: 'pm',
  },
  'sync-first': {
    line: 4,
    stack: ['script', "console.log('4')"],
    webApis: [],
    microtasks: ['log 3'],
    tasks: ['log 2'],
    console: ['1', '4'],
    phase: 'task',
    caption: 'Synchronous code always finishes first: 4 prints before either callback.',
  },
  'drain-microtasks': {
    stack: ['() => log 3'],
    webApis: [],
    microtasks: [],
    tasks: ['log 2'],
    console: ['1', '4', '3'],
    phase: 'microtasks',
    caption: 'The script task is done and the stack is empty, so every microtask runs now.',
    from: 'mq',
  },
  'next-task': {
    stack: ['() => log 2'],
    webApis: [],
    microtasks: [],
    tasks: [],
    console: ['1', '4', '3', '2'],
    phase: 'task',
    caption: 'Only then does the loop take the next task. Final order: 1, 4, 3, 2.',
    from: 'tq',
  },
  rendering: {
    stack: [],
    webApis: [],
    microtasks: [],
    tasks: [],
    console: ['1', '4', '3', '2'],
    phase: 'render',
    caption: 'Between tasks, once microtasks are drained, the browser may paint.',
  },
}

const scene = eventLoopVisual('One thread, two queues', program, frames)

const timeline = timelineVisual({
  'timer-minimums': {
    title: 'setTimeout(fn, 0)',
    ends: ['call', 'fn runs'],
    events: [
      { id: 'call', at: 0.04, label: 'setTimeout', tone: 'blue' },
      { id: 'queued', at: 0.2, label: 'queued', detail: 'after the minimum', tone: 'orange' },
      { id: 'stack', at: 0.42, label: 'stack clears', tone: 'violet' },
      { id: 'micro', at: 0.64, label: 'microtasks', detail: 'all drained', tone: 'green' },
      { id: 'run', at: 0.95, label: 'fn runs', detail: 'after earlier tasks', tone: 'rose' },
    ],
    ranges: [{ id: 'min', from: 0.04, to: 0.2, label: '≥ 4 ms once nested', tone: 'orange' }],
    caption: 'The delay only promises “not before”. Five levels deep, browsers clamp it to at least 4 ms.',
  },
})

export const eventLoop: TechnicalTopic = {
  kind: 'technical',
  id: 'event-loop',
  title: 'Event Loop',
  summary: 'How one thread runs timers, promises and rendering, and in what order.',
  steps: [
    {
      id: 'one-thread',
      heading: 'One thread, one call stack',
      explanation:
        'JavaScript runs your code on **one thread** with **one call stack**. Each call pushes a frame and each return pops it.\n\nA function runs **to completion**: nothing else runs until it returns.',
      callout: {
        kind: 'key-idea',
        text: 'Running a script is itself a task. Everything else the loop does happens around the tasks it runs.',
      },
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'hand-off',
      heading: 'Async work is handed to the host',
      explanation:
        '`setTimeout` doesn’t wait on the stack. The host (the browser, or Node.js) starts a timer, and the call returns immediately.\n\nNetwork requests and user events work the same way: the host watches for them, outside your code.',
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'task-queue',
      heading: 'Due callbacks wait in the task queue',
      explanation:
        'When the timer is due, the host queues the callback as a **task**. It can’t interrupt the running script. It waits until the stack is empty and the loop picks it.\n\nThe event loop runs **one task at a time**, to completion.',
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'microtasks',
      heading: 'Promises use the microtask queue',
      explanation:
        'Promise reactions (`then`, `catch` and `finally` callbacks) don’t go in the task queue. They’re queued as **microtasks**, as are `queueMicrotask` callbacks and `MutationObserver` callbacks.\n\nThe microtask queue is drained at a different moment than the task queue, which is what decides the output order.',
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'sync-first',
      heading: 'Synchronous code finishes first',
      explanation:
        'Line 4 runs before either callback, because the script is still on the stack. Run-to-completion means queued work only starts once the current task has returned.',
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'drain-microtasks',
      heading: 'Microtasks drain after every task',
      explanation:
        'Once the script finishes and the stack is empty, the browser runs a **microtask checkpoint**. It runs microtasks until the queue is **empty**, including any queued while it drains.\n\nSo the promise callback logs 3 before the timer’s callback, even though the timer was scheduled first.',
      callout: {
        kind: 'key-idea',
        text: 'One task, then all the microtasks. That rule answers most “what does this print?” questions.',
      },
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'next-task',
      heading: 'Then the next task',
      explanation:
        'With the microtask queue empty, the loop takes the next task, the timer callback, and 2 is printed last.\n\nFinal order: **1, 4, 3, 2**.',
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'rendering',
      heading: 'Rendering happens between tasks',
      explanation:
        'One turn of the loop: run a task, drain the microtasks, then, if it’s time, **update the rendering**. That means `requestAnimationFrame` callbacks, then style, layout and paint.\n\nNot every turn renders. Typically it happens around the display’s refresh rate. The browser can’t paint while the stack is busy, so a long task causes jank.',
      callout: {
        kind: 'watch-out',
        text: 'To let the browser paint between chunks of heavy work, yield with a task such as setTimeout, not a microtask. Microtasks run before the browser gets a chance.',
      },
      illustration: { kind: 'visual', visual: scene },
    },
    {
      id: 'predict-order',
      heading: 'Predict the order',
      explanation:
        'Apply the rule: synchronous code, then all the microtasks (including ones queued while draining), then the next task.\n\n`then 2` is only queued once `then 1` has run, so it lands **behind** the `queueMicrotask` callback that was already waiting.',
      callout: {
        kind: 'watch-out',
        text: 'A chained then is queued when the previous callback finishes, not when the chain is written.',
      },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `console.log('start')
setTimeout(() => console.log('timeout'), 0)
Promise.resolve()
  .then(() => console.log('then 1'))
  .then(() => console.log('then 2'))
queueMicrotask(() => console.log('microtask'))
console.log('end')

// start, end, then 1, microtask, then 2, timeout`,
      },
    },
    {
      id: 'async-await',
      heading: 'await resumes as a microtask',
      explanation:
        'An `async` function runs **synchronously** until its first `await`. Then it suspends, and the rest of the function resumes as a **microtask** once the awaited promise settles.\n\nCode after an `await` always runs later, even when the value was already resolved.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `async function run() {
  console.log('A')
  await null
  console.log('B')   // resumes as a microtask
}

run()
console.log('C')

// A, C, B`,
      },
    },
    {
      id: 'timer-minimums',
      heading: 'setTimeout(fn, 0) isn’t immediate',
      explanation:
        'The delay is a **minimum** wait before the callback is queued. After that it still waits for the stack to clear, for every pending microtask, and for the tasks ahead of it.\n\nAfter 5 levels of nested `setTimeout` calls, browsers clamp the delay to at least **4 ms**.',
      callout: {
        kind: 'watch-out',
        text: 'Never rely on setTimeout for exact timing. It only promises “not before”.',
      },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'starvation',
      heading: 'Microtasks can starve the page',
      explanation:
        'The microtask queue is drained **completely** before the loop moves on. Code that keeps queueing new microtasks never lets the loop reach the next task or a render.\n\nThe page freezes, even though there’s no `while (true)` in sight.',
      callout: {
        kind: 'watch-out',
        text: 'For long work, split it into chunks and yield with a task, or move it to a Web Worker.',
      },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function forever() {
  // Always one more microtask: the loop never
  // reaches the next task or the next paint.
  Promise.resolve().then(forever)
}

forever() // the page freezes`,
      },
    },
    {
      id: 'node',
      heading: 'Node.js: phases and nextTick',
      explanation:
        'Node runs its own loop (libuv) in **phases**: timers → pending callbacks → idle/prepare → **poll** (I/O) → **check** (`setImmediate`) → close callbacks.\n\n`process.nextTick` isn’t part of any phase. Its queue runs **after the current operation completes**, before the loop continues.\n\nIn the main module, `setTimeout(cb, 0)` against `setImmediate(cb)` is non-deterministic. Inside an I/O callback, `setImmediate` always runs first.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const fs = require('node:fs')

fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0)
  setImmediate(() => console.log('immediate'))
})

// Inside an I/O callback, always: immediate, timeout`,
      },
    },
  ],
  questions: [
    {
      id: 'event-loop-classic-order',
      prompt: "What does this print? console.log('1'); setTimeout(() => console.log('2'), 0); Promise.resolve().then(() => console.log('3')); console.log('4')",
      options: ['1, 4, 2, 3', '1, 2, 3, 4', '1, 3, 4, 2', '1, 4, 3, 2'],
      answer: '1, 4, 3, 2',
      explanation:
        'Synchronous code runs first (1, 4). Then the stack is empty and all microtasks drain (3). Only then does the loop take the next task, the timer callback (2).',
      stepId: 'next-task',
    },
    {
      id: 'event-loop-when-microtasks',
      prompt: 'When does the browser run the microtask queue?',
      options: [
        'After each task, once the stack is empty, until the queue is empty',
        'One microtask between each pair of tasks',
        'Once per animation frame, after painting',
        'Only when no tasks are waiting',
      ],
      answer: 'After each task, once the stack is empty, until the queue is empty',
      explanation:
        'After every task the browser performs a microtask checkpoint and drains the queue completely, including microtasks queued while draining, before moving on.',
      stepId: 'drain-microtasks',
    },
    {
      id: 'event-loop-timer-waits',
      prompt: 'Where does a setTimeout callback wait once its timer is due?',
      options: ['On the call stack', 'In the task queue', 'In the rendering pipeline', 'In the microtask queue'],
      answer: 'In the task queue',
      explanation:
        'The host queues the callback as a task. It runs when the stack is empty, the microtasks have drained, and the loop picks it.',
      stepId: 'task-queue',
    },
    {
      id: 'event-loop-which-microtask',
      prompt: 'Which of these schedules a microtask?',
      options: [
        'addEventListener("click", cb)',
        'setTimeout(cb, 0)',
        'Promise.resolve().then(cb)',
        'requestAnimationFrame(cb)',
      ],
      answer: 'Promise.resolve().then(cb)',
      explanation:
        'Promise reactions are microtasks, as are queueMicrotask and MutationObserver callbacks. Timers and events queue tasks, and requestAnimationFrame runs as part of rendering.',
      stepId: 'microtasks',
    },
    {
      id: 'event-loop-async-await',
      prompt: "async function run() { console.log('A'); await null; console.log('B') } run(); console.log('C'). What is printed?",
      options: ['A, B, C', 'A, C, B', 'A, C (B never prints)', 'C, A, B'],
      answer: 'A, C, B',
      explanation:
        'The async function runs synchronously until its first await (A). It then suspends, the caller continues (C), and the rest resumes as a microtask (B).',
      stepId: 'async-await',
    },
    {
      id: 'event-loop-timeout-zero',
      prompt: 'Is setTimeout(fn, 0) immediate?',
      options: [
        'Yes, but only in Node.js',
        'Yes: a 0 ms delay runs the callback synchronously',
        'No: it waits for the stack, pending microtasks and earlier tasks, and nested timers are clamped to 4 ms or more',
        'No: it always waits exactly one animation frame',
      ],
      answer: 'No: it waits for the stack, pending microtasks and earlier tasks, and nested timers are clamped to 4 ms or more',
      explanation:
        'The delay is a minimum before the callback is queued as a task, and the task still waits its turn. Browsers clamp deeply nested timers to at least 4 ms.',
      stepId: 'timer-minimums',
    },
    {
      id: 'event-loop-starvation',
      prompt: 'A promise callback keeps scheduling another promise callback, forever. What happens to the page?',
      options: [
        'The browser interleaves them with rendering at 60 fps',
        'It throws a stack overflow error straight away',
        'It freezes: microtasks drain before any task or render, so the loop never moves on',
        'Nothing: microtasks run in the background',
      ],
      answer: 'It freezes: microtasks drain before any task or render, so the loop never moves on',
      explanation:
        'The microtask queue is drained completely before the next task or render. A queue that never empties starves both. It doesn’t overflow the stack, because each callback starts on an empty stack.',
      stepId: 'starvation',
    },
    {
      id: 'event-loop-yield',
      prompt: 'You split heavy work into chunks. How should you yield between chunks so the browser can paint?',
      options: [
        'Call the next chunk directly in a loop',
        'Schedule the next chunk as a task, e.g. with setTimeout',
        'Chain the chunks with Promise.then',
        'Schedule the next chunk with queueMicrotask',
      ],
      answer: 'Schedule the next chunk as a task, e.g. with setTimeout',
      explanation:
        'Rendering can happen between tasks, after microtasks drain. Microtasks run before the browser gets a chance to paint, so of these options only setTimeout, which queues a task, actually yields.',
      stepId: 'rendering',
    },
    {
      id: 'event-loop-node-immediate',
      prompt: 'In Node.js, inside an I/O callback, which runs first: setTimeout(cb, 0) or setImmediate(cb)?',
      options: [
        'setImmediate',
        'It is non-deterministic',
        'setTimeout',
        'They run at the same time on different threads',
      ],
      answer: 'setImmediate',
      explanation:
        'After the poll phase comes the check phase, where setImmediate callbacks run, before the loop wraps round to timers. It is only non-deterministic in the main module.',
      stepId: 'node',
    },
  ],
}
