import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 5 from "From callbacks to promises to async/await" on, with Questions
 * from its interview bank, Q61–80 (ADR-0001). Nothing here may contradict
 * them; new facts go back into them.
 */

const stack = stackVisual({
  'promise-states': {
    title: 'A promise’s life',
    layers: [
      { id: 'pending', name: 'pending', note: 'The value hasn’t arrived yet', tone: 'orange' },
      { id: 'fulfilled', name: 'fulfilled', note: 'Settled with a value', tone: 'green', focus: true },
      { id: 'rejected', name: 'or rejected', note: 'Settled with a reason', tone: 'rose' },
    ],
    caption: 'A promise starts pending and settles once, to fulfilled or rejected. Once settled it never changes.',
  },
})

const board = boardVisual({
  combinators: {
    title: 'Promise combinators',
    items: [
      { id: 'all', name: 'Promise.all', detail: 'All fulfil, or the first rejects', mark: 'ALL OK', markTone: 'blue', tone: 'blue' },
      { id: 'settled', name: 'Promise.allSettled', detail: 'Every outcome: partial results are fine', mark: 'EVERY', markTone: 'green', tone: 'green' },
      { id: 'race', name: 'Promise.race', detail: 'The first to settle, either way', mark: 'TIMEOUT', markTone: 'orange', tone: 'orange' },
      { id: 'any', name: 'Promise.any', detail: 'The first to fulfil', mark: 'FASTEST', markTone: 'violet', tone: 'violet' },
    ],
    caption: 'all is Java’s CompletableFuture.allOf. Pick by what “done” means for this screen.',
  },
  mistakes: {
    title: 'Common async mistakes',
    items: [
      { id: 'foreach', name: 'await in forEach', detail: 'Nothing waits: use for...of or Promise.all', mark: 'BUG', markTone: 'rose', tone: 'rose' },
      { id: 'return', name: 'No return in .then', detail: 'The next .then gets undefined', mark: 'BUG', markTone: 'rose', tone: 'rose' },
      { id: 'unhandled', name: 'Unhandled rejection', detail: 'Crashes Node since v15', mark: 'CRASH', markTone: 'rose', tone: 'orange' },
      { id: 'block', name: 'Blocking the loop', detail: 'Move CPU work to a Worker', mark: 'FREEZE', markTone: 'orange', tone: 'orange' },
      { id: 'cancel', name: 'Trying to cancel', detail: 'Promises can’t be: abort the fetch', mark: 'ABORT', markTone: 'violet', tone: 'violet' },
    ],
    caption: 'Each of these looks fine in review and fails at runtime.',
  },
})

const timeline = timelineVisual({
  parallel: {
    title: 'Sequential or parallel',
    ends: ['0 ms', '300 ms'],
    events: [
      { id: 'start', at: 0.02, label: 'start', tone: 'blue' },
      { id: 'par', at: 0.34, label: 'Promise.all', detail: 'all three done', tone: 'green' },
      { id: 'seq', at: 0.98, label: '3 awaits', detail: 'done at last', tone: 'rose' },
    ],
    ranges: [
      { id: 'user', from: 0.02, to: 0.34, label: 'getUser', tone: 'orange' },
      { id: 'orders', from: 0.34, to: 0.66, label: 'getOrders', tone: 'orange' },
      { id: 'cart', from: 0.66, to: 0.98, label: 'getCart', tone: 'orange' },
    ],
    caption: 'Illustrative: three independent 100 ms calls take 300 ms one after another, and about 100 ms together.',
  },
})

export const jsPromisesAndAsync: TechnicalTopic = {
  kind: 'technical',
  id: 'js-promises-and-async',
  title: 'Promises and async/await',
  summary: 'From callbacks to promises and async/await, running work in parallel, and the classic mistakes.',
  steps: [
    {
      id: 'promise-states',
      heading: 'A value that arrives later',
      explanation:
        'Callbacks nest (“callback hell”) and make error handling manual. A **promise** is an object for a value that arrives later.\n\nIt is in one of three states: **pending**, **fulfilled** or **rejected**. Once settled, it never changes.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'async-await',
      heading: 'async/await',
      explanation:
        '`async/await` is syntax over promises. `await` pauses the function, and the rest of it resumes as a microtask once the promise settles. Errors flow into an ordinary `try/catch`.\n\nAn `async` function **always returns a promise**, even when you `return 5`.',
      callout: { kind: 'watch-out', text: '`fetch` only rejects on a network failure. A 404 or 500 still fulfils, so check `res.ok` yourself.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `async function loadOrder(id) {
  try {
    const res = await fetch(\`/api/orders/\${id}\`);
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return await res.json();
  } catch (err) {
    console.error('load failed', err);
    throw err;               // let the caller decide
  }
}`,
      },
    },
    {
      id: 'parallel',
      heading: 'Run independent work in parallel',
      explanation:
        'Three `await`s in a row are three **sequential** round trips. When the calls don’t depend on each other, start them all and wait once with `Promise.all`.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'parallel-code',
      heading: 'Promise.all in code',
      explanation:
        'Calling the three functions starts all three requests at once; `Promise.all` waits for every one and keeps the results **in order**.\n\nIt rejects as soon as **one** of them rejects.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// Slow: 3 sequential round trips
const a = await getUser();
const b = await getOrders();
const c = await getCart();

// Fast: all three in flight at once
const [user, orders, cart] = await Promise.all([
  getUser(), getOrders(), getCart(),
]);`,
      },
    },
    {
      id: 'combinators',
      heading: 'all, allSettled, race and any',
      explanation:
        '`Promise.all` needs **every** call to succeed. `allSettled` reports every outcome, for dashboards where partial results are fine. `race` settles with the **first to settle**, which suits timeouts. `any` takes the **first to fulfil**: the fastest mirror or replica.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'mistakes',
      heading: 'Common mistakes',
      explanation:
        '`forEach` ignores returned promises, so `await` inside it waits for nothing: use `for...of` for sequential work or `Promise.all(items.map(...))` for parallel.\n\nA `.then` that forgets to `return` passes `undefined` on. A rejected promise nobody catches crashes Node (since v15) and logs an error in browsers.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cancel',
      heading: 'Cancellation and timeouts',
      explanation:
        'Promises can’t be cancelled. Instead, pass an `AbortController`’s `signal` to `fetch` and call `abort()`. `AbortSignal.timeout(ms)` gives you a signal that aborts by itself.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const controller = new AbortController();
fetch('/api/search?q=js', { signal: controller.signal });
controller.abort();          // the fetch rejects with an AbortError

// A timeout without a controller
await fetch('/api/report', { signal: AbortSignal.timeout(5000) });`,
      },
    },
    {
      id: 'single-threaded',
      heading: 'Is JavaScript single-threaded?',
      explanation:
        'Your code runs on **one thread**, but the runtime is not. Browsers and Node do networking, timers and (in Node) file I/O on other threads.\n\nA 2-second CPU loop still freezes the page or stalls every Node request, so move heavy work to a **Web Worker** or `worker_threads`: real extra threads that talk by messages.',
      callout: { kind: 'key-idea', text: 'One thread for your code, many threads in the runtime.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// main.js: keep the page responsive
const worker = new Worker('hash.js');
worker.postMessage(bigFile);
worker.onmessage = (e) => show(e.data);

// hash.js: runs on its own thread
onmessage = (e) => postMessage(expensiveHash(e.data));`,
      },
    },
  ],
  questions: [
    {
      id: 'js-async-states',
      prompt: 'A promise has fulfilled. Can it later become rejected?',
      options: ['No: once settled, a promise never changes', 'Yes, if an error is thrown later', 'Yes, by calling reject again', 'Only inside an async function'],
      answer: 'No: once settled, a promise never changes',
      explanation: 'Pending settles once, to fulfilled or rejected.',
      stepId: 'promise-states',
    },
    {
      id: 'js-async-return',
      prompt: 'async function f() { return 5 }. What does f() return?',
      options: ['A promise that fulfils with 5', '5', 'undefined', 'A pending promise that never settles'],
      answer: 'A promise that fulfils with 5',
      explanation: 'An async function always returns a promise.',
      stepId: 'async-await',
    },
    {
      id: 'js-async-fetch-404',
      prompt: 'fetch gets a 404 response. What happens to its promise?',
      options: ['It fulfils: fetch only rejects on network failure', 'It rejects with the status', 'It never settles', 'It throws synchronously'],
      answer: 'It fulfils: fetch only rejects on network failure',
      explanation: 'Check res.ok and throw yourself for HTTP errors.',
      stepId: 'async-await',
    },
    {
      id: 'js-async-parallel',
      prompt: 'Three independent calls each take 100 ms. How do you get all three in about 100 ms?',
      options: ['await Promise.all([a(), b(), c()])', 'await a(); await b(); await c()', 'Run them in a forEach with await', 'Use Promise.race'],
      answer: 'await Promise.all([a(), b(), c()])',
      explanation: 'Sequential awaits are three round trips; Promise.all has all three in flight at once.',
      stepId: 'parallel',
    },
    {
      id: 'js-async-allsettled',
      prompt: 'A dashboard should show whatever loaded, even if some calls fail. Which combinator?',
      options: ['Promise.allSettled', 'Promise.all', 'Promise.race', 'Promise.any'],
      answer: 'Promise.allSettled',
      explanation: 'It waits for every promise and reports each outcome, never rejecting.',
      stepId: 'combinators',
    },
    {
      id: 'js-async-any',
      prompt: 'How does Promise.any differ from Promise.race?',
      options: ['any waits for the first to fulfil; race takes the first to settle, even a rejection', 'They are the same', 'any waits for all', 'race ignores rejections'],
      answer: 'any waits for the first to fulfil; race takes the first to settle, even a rejection',
      explanation: 'any suits the fastest mirror; race suits timeouts.',
      stepId: 'combinators',
    },
    {
      id: 'js-async-foreach',
      prompt: 'Why doesn’t await work inside forEach?',
      options: ['forEach ignores the promises its callback returns', 'await is not allowed in arrow functions', 'forEach runs on another thread', 'It works, just slowly'],
      answer: 'forEach ignores the promises its callback returns',
      explanation: 'Use for...of for sequential work, or Promise.all with map for parallel.',
      stepId: 'mistakes',
    },
    {
      id: 'js-async-cancel',
      prompt: 'How do you cancel an in-flight fetch?',
      options: ['Pass an AbortController’s signal and call abort()', 'Call promise.cancel()', 'Throw inside then', 'Set the promise to null'],
      answer: 'Pass an AbortController’s signal and call abort()',
      explanation: 'Promises themselves can’t be cancelled. AbortSignal.timeout(ms) gives a self-aborting signal.',
      stepId: 'cancel',
    },
    {
      id: 'js-async-threads',
      prompt: 'Is JavaScript single-threaded?',
      options: ['Your code runs on one thread, but the runtime uses others for I/O and timers', 'Yes: everything, including networking, runs on one thread', 'No: every function gets its own thread', 'Only in browsers'],
      answer: 'Your code runs on one thread, but the runtime uses others for I/O and timers',
      explanation: 'Workers give you real extra threads that communicate by messages.',
      stepId: 'single-threaded',
    },
  ],
}
