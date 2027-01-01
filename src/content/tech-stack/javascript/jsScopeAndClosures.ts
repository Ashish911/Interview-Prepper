import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 2, with Questions from its interview bank, Q16–30 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  declarations: {
    title: 'var against let',
    sides: [{ name: 'var', holds: 'var', tone: 'rose' }, { name: 'let / const', holds: 'let', tone: 'green' }],
    rows: [
      { id: 'scope', label: 'Scope', values: ['Function', 'Block {}'], win: 1 },
      { id: 'hoist', label: 'Before its line', values: ['Reads undefined', 'ReferenceError (TDZ)'], win: 1 },
      { id: 'redeclare', label: 'Re-declare', values: ['Allowed', 'Not allowed'], win: 1 },
      { id: 'reassign', label: 'Re-assign', values: ['Yes', 'let yes, const no'] },
      { id: 'loop', label: 'In a for loop', values: ['One shared binding', 'Fresh per iteration'], win: 1 },
    ],
    caption: 'Default to const, use let when you must re-assign, and treat var as legacy.',
  },
})

const stack = stackVisual({
  'lexical-scope': {
    title: 'Scope chain',
    layers: [
      { id: 'global', name: 'Module / global', note: 'The outermost scope', tone: 'paper' },
      { id: 'outer', name: 'makeCounter()', note: 'let count = 0', tone: 'violet' },
      { id: 'inner', name: 'increment()', note: 'Looks up count: not here, so one level out', tone: 'blue', focus: true },
    ],
    caption: 'An inner function looks in its own scope, then each enclosing scope, out to the module. Where code is written decides it.',
  },
  closures: {
    title: 'What a closure keeps',
    layers: [
      { id: 'global', name: 'Module / global', note: 'const c = makeCounter()', tone: 'paper' },
      { id: 'outer', name: 'makeCounter() scope', note: 'count stays alive after the call returns', tone: 'violet', focus: true },
      { id: 'inner', name: 'increment, value', note: 'Hold a link to that scope', tone: 'blue' },
    ],
    caption: 'makeCounter has returned, but its count lives on because the returned functions still refer to it.',
  },
})

const timeline = timelineVisual({
  'loop-bug': {
    title: 'var in a loop',
    ends: ['loop starts', 'callbacks run'],
    events: [
      { id: 'i0', at: 0.08, label: 'i = 0', detail: 'schedule log(i)', tone: 'blue' },
      { id: 'i1', at: 0.22, label: 'i = 1', detail: 'schedule log(i)', tone: 'blue' },
      { id: 'i2', at: 0.36, label: 'i = 2', detail: 'schedule log(i)', tone: 'blue' },
      { id: 'end', at: 0.52, label: 'i = 3', detail: 'loop ends', tone: 'orange' },
      { id: 'run', at: 0.86, label: 'log 3 3 3', detail: 'one shared i', tone: 'rose' },
    ],
    ranges: [{ id: 'loop', from: 0.08, to: 0.52, label: 'synchronous loop', tone: 'violet' }],
    caption: 'All three callbacks close over the same var i, and they only run after the loop has finished.',
  },
})

export const jsScopeAndClosures: TechnicalTopic = {
  kind: 'technical',
  id: 'js-scope-and-closures',
  title: 'Scope, Hoisting and Closures',
  summary: 'var, let and const, hoisting and the TDZ, lexical scope, closures and the loop bug.',
  steps: [
    {
      id: 'declarations',
      heading: 'var, let and const',
      explanation:
        '`var` is **function-scoped**. `let` and `const` are **block-scoped**: they live only inside the nearest `{}`.\n\n`const` stops re-assignment, not mutation: the object it points to can still change.\n\nDefault to `const`, use `let` when you must re-assign, and treat `var` as legacy.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'hoisting',
      heading: 'Hoisting and the temporal dead zone',
      explanation:
        'Before running a scope, the engine registers every declaration in it. **Function declarations** are hoisted whole, so you can call them above their line. `var` is hoisted as `undefined`.\n\n`let` and `const` are hoisted too, but unusable until their line runs. Touching them earlier throws a `ReferenceError`: that gap is the **temporal dead zone**.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `console.log(a); // undefined
var a = 1;

console.log(b); // ReferenceError: b is in the TDZ
let b = 2;

sayHi();        // works: declarations are hoisted whole
function sayHi() { console.log('hi'); }`,
      },
    },
    {
      id: 'lexical-scope',
      heading: 'Lexical scope',
      explanation:
        'Scope is decided by where code is **written**, not where it is called. An inner function looks up a name in its own scope, then in each enclosing scope, out to the module and global scope.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'closures',
      heading: 'Closures',
      explanation:
        'A **closure** is a function plus the variables it could see when it was created. Those variables stay alive as long as the function does.\n\nThat one idea explains private state, factories, memoisation and React hooks. A React event handler “remembers” the props from its render the same way.',
      callout: { kind: 'key-idea', text: 'Nothing outside makeCounter can touch count: closures gave JavaScript private state before #private fields existed.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'private-state',
      heading: 'A closure in code',
      explanation:
        'The returned functions share one `count`. Each call to `makeCounter` creates a **fresh** scope, so two counters never interfere.\n\nThe same trick answers “write a function that can only be called once”: keep a `done` flag and the cached result in a closure.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function makeCounter() {
  let count = 0;               // private
  return {
    increment: () => ++count,
    value: () => count,
  };
}
const c = makeCounter();
c.increment(); c.increment();
c.value(); // 2

const once = (fn) => {
  let done = false, result;
  return (...args) => done ? result : (done = true, result = fn(...args));
};`,
      },
    },
    {
      id: 'loop-bug',
      heading: 'The loop bug',
      explanation:
        'With `var`, the loop has **one** `i` shared by all three callbacks. By the time they run, the loop has finished and `i` is 3, so it prints **3 3 3**.\n\n`let` creates a **fresh binding per iteration**, so each closure captures its own `i` and it prints **0 1 2**.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'stale-closures',
      heading: 'Stale closures',
      explanation:
        'A closure captures the **variable**, and if that variable is replaced later, an old closure still sees the old one.\n\nIn React this shows up as an interval that always logs the first state value: the interval’s callback closed over the first render’s variables.',
      callout: { kind: 'watch-out', text: 'A callback created once and kept around keeps seeing the values from when it was created.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 0 1 2

// A stale closure in React: count is always the first render's 0
useEffect(() => {
  const id = setInterval(() => console.log(count), 1000);
  return () => clearInterval(id);
}, []);`,
      },
    },
    {
      id: 'patterns',
      heading: 'IIFEs, currying and strict mode',
      explanation:
        'An **IIFE** (an immediately invoked function) gave modules private state before ES modules existed. **Currying** turns `f(a, b, c)` into `f(a)(b)(c)`, built on closures.\n\n**Strict mode** turns silent mistakes into errors: assigning an undeclared variable throws instead of creating a global, `this` is `undefined` in plain calls, and writes to read-only properties throw. It is automatic in ES modules and classes.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// IIFE + module pattern
const counter = (() => { let n = 0; return { inc: () => ++n }; })();

// Currying
const curry = (fn) => function curried(...args) {
  return args.length >= fn.length
    ? fn(...args)
    : (...more) => curried(...args, ...more);
};
const add3 = curry((a, b, c) => a + b + c);
add3(1)(2)(3); // 6`,
      },
    },
  ],
  questions: [
    {
      id: 'js-scope-block',
      prompt: 'Which declarations are block-scoped?',
      options: ['var only', 'All three', 'var and let', 'let and const'],
      answer: 'let and const',
      explanation: 'var is function-scoped; let and const live only inside the nearest block.',
      stepId: 'declarations',
    },
    {
      id: 'js-scope-const',
      prompt: 'const user = { name: "A" }; user.name = "B". What happens?',
      options: ['It works: const stops re-assignment, not mutation', 'TypeError: user is constant', 'SyntaxError', 'It silently does nothing'],
      answer: 'It works: const stops re-assignment, not mutation',
      explanation: 'The binding can’t point elsewhere, but the object it points to can still change.',
      stepId: 'declarations',
    },
    {
      id: 'js-scope-tdz',
      prompt: 'console.log(b); let b = 2. What happens?',
      options: ['ReferenceError: b is in the temporal dead zone', 'It logs 2', 'It logs undefined', 'It logs null'],
      answer: 'ReferenceError: b is in the temporal dead zone',
      explanation: 'let is hoisted but unusable until its line runs. A var would have logged undefined.',
      stepId: 'hoisting',
    },
    {
      id: 'js-scope-lexical',
      prompt: 'What decides which variables a function can see?',
      options: ['Where the function is called', 'The value of this', 'Where the function is written', 'The order of the script tags'],
      answer: 'Where the function is written',
      explanation: 'Scope is lexical: names are looked up in the scopes surrounding the code as written.',
      stepId: 'lexical-scope',
    },
    {
      id: 'js-scope-closure',
      prompt: 'What is a closure?',
      options: ['A function with no arguments', 'A function that has returned', 'A function plus the variables it could see when it was created, kept alive with it', 'A block that ends a scope'],
      answer: 'A function plus the variables it could see when it was created, kept alive with it',
      explanation: 'That’s how makeCounter’s count outlives the call that created it.',
      stepId: 'closures',
    },
    {
      id: 'js-scope-loop',
      prompt: 'for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)). What prints?',
      options: ['1 2 3', '0 1 2', '3 3 3', '0 0 0'],
      answer: '3 3 3',
      explanation: 'One shared var binding, and the callbacks run after the loop ends. let would give 0 1 2.',
      stepId: 'loop-bug',
    },
    {
      id: 'js-scope-stale',
      prompt: 'An interval set up once keeps logging an old state value. Why?',
      options: ['State updates are asynchronous', 'The interval runs on another thread', 'setInterval copies its arguments', 'Its callback closed over the variables from when it was created'],
      answer: 'Its callback closed over the variables from when it was created',
      explanation: 'That’s a stale closure: later renders create new variables the old callback never sees.',
      stepId: 'stale-closures',
    },
    {
      id: 'js-scope-strict',
      prompt: 'In strict mode, what happens when you assign to an undeclared variable?',
      options: ['It is silently ignored', 'It creates a global, as in sloppy mode', 'It throws instead of creating a global', 'It creates a block-scoped variable'],
      answer: 'It throws instead of creating a global',
      explanation: 'Strict mode turns silent mistakes into errors. It’s automatic in ES modules and classes.',
      stepId: 'patterns',
    },
  ],
}
