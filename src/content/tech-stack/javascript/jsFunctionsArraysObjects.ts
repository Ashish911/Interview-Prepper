import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 4, with Questions from its interview bank, Q46–60 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  streams: {
    title: 'Streams, without .stream()',
    items: [
      { id: 'map', name: 'map, filter, flatMap', detail: 'Return a new array', mark: 'ARRAY', markTone: 'blue', tone: 'blue' },
      { id: 'reduce', name: 'reduce(fn, init)', detail: 'Folds to one value', mark: 'VALUE', markTone: 'green', tone: 'green' },
      { id: 'some', name: 'some, every', detail: 'anyMatch and allMatch', mark: 'BOOLEAN', markTone: 'violet', tone: 'violet' },
      { id: 'find', name: 'find, findLast', detail: 'findFirst: element or undefined', mark: 'ELEMENT', markTone: 'orange', tone: 'orange' },
      { id: 'group', name: 'Object.groupBy', detail: 'Collectors.groupingBy', mark: 'OBJECT', markTone: 'paper', tone: 'paper' },
    ],
    caption: 'The same shape as Java Streams. forEach returns undefined: it’s for side effects only.',
  },
  mutation: {
    title: 'Mutate or copy?',
    items: [
      { id: 'sort', name: 'sort, reverse', detail: 'Change the array in place', mark: 'MUTATES', markTone: 'rose', tone: 'rose' },
      { id: 'splice', name: 'splice, push, pop', detail: 'Change the array in place', mark: 'MUTATES', markTone: 'rose', tone: 'rose' },
      { id: 'tosorted', name: 'toSorted, toReversed', detail: 'Return a sorted or reversed copy', mark: 'COPY', markTone: 'green', tone: 'green' },
      { id: 'with', name: 'toSpliced, with', detail: 'Return a changed copy', mark: 'COPY', markTone: 'green', tone: 'green' },
    ],
    caption: 'Copies matter for React state, which must never be changed in place.',
  },
})

const compare = compareVisual({
  copies: {
    title: 'Shallow or deep copy',
    sides: [{ name: 'Spread {...}', holds: '...', tone: 'orange' }, { name: 'structuredClone', holds: 'SC', tone: 'green' }],
    rows: [
      { id: 'levels', label: 'Copies', values: ['One level', 'Every level'], win: 1 },
      { id: 'nested', label: 'Nested objects', values: ['Still shared', 'Copied'], win: 1 },
      { id: 'check', label: 'copy.address === orig', values: ['true', 'false'] },
      { id: 'functions', label: 'Functions', values: ['Copied as references', 'Not supported'], win: 0 },
    ],
    caption: 'Spread and Object.assign copy one level only. For React state, copy every level you change.',
  },
})

const timeline = timelineVisual({
  debounce: {
    title: 'Debounce',
    ends: ['typing', 'quiet'],
    events: [
      { id: 'k1', at: 0.06, label: 'key', detail: 'timer starts', tone: 'blue' },
      { id: 'k2', at: 0.18, label: 'key', detail: 'timer restarts', tone: 'blue' },
      { id: 'k3', at: 0.3, label: 'key', detail: 'timer restarts', tone: 'blue' },
      { id: 'k4', at: 0.42, label: 'key', detail: 'timer restarts', tone: 'blue' },
      { id: 'fire', at: 0.86, label: 'search runs', detail: 'once, after quiet', tone: 'green' },
    ],
    ranges: [{ id: 'wait', from: 0.42, to: 0.86, label: 'ms of quiet', tone: 'green' }],
    caption: 'Debounce waits until calls stop: one search after the user stops typing.',
  },
  throttle: {
    title: 'Throttle',
    ends: ['scroll starts', 'still scrolling'],
    events: [
      { id: 'k1', at: 0.06, label: 'runs', detail: 'first call', tone: 'green' },
      { id: 'k2', at: 0.18, label: 'skipped', tone: 'muted' },
      { id: 'k3', at: 0.38, label: 'runs', detail: 'interval passed', tone: 'green' },
      { id: 'k4', at: 0.5, label: 'skipped', tone: 'muted' },
      { id: 'fire', at: 0.7, label: 'runs', detail: 'interval passed', tone: 'green' },
    ],
    ranges: [
      { id: 'wait', from: 0.06, to: 0.38, label: 'interval', tone: 'orange' },
      { id: 'wait2', from: 0.38, to: 0.7, label: 'interval', tone: 'orange' },
    ],
    caption: 'Throttle runs at most once per interval, however often it’s called: scroll handlers.',
  },
})

export const jsFunctionsArraysObjects: TechnicalTopic = {
  kind: 'technical',
  id: 'js-functions-arrays-objects',
  title: 'Functions, Arrays and Objects',
  summary: 'Functions as values, array methods, destructuring and copies, and higher-order helpers.',
  steps: [
    {
      id: 'function-forms',
      heading: 'Ways to write a function',
      explanation:
        'Functions are ordinary **values**: stored, passed and returned. A **declaration** is hoisted and has its own `this`. An **arrow** has no own `this` or `arguments` and can’t be used with `new`.\n\nDefault and rest parameters work on every form.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function add(a, b) { return a + b; }            // declaration: hoisted
const add2 = function (a, b) { return a + b; };  // expression
const add3 = (a, b) => a + b;                    // arrow: no own this
const greet = (name = 'friend', ...rest) => \`Hi \${name}\`;`,
      },
    },
    {
      id: 'streams',
      heading: 'Arrays: the Streams equivalents',
      explanation:
        'Most day-to-day code is small functions passed into `map`, `filter` and `reduce`: the shape of Java Streams, without `.stream()` and `.collect()`.\n\n`map` returns a new array of the same length, `forEach` returns `undefined` and is for side effects, and `reduce` folds everything into one value.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pipeline',
      heading: 'A pipeline in code',
      explanation:
        '`filter` then `reduce` totals the paid orders. `Object.groupBy` buckets them by status, like `Collectors.groupingBy`.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const orders = [
  { id: 1, status: 'paid', total: 40 },
  { id: 2, status: 'open', total: 15 },
  { id: 3, status: 'paid', total: 25 },
];
const paidTotal = orders
  .filter(o => o.status === 'paid')
  .reduce((sum, o) => sum + o.total, 0);     // 65
const byStatus = Object.groupBy(orders, o => o.status);
// { paid: [...], open: [...] }`,
      },
    },
    {
      id: 'mutation',
      heading: 'The sorting trap',
      explanation:
        '`[10, 9, 1].sort()` gives `[1, 10, 9]`, because the default sort **compares strings**. Always pass a comparator: `sort((a, b) => a - b)`.\n\nAlso watch which methods mutate. `sort`, `reverse`, `splice` and `push` change the array; `toSorted`, `toReversed`, `toSpliced` and `with` return copies.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'copies',
      heading: 'Destructuring, spread and copies',
      explanation:
        'Destructuring pulls fields out, and `...rest` collects what’s left. Spread, `{ ...user, role: \'lead\' }`, makes a **shallow** copy with an override.\n\nSpread copies only one level: `updated.address === user.address` is still `true`. `structuredClone` makes a real deep copy, but it can’t copy functions.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'debounce',
      heading: 'Debounce',
      explanation:
        'Debounce **waits until calls stop**. Each call clears the timer and starts it again, so the function runs once, after a quiet period. Use it for search boxes.\n\nBoth debounce and throttle are closures over a timer.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'throttle',
      heading: 'Throttle',
      explanation:
        'Throttle **runs at most once per interval**, however often it’s called, and drops the calls in between. Use it for scroll handlers.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'higher-order',
      heading: 'Helpers you should be able to write',
      explanation:
        'Interviewers ask for these small higher-order functions: **debounce**, **memoize** (cache results in a `Map`) and **compose** (run functions right to left).\n\nWrite the happy path, then name the edge cases out loud.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
const memoize = (fn) => {
  const cache = new Map();
  return (arg) => cache.has(arg)
    ? cache.get(arg)
    : (cache.set(arg, fn(arg)), cache.get(arg));
};
const compose = (...fns) => (x) => fns.reduceRight((acc, f) => f(acc), x);`,
      },
    },
  ],
  questions: [
    {
      id: 'js-fn-arrow-new',
      prompt: 'What can’t an arrow function do that a function declaration can?',
      options: ['Be called with new', 'Take default parameters', 'Take rest parameters', 'Return a value'],
      answer: 'Be called with new',
      explanation: 'Arrows also have no own this or arguments.',
      stepId: 'function-forms',
    },
    {
      id: 'js-fn-foreach',
      prompt: 'What does forEach return?',
      options: ['undefined', 'A new array', 'The original array', 'The number of elements'],
      answer: 'undefined',
      explanation: 'forEach is for side effects. map returns a new array; reduce folds to one value.',
      stepId: 'streams',
    },
    {
      id: 'js-fn-groupby',
      prompt: 'Which built-in is the equivalent of Java’s Collectors.groupingBy?',
      options: ['Object.groupBy', 'Array.prototype.reduceRight', 'Object.entries', 'Array.from'],
      answer: 'Object.groupBy',
      explanation: 'Object.groupBy (or Map.groupBy) buckets elements by the key a function returns.',
      stepId: 'pipeline',
    },
    {
      id: 'js-fn-sort',
      prompt: 'Why does [10, 9, 1].sort() give [1, 10, 9]?',
      options: ['The default sort compares values as strings', 'sort is unstable', 'sort reverses numbers', 'It sorts by array index'],
      answer: 'The default sort compares values as strings',
      explanation: 'Pass a comparator: sort((a, b) => a - b), or toSorted to avoid mutating.',
      stepId: 'mutation',
    },
    {
      id: 'js-fn-tosorted',
      prompt: 'Which method returns a sorted copy and leaves the original array alone?',
      options: ['toSorted', 'sort', 'splice', 'reverse'],
      answer: 'toSorted',
      explanation: 'sort, reverse, splice and push mutate; toSorted, toReversed, toSpliced and with return copies.',
      stepId: 'mutation',
    },
    {
      id: 'js-fn-shallow',
      prompt: 'const updated = { ...user }. Is updated.address === user.address?',
      options: ['Yes: spread copies only one level', 'No: spread copies every level', 'Only if address is frozen', 'It throws'],
      answer: 'Yes: spread copies only one level',
      explanation: 'Nested objects are still shared. structuredClone makes a deep copy.',
      stepId: 'copies',
    },
    {
      id: 'js-fn-debounce',
      prompt: 'A search box should call the API once the user stops typing. Which helper fits?',
      options: ['Debounce', 'Throttle', 'Memoize', 'Compose'],
      answer: 'Debounce',
      explanation: 'Debounce restarts its timer on each call and fires after a quiet period.',
      stepId: 'debounce',
    },
    {
      id: 'js-fn-throttle',
      prompt: 'What does throttle guarantee?',
      options: ['The function runs at most once per interval', 'The function runs once after calls stop', 'Every call runs, but later', 'Results are cached'],
      answer: 'The function runs at most once per interval',
      explanation: 'That suits scroll handlers. Debounce is the one that waits for calls to stop.',
      stepId: 'throttle',
    },
  ],
}
