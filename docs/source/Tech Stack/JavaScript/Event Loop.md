# Event Loop

Dec 17, 2026 · Drafted with Claude for #14 · **Not yet checked against sources.** Tick this off in #14 once every claim below has been checked against the link that backs it.

Source Document for the **Event Loop** Topic (Tech Stack → JavaScript). The Topic is built from this document and may never contradict it (ADR-0001).

## What it is

JavaScript runs your code on **one thread with one call stack**. A function runs **to completion**: nothing else runs until it returns. [2][3]

The **event loop** is how the host (the browser, or Node.js) runs everything that happens *later*: timers, network responses, user input and promise callbacks. It keeps queues of work, and whenever the call stack is empty it picks the next piece of work and runs it on that same thread. [1][2]

- The **HTML Standard** defines the browser's event loop: **task queues**, a **microtask queue**, and when rendering may happen. [1]
- The **ECMAScript** spec defines **jobs**, such as the reactions that run when a promise settles, and leaves it to the host to schedule them. Browsers run promise jobs as **microtasks**. [3][7]

## Why it matters

- It explains output order. "What does this print?" questions with `setTimeout`, promises and `async`/`await` are interview staples, and they all come down to tasks against microtasks. [4][6]
- It explains jank. A long task blocks input handling and painting, because the browser can't render while the call stack is busy. [1][2]
- It explains surprising waits and freezes: `setTimeout(fn, 0)` doesn't run immediately, and code that keeps queueing microtasks can freeze a page. [4][5][8]

## How it works

### 1. The call stack and run-to-completion

Each function call pushes a frame onto the call stack, and each return pops it. Synchronous code runs from top to bottom, and nothing interrupts it. [2]

### 2. Async APIs hand work to the host

`setTimeout(cb, ms)` doesn't wait on the stack. The host starts a timer and the call returns at once. When the timer is due, the host queues `cb` as a **task**. Network responses and user events work the same way: the host queues a task when the thing happens. [1][8]

### 3. Tasks (macrotasks)

A **task** is a unit of work such as running a script, firing a timer callback or dispatching an event. The event loop takes **one task** from a task queue and runs it to completion. The HTML Standard allows several task queues (task sources), and the browser chooses which queue to take from next. [1]

### 4. Microtasks

The **microtask queue** holds smaller follow-up jobs:

- promise reactions: `then`, `catch` and `finally` callbacks, which run once the promise settles [3][4]
- callbacks passed to `queueMicrotask(cb)` [5]
- `MutationObserver` callbacks [4]

**After each task**, when the call stack is empty, the browser performs a **microtask checkpoint**: it runs microtasks until the queue is **empty**, including any microtasks queued while it is draining. Only then does it move on. [1][4]

So all pending microtasks run before the next task, and before the next render. [1][4]

A chained `then` is queued only when the promise before it settles, which is after the previous callback has run, not when the chain is written. In `p.then(a).then(b)`, `b` joins the back of the microtask queue only after `a` has run, behind any microtasks already waiting. [3][4]

### 5. Rendering

Between tasks, the browser *may* update the rendering, typically around the display's refresh rate. That is when `requestAnimationFrame` callbacks run, followed by style, layout and paint. Not every turn of the loop renders. [1][9]

### 6. One turn of the loop

1. Take the oldest task from a chosen task queue and run it to completion.
2. Drain the microtask queue completely.
3. If it's time, update the rendering (`requestAnimationFrame` callbacks, then style, layout and paint).
4. Repeat. [1]

### 7. `async` / `await`

An `async` function runs **synchronously** until its first `await`. `await value` then suspends the function. When the awaited promise settles, the rest of the function is resumed as a **microtask**. Code after an `await` always runs later, even if the awaited value was already resolved. [6]

### 8. Timers are minimums, not exact

The `setTimeout` delay is the *minimum* wait before the callback is queued. The callback still waits for the stack to clear and for the tasks ahead of it. After **5 levels of nested** `setTimeout` calls, browsers clamp the delay to at least **4 ms** (HTML Standard). [8]

### 9. Starvation

The microtask queue is drained completely before anything else runs, so code that keeps queueing new microtasks (such as a promise chain that re-schedules itself forever) never lets the loop reach the next task or a render. The page freezes. [4][5]

It doesn't overflow the stack, though: each microtask starts on an empty call stack, so the queue keeps growing and draining forever instead. [1][4]

### 10. Node.js

Node runs its own event loop, built on libuv, in **phases**: timers → pending callbacks → idle/prepare → **poll** (I/O) → **check** (`setImmediate`) → close callbacks. [10]

- `process.nextTick(cb)` is not part of any phase. Its queue is processed **after the current operation completes**, before the event loop continues. [10][11]
- In the main module, the order of `setTimeout(cb, 0)` against `setImmediate(cb)` is **non-deterministic**. Inside an I/O callback, `setImmediate` always runs first. [10]

## Trade-offs

| Mechanism | Runs | Good for | Watch out |
| --- | --- | --- | --- |
| Synchronous code | Now, to completion | Simple, predictable logic | Long work blocks input and rendering |
| Task (`setTimeout`, events) | One per loop turn, after microtasks drain | Yielding so the browser can render and handle input | Delay is a minimum; nested timers are clamped to 4 ms |
| Microtask (promises, `queueMicrotask`) | Right after the current task, before rendering | Follow-up work that must happen before anything else | Can starve tasks and rendering if it keeps re-queueing |
| `requestAnimationFrame` | Before the next paint | Visual updates synced to frames | Doesn't run in background tabs at the normal rate |
| Node `process.nextTick` | After the current operation, before the loop continues | Deferring until the current call stack finishes (e.g. emitting events after a constructor) | Recursive `nextTick` starves I/O |

To yield to the browser (so it can paint or handle input), schedule a **task** such as `setTimeout`, not a microtask: a microtask runs before the browser gets a chance. [1][4]

## Common interview angles

- **The classic:**

  ```js
  console.log('1')
  setTimeout(() => console.log('2'), 0)
  Promise.resolve().then(() => console.log('3'))
  console.log('4')
  ```

  Prints **1, 4, 3, 2**: synchronous code first, then the microtask, then the task. [4]

- **Chained `then` against `queueMicrotask`:**

  ```js
  console.log('start')
  setTimeout(() => console.log('timeout'), 0)
  Promise.resolve()
    .then(() => console.log('then 1'))
    .then(() => console.log('then 2'))
  queueMicrotask(() => console.log('microtask'))
  console.log('end')
  ```

  Prints **start, end, then 1, microtask, then 2, timeout**. `then 2` is only queued once `then 1` has run, so it lands behind the waiting `queueMicrotask` callback. [3][4][5]

- **`async`/`await` ordering:**

  ```js
  async function run() {
    console.log('A')
    await null
    console.log('B')
  }
  run()
  console.log('C')
  ```

  Prints **A, C, B**: code before the first `await` runs synchronously, and the rest resumes as a microtask. [6]

- **"Is `setTimeout(fn, 0)` immediate?"** No. It queues a task after at least the delay, behind every pending microtask, and is clamped to 4 ms or more when deeply nested. [8]
- **"What's the difference between a task and a microtask?"** One task runs per loop turn. *All* microtasks are drained after each task, before rendering. [1][4]
- **"How can a page freeze with no infinite `while` loop?"** By queueing microtasks forever. [4][5]
- **"How would you keep the UI responsive during heavy work?"** Split it into chunks and yield between them with a task, or move it to a Web Worker. [1][2]
- **Node follow-up:** the phases, `setImmediate` against `setTimeout`, and when `process.nextTick` runs. [10][11]

## Sources

1. HTML Standard, "Event loops": <https://html.spec.whatwg.org/multipage/webappapis.html#event-loops>
2. MDN, "The event loop" (JavaScript execution model): <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop>
3. ECMAScript spec, "Jobs and Host Operations to Enqueue Jobs": <https://tc39.es/ecma262/#sec-jobs>
4. Jake Archibald, "Tasks, microtasks, queues and schedules": <https://jakearchibald.com/2015/tasks-microtasks-queues-and-schedules/>
5. MDN, "Using microtasks in JavaScript with queueMicrotask()": <https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide>
6. MDN, `await`: <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await>
7. MDN, "In depth: Microtasks and the JavaScript runtime environment": <https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide/In_depth>
8. MDN, `setTimeout()` (minimum delay, nested-timeout clamping): <https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout>
9. MDN, `requestAnimationFrame()`: <https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame>
10. Node.js, "The Node.js Event Loop": <https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick>
11. Node.js, "Understanding process.nextTick()": <https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick>
