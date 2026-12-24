import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 8, with Questions from its interview bank, Q103–112 (ADR-0001).
 * Nothing here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  leaks: {
    title: 'How leaks happen',
    items: [
      { id: 'listeners', name: 'Listeners and intervals', detail: 'Never removed, so never collected', mark: 'LEAK', markTone: 'rose', tone: 'rose' },
      { id: 'caches', name: 'Ever-growing caches', detail: 'Cap them, or key a WeakMap by the object', mark: 'LEAK', markTone: 'rose', tone: 'orange' },
      { id: 'closures', name: 'Closures over big objects', detail: 'Holding data they no longer need', mark: 'LEAK', markTone: 'rose', tone: 'violet' },
      { id: 'dom', name: 'Detached DOM nodes', detail: 'Removed from the page, still referenced', mark: 'LEAK', markTone: 'rose', tone: 'blue' },
    ],
    caption: 'V8 frees what nothing reachable refers to. A leak is a reference you kept by accident.',
  },
  performance: {
    title: 'Problem → fix',
    items: [
      { id: 'loop', name: 'Long loop freezes UI', detail: 'Split it, or move it to a Worker', tone: 'rose' },
      { id: 'keys', name: 'Fires on every key', detail: 'Debounce or throttle', tone: 'orange' },
      { id: 'awaits', name: 'Sequential awaits', detail: 'Promise.all for independent calls', tone: 'violet' },
      { id: 'n2', name: 'find inside a loop', detail: 'O(n²): build a Map or Set first', tone: 'blue' },
      { id: 'bundle', name: 'Large bundle', detail: 'Dynamic import(), tree-shake, drop heavy libs', tone: 'green' },
    ],
    caption: 'Measure first: performance.now(), the DevTools Performance panel and Lighthouse.',
  },
})

const stack = stackVisual({
  boundaries: {
    title: 'Where errors are caught',
    layers: [
      { id: 'repo', name: 'repo.find(id)', note: 'Throws NotFoundError', tone: 'paper' },
      { id: 'service', name: 'Service', note: 'Wraps with { cause } and rethrows', tone: 'violet' },
      { id: 'boundary', name: 'HTTP handler', note: 'The boundary: maps errors to a 404 or 500', tone: 'blue', focus: true },
    ],
    caption: 'Nothing forces you to handle an error in JavaScript, so decide where each one is caught. Fail loudly at boundaries.',
  },
})

export const jsErrorsMemoryPerformance: TechnicalTopic = {
  kind: 'technical',
  id: 'js-errors-memory-performance',
  title: 'Errors, Memory and Performance',
  summary: 'Custom errors and causes, immutability, garbage collection and leaks, and performance fixes.',
  steps: [
    {
      id: 'custom-errors',
      heading: 'Errors with a cause',
      explanation:
        'JavaScript has **no checked exceptions**, so nothing forces you to handle an error. Subclass `Error` for errors callers should tell apart, and pass `{ cause }` to chain the original.\n\nYou can `throw` anything, so a `catch` must not assume it got an `Error`. ES2026’s `Error.isError(x)` checks reliably.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `class NotFoundError extends Error {
  constructor(resource, options) {
    super(\`\${resource} not found\`, options); // options.cause
    this.name = 'NotFoundError';
  }
}
try {
  await repo.find(id);
} catch (err) {
  if (err instanceof NotFoundError) return res.status(404).end();
  throw new Error('order lookup failed', { cause: err });
} finally {
  release();
}`,
      },
    },
    {
      id: 'boundaries',
      heading: 'Catch at the boundaries',
      explanation:
        '`try/catch` catches errors in **awaited** promises, but not in a promise you forgot to await, or in a `setTimeout` callback.\n\nFail loudly at boundaries (HTTP handlers, event listeners), and never swallow an error with an empty `catch`.',
      callout: { kind: 'watch-out', text: 'A try block around setTimeout(cb) can’t catch what cb throws: cb runs later, in another task.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'immutability',
      heading: 'Immutability',
      explanation:
        '`const` stops re-assignment, not mutation. For immutable data, **copy instead of changing**: spread, `toSorted`, `structuredClone`.\n\n`Object.freeze(obj)` blocks changes, but only **one level deep**. Libraries like Immer let you write “mutating” code that produces a copy; Redux Toolkit uses it.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const config = Object.freeze({ retries: 3, db: { host: 'a' } });
config.retries = 5;     // ignored (throws in strict mode)
config.db.host = 'b';   // works: freeze is shallow

const next = { ...state, items: state.items.toSorted(byDate) };`,
      },
    },
    {
      id: 'leaks',
      heading: 'Memory and leaks',
      explanation:
        'V8 frees objects that nothing reachable refers to (mark-and-sweep, with a fast young generation). Leaks happen when you **keep a reference by accident**.\n\nFind them with the Memory panel in Chrome DevTools, comparing two heap snapshots, or with `node --inspect`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'performance',
      heading: 'Performance basics',
      explanation:
        'Most fixes are one of a handful: keep the main thread free, call less often, run independent work in parallel, use the right data structure, and ship less JavaScript.\n\nIn the browser, avoid **layout thrashing**: batch DOM reads, then writes, and animate `transform` and `opacity`.',
      callout: { kind: 'key-idea', text: 'Measure before optimising.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lookup',
      heading: 'O(n²) to O(n)',
      explanation:
        'A `find` inside a loop scans the whole array each time. Build a `Map` once and every lookup is O(1).\n\nA page that freezes on a click usually shows one **long task** in the DevTools Performance panel: split the work, move it to a Worker, or fix the algorithm like this.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// O(n²): scans users for every order
orders.map(o => ({ ...o, user: users.find(u => u.id === o.userId) }));

// O(n): one pass to index, then O(1) lookups
const byId = new Map(users.map(u => [u.id, u]));
orders.map(o => ({ ...o, user: byId.get(o.userId) }));`,
      },
    },
  ],
  questions: [
    {
      id: 'js-err-cause',
      prompt: 'How do you wrap a lower-level error without losing it?',
      options: ["throw new Error('lookup failed', { cause: err })", "throw 'lookup failed'", 'console.error(err) and return null', 'Catch it and do nothing'],
      answer: "throw new Error('lookup failed', { cause: err })",
      explanation: 'The cause option chains the original error, so the stack trace keeps both.',
      stepId: 'custom-errors',
    },
    {
      id: 'js-err-throw-anything',
      prompt: 'Why can’t a catch block assume it received an Error?',
      options: ['JavaScript lets you throw any value', 'catch always receives a string', 'Errors are converted to objects', 'It can: only Errors can be thrown'],
      answer: 'JavaScript lets you throw any value',
      explanation: 'ES2026’s Error.isError(x) checks reliably.',
      stepId: 'custom-errors',
    },
    {
      id: 'js-err-timeout',
      prompt: 'try { setTimeout(() => { throw new Error() }) } catch {}. Is the error caught?',
      options: ['No: the callback runs later, outside the try', 'Yes', 'Only in strict mode', 'Only in Node'],
      answer: 'No: the callback runs later, outside the try',
      explanation: 'try/catch covers awaited promises, not callbacks that run in another task.',
      stepId: 'boundaries',
    },
    {
      id: 'js-err-freeze',
      prompt: 'Object.freeze(config). Can you still change config.db.host?',
      options: ['Yes: freeze is only one level deep', 'No: freeze is deep', 'Only with Object.assign', 'Only if db was declared with let'],
      answer: 'Yes: freeze is only one level deep',
      explanation: 'Nested objects stay mutable. Copy instead of changing for real immutability.',
      stepId: 'immutability',
    },
    {
      id: 'js-err-leak',
      prompt: 'Which of these causes a memory leak?',
      options: ['An event listener on a removed element that is never removed', 'A local variable in a finished function', 'A WeakMap entry whose key was collected', 'A const array'],
      answer: 'An event listener on a removed element that is never removed',
      explanation: 'Leaks are references kept by accident: listeners, intervals, growing caches, closures, detached DOM nodes.',
      stepId: 'leaks',
    },
    {
      id: 'js-err-find-leaks',
      prompt: 'How do you find a memory leak in the browser?',
      options: ['Compare two heap snapshots in the DevTools Memory panel', 'Count console.log calls', 'Run Lighthouse', 'Turn on strict mode'],
      answer: 'Compare two heap snapshots in the DevTools Memory panel',
      explanation: 'In Node, use node --inspect.',
      stepId: 'leaks',
    },
    {
      id: 'js-err-layout',
      prompt: 'How do you avoid layout thrashing?',
      options: ['Batch DOM reads, then writes, and animate transform and opacity', 'Use more setTimeout calls', 'Read and write the DOM alternately', 'Animate width and height'],
      answer: 'Batch DOM reads, then writes, and animate transform and opacity',
      explanation: 'Interleaved reads and writes force the browser to recompute layout repeatedly.',
      stepId: 'performance',
    },
    {
      id: 'js-err-map-lookup',
      prompt: 'A loop calls users.find for every order and is slow. What’s the fix?',
      options: ['Build a Map of users by id once, then look up in O(1)', 'Use filter instead of find', 'Use a for loop instead of map', 'Add await'],
      answer: 'Build a Map of users by id once, then look up in O(1)',
      explanation: 'That turns O(n²) into O(n).',
      stepId: 'lookup',
    },
  ],
}
