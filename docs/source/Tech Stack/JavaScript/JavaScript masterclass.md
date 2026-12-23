# JavaScript masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the JavaScript Module (Tech Stack → JavaScript). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–11 each have a Topic of their own, in order, except Part 5, which has two: Event Loop (its first half, plus “One turn of the loop, in detail” below) and Promises and async/await. The closing “Interview playbook” joins the last Topic, Part 11’s. Its companion, `JavaScript interview questions (150).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt stays out of the site.

## How to use this masterclass

JavaScript looks like Java and behaves like nothing else: it is dynamically typed, single-threaded with an event loop, and built on prototypes rather than classes. Most interview questions probe exactly those three differences, so this masterclass teaches them in learning order and ends with a playbook, practice questions and a cheat sheet.

Each part follows the same pattern: the idea, a short runnable example, the trap interviewers set, and a “Connects to” line pointing at the practice questions at the end. Run every snippet in a browser console or `node` — reading JavaScript is not the same as predicting it.

### JavaScript for a Java developer

| Concept | Java | JavaScript |
| --- | --- | --- |
| Typing | Static, checked at compile time | Dynamic; types live on values, not variables |
| Threads | Many threads, shared memory, locks | One main thread + event loop; workers share nothing by default |
| Objects | Classes are the blueprint | Objects link to other objects (prototypes); `class` is syntax on top |
| Functions | Methods belong to classes; lambdas since Java 8 | Functions are values: stored, passed, returned, closed over |
| `this` | Always the current instance | Decided by *how* a function is called |
| Equality | `==` compares references, `.equals()` values | `===` strict, `==` coerces types first |
| Null | `null` | Two of them: `undefined` (never set) and `null` (set to nothing) |
| Numbers | `int`, `long`, `double`… | One `number` (64-bit float) plus `bigint` |
| Packages | Maven/Gradle, `import` | npm, ES modules (`import`/`export`) |

### The learning path

1. Values and types → 2. Scope and closures → 3. `this` and prototypes → 4. Functions and data → 5. Async and the event loop → 6. Modules and tooling → 7. Modern features → 8. Errors and performance → 9. TypeScript → 10. The browser → 11. Coding challenges.

Parts 2, 3 and 5 carry most interview weight. If time is short, do those first.

The companion [JavaScript interview questions (150)](https://claude.ai/artifact/FG2JR16eqw1krnhNFvf8LE) maps every question to a part here; each part’s “Connects to” line gives its range in the bank.

## Part 1 — Values, types, equality and coercion

JavaScript has seven primitive types and one structural type, and every bug in this part comes from forgetting which is which. Primitives are copied by value and immutable; objects (including arrays and functions) are passed as references.

| Type | Example | `typeof` result |
| --- | --- | --- |
| string | `'hi'` | `'string'` |
| number | `42`, `0.1`, `NaN`, `Infinity` | `'number'` |
| bigint | `9007199254740993n` | `'bigint'` |
| boolean | `true` | `'boolean'` |
| undefined | `let x;` | `'undefined'` |
| null | `null` | `'object'` (a historic bug, kept for compatibility) |
| symbol | `Symbol('id')` | `'symbol'` |
| object | `{}`, `[]`, `new Date()`, functions | `'object'` (functions: `'function'`) |

### Equality

- `===` compares type and value, with no conversion. Use it by default.
- `==` converts types first: `'1' == 1` is `true`, `0 == ''` is `true`, `null == undefined` is `true`.
- `Object.is(a, b)` is `===` with two fixes: `Object.is(NaN, NaN)` is `true` and `Object.is(0, -0)` is `false`.
- Objects compare by reference: `{} === {}` is `false`, exactly like Java’s `==` on objects.

The one place `==` is idiomatic: `x == null` checks for both `null` and `undefined`.

### Truthy and falsy

Exactly eight values are falsy: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else is truthy — including `'0'`, `'false'`, `[]` and `{}`.

```js
const count = 0;
const a = count || 10;  // 10  — || treats 0 as missing
const b = count ?? 10;  // 0   — ?? only replaces null/undefined
const city = user?.address?.city; // undefined instead of a TypeError
```

### Numbers

Every `number` is an IEEE 754 double, like Java’s `double`. So `0.1 + 0.2 === 0.30000000000000004`, and integers are only exact up to `Number.MAX_SAFE_INTEGER` (2^53 − 1). Use `bigint` for larger integers and integer cents (or a decimal library) for money. `NaN` is the only value not equal to itself; test it with `Number.isNaN(x)`.

### Coercion in practice

```js
'5' + 1    // '51'  — + with a string concatenates
'5' - 1    // 4     — other maths operators convert to number
[] + {}    // '[object Object]'
+'42'      // 42    — unary + converts to number
Number('') // 0, but Number('abc') is NaN
```

**Interview trap:** “What does `typeof null` return, and why?” — `'object'`, a bug from the first implementation that can’t be fixed without breaking the web. Check for null with `x === null`.

**Connects to:** practice Q1–Q4 below; bank Q1–15.

## Part 2 — Scope, hoisting and closures

A closure is a function plus the variables it could see when it was created, and those variables stay alive as long as the function does. That one sentence explains private state, factories, memoisation, React hooks and the classic loop bug.

### var, let and const

|  | `var` | `let` | `const` |
| --- | --- | --- | --- |
| Scope | Function | Block `{}` | Block `{}` |
| Hoisted | Yes, initialised to `undefined` | Yes, but in the temporal dead zone until its line | Same as `let` |
| Re-assign | Yes | Yes | No (the object it points to can still change) |
| Re-declare in same scope | Yes | No | No |

Default to `const`, use `let` when you must re-assign, and treat `var` as legacy.

### Hoisting and the temporal dead zone

Before running a scope, the engine registers every declaration in it. Function declarations are hoisted whole, so you can call them above their line. `var` is hoisted as `undefined`. `let`/`const` are hoisted but unusable until their line runs — touching them earlier throws a `ReferenceError` (the temporal dead zone).

```js
console.log(a); // undefined
var a = 1;
console.log(b); // ReferenceError
let b = 2;
sayHi();        // works — declarations are hoisted whole
function sayHi() { console.log('hi'); }
```

### Lexical scope

Scope is decided by where code is *written*, not where it is called. An inner function looks up names in its own scope, then each enclosing scope, out to the module and global scope.

### Closures

```js
function makeCounter() {
  let count = 0;               // private: nothing outside can touch it
  return {
    increment: () => ++count,
    value: () => count,
  };
}
const c = makeCounter();
c.increment(); c.increment();
c.value(); // 2
```

This is how JavaScript did private fields before `#private` existed, and it is how a React component’s event handler still “remembers” the props from its render.

### The loop bug

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 0 1 2
```

`var` gives one `i` shared by all three callbacks; by the time they run the loop has finished. `let` creates a fresh binding per iteration, so each closure captures its own.

### Stale closures

A closure captures the variable, and if that variable is replaced later, an old closure still sees the old one. In React this shows up as an interval that always logs the first state value — Part 5 of the React masterclass (https://claude.ai/artifact/RDqqq5bfonsczr6XYPioR2) returns to it.

**Interview trap:** “Write a function that can only be called once.” Keep a `called` flag and the cached result in a closure:

```js
const once = (fn) => { let done = false, result; return (...args) => done ? result : (done = true, result = fn(...args)); };
```

### IIFEs, the module pattern, currying and strict mode

```js
// IIFE + module pattern: private state before ES modules existed
const counter = (() => { let n = 0; return { inc: () => ++n }; })();

// Currying: f(a, b, c) → f(a)(b)(c), built on closures
const curry = (fn) => function curried(...args) {
  return args.length >= fn.length ? fn(...args) : (...more) => curried(...args, ...more);
};
const add3 = curry((a, b, c) => a + b + c);
add3(1)(2)(3); // 6
```

**Strict mode** (`'use strict'`, automatic in ES modules and classes) turns silent mistakes into errors: assigning an undeclared variable throws instead of creating a global, `this` is `undefined` in plain calls, and writes to read-only properties throw.

**Connects to:** practice Q5–Q9; bank Q16–30.

## Part 3 — this, prototypes and classes

In Java, `this` is fixed to the instance. In JavaScript, `this` is decided at call time by *how* the function is called, and arrow functions don’t have their own `this` at all.

### The four rules for `this` (highest priority first)

1. **`new`** — `new Foo()` creates a fresh object and binds `this` to it.
2. **Explicit** — `fn.call(obj, a, b)`, `fn.apply(obj, [a, b])`, or `fn.bind(obj)` which returns a permanently bound copy.
3. **Method call** — `obj.fn()` binds `this` to `obj` (whatever is left of the dot).
4. **Plain call** — `fn()` gives `undefined` in strict mode and modules (the global object in old sloppy scripts).

**Arrow functions** ignore all four: they take `this` from the surrounding code, like any other closed-over variable.

```js
const user = {
  name: 'Ashish',
  regular() { return this.name; },
  arrow: () => this?.name,
  later() { setTimeout(() => console.log(this.name)); },
};
user.regular();          // 'Ashish'
const f = user.regular;
f();                     // TypeError in strict mode — the method lost its object
user.arrow();            // undefined — arrow took `this` from the module
user.later();            // 'Ashish' — arrow inherits later()'s this
```

The “lost `this`” case is the one that bites: passing `obj.method` as a callback detaches it. Fix it with an arrow wrapper `() => obj.method()` or `obj.method.bind(obj)`.

### Prototypes

Every object has a hidden link, `[[Prototype]]`, to another object. When a property isn’t found on the object, the engine follows the link and keeps going until it reaches `null`. That chain is JavaScript’s inheritance.

```js
const animal = { speak() { return `${this.name} makes a sound`; } };
const dog = Object.create(animal); // dog's prototype is animal
dog.name = 'Rex';
dog.speak();                       // found on animal, `this` is dog
Object.getPrototypeOf(dog) === animal; // true
```

Arrays get `map` from `Array.prototype`, which gets `hasOwnProperty` from `Object.prototype`, whose prototype is `null`.

### Classes are prototypes with better syntax

```js
class Account {
  #balance = 0;                 // truly private field
  static count = 0;
  constructor(owner) { this.owner = owner; Account.count++; }
  deposit(amount) { this.#balance += amount; return this; }
  get balance() { return this.#balance; }
}
class Savings extends Account {
  constructor(owner, rate) { super(owner); this.rate = rate; }
}
```

`deposit` lives once on `Account.prototype`, not on each instance. `typeof Account` is `'function'`. Differences from Java: no overloading (one method per name), no interfaces (TypeScript adds them), and class fields assigned with arrows (`handle = () => {}`) live on each instance, which is why they keep `this`.

**Interview trap:** “What does `new` actually do?” — creates an empty object, sets its prototype to `Constructor.prototype`, runs the constructor with `this` bound to it, and returns that object unless the constructor returns another object.

### instanceof, super and statics

- `x instanceof C` is true when `C.prototype` is anywhere on `x`’s prototype chain.
- In a subclass constructor, `super(...)` must run before `this` is used; `super.method()` calls the parent’s version.
- `static` members live on the class, not instances (`Account.count`); getters and setters compute a property on access.
- Prefer composition (objects holding other objects, or plain functions) over deep `extends` chains — JavaScript allows only single inheritance and has no interfaces.

**Connects to:** practice Q10–Q13; bank Q31–45.

## Part 4 — Functions, arrays and objects

Functions are ordinary values in JavaScript, so most day-to-day code is small functions passed into `map`, `filter` and `reduce` — the same shape as Java Streams, without the `.stream()` and `.collect()`.

### Ways to write a function

```js
function add(a, b) { return a + b; }        // declaration: hoisted, has its own this
const add2 = function (a, b) { return a + b; }; // expression
const add3 = (a, b) => a + b;              // arrow: no own this/arguments, can't be used with new
const greet = (name = 'friend', ...rest) => `Hi ${name}`; // default + rest parameters
```

### Arrays: the Streams equivalents

| Java Streams | JavaScript | Returns |
| --- | --- | --- |
| `map` | `arr.map(fn)` | new array |
| `filter` | `arr.filter(fn)` | new array |
| `reduce` | `arr.reduce(fn, init)` | one value |
| `anyMatch` / `allMatch` | `arr.some(fn)` / `arr.every(fn)` | boolean |
| `findFirst` | `arr.find(fn)` / `arr.findLast(fn)` | element or `undefined` |
| `flatMap` | `arr.flatMap(fn)` | new array |
| `sorted` | `arr.toSorted(fn)` (copy) or `arr.sort(fn)` (in place) | array |
| `Collectors.groupingBy` | `Object.groupBy(arr, fn)` / `Map.groupBy(arr, fn)` | object / Map |

```js
const orders = [
  { id: 1, status: 'paid', total: 40 },
  { id: 2, status: 'open', total: 15 },
  { id: 3, status: 'paid', total: 25 },
];
const paidTotal = orders
  .filter(o => o.status === 'paid')
  .reduce((sum, o) => sum + o.total, 0);   // 65
const byStatus = Object.groupBy(orders, o => o.status); // { paid: [...], open: [...] }
```

**Sorting trap:** `[10, 9, 1].sort()` gives `[1, 10, 9]` because the default compares strings. Always pass a comparator: `sort((a, b) => a - b)`. Also watch which methods mutate: `sort`, `reverse`, `splice`, `push` change the array; `toSorted`, `toReversed`, `toSpliced` and `with` return copies.

### Objects, destructuring and spread

```js
const user = { name: 'Ashish', role: 'dev', address: { city: 'Melbourne' } };
const { name, address: { city }, ...rest } = user; // rest = { role: 'dev' }
const updated = { ...user, role: 'lead' };           // shallow copy with an override
const deep = structuredClone(user);                  // real deep copy
Object.entries(user).forEach(([key, value]) => {});  // iterate pairs
```

Spread copies only one level: `updated.address === user.address` is still `true`. That matters for React state, where you must copy every level you change.

### Higher-order functions you should be able to write

```js
const debounce = (fn, ms) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
};
const memoize = (fn) => {
  const cache = new Map();
  return (arg) => cache.has(arg) ? cache.get(arg) : (cache.set(arg, fn(arg)), cache.get(arg));
};
const compose = (...fns) => (x) => fns.reduceRight((acc, f) => f(acc), x);
```

Debounce waits until calls stop (search boxes); throttle runs at most once per interval (scroll handlers). Both are closures over a timer.

**Connects to:** practice Q14–Q17; bank Q46–60.

## Part 5 — The event loop, promises and async/await

JavaScript runs your code on one thread, and it stays responsive by handing slow work (timers, network, disk) to the runtime and running the callback later. The event loop decides *when* “later” is, and its one rule — drain all microtasks before the next task — answers most output-ordering questions.

*Diagram: Microtasks always run before the next task (the event loop · call stack, runtime APIs and two queues)*

After each task, the loop empties the microtask queue completely before taking the next task, so promise callbacks queued during a task all run first.

### Predict the output

```js
console.log('1 sync');
setTimeout(() => console.log('5 timeout'), 0);
Promise.resolve().then(() => console.log('3 promise'));
queueMicrotask(() => console.log('4 microtask'));
console.log('2 sync');
// 1 sync, 2 sync, 3 promise, 4 microtask, 5 timeout
```

Synchronous code finishes first (it is the current task), then microtasks in the order queued, then the next task — the timeout.

### One turn of the loop, in detail

These details back the Event Loop Topic. They come from the retired Event Loop Source Document; the numbers refer to the sources at the end of this masterclass. **Not yet checked against sources:** tick this off in #14 once every claim below has been checked against the link that backs it.

- **Tasks and microtasks.** A task is a unit of work such as running a script, firing a timer callback or dispatching an event; the loop runs one task to completion. Promise reactions, `queueMicrotask` callbacks and `MutationObserver` callbacks are microtasks. After each task, once the call stack is empty, the browser performs a microtask checkpoint: it runs microtasks until the queue is empty, including any queued while it drains. [1][4][5]
- **Chained `then`.** In `p.then(a).then(b)`, `b` is queued only after `a` has run, behind any microtasks already waiting. [3][4]
- **Rendering.** Between tasks, once microtasks are drained, the browser *may* update the rendering, typically around the display’s refresh rate: `requestAnimationFrame` callbacks, then style, layout and paint. Not every turn renders, and nothing paints while the stack is busy. To yield so the browser can paint, schedule a task such as `setTimeout`, not a microtask. [1][9]
- **Timers are minimums.** The `setTimeout` delay is the minimum wait before the callback is queued; it then waits for the stack, pending microtasks and earlier tasks. After 5 levels of nested `setTimeout` calls, browsers clamp the delay to at least 4 ms. [8]
- **Starvation.** Code that keeps queueing microtasks never lets the loop reach the next task or a render, so the page freezes. It doesn’t overflow the stack, because each microtask starts on an empty stack. [1][4][5]
- **`async`/`await`.** An `async` function runs synchronously until its first `await`. `await value` then suspends the function, and when the awaited promise settles the rest of it resumes as a microtask, so code after an `await` always runs later, even if the awaited value was already resolved. [6]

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
- **Node.js.** Node’s loop (libuv) runs in phases: timers → pending callbacks → idle/prepare → poll (I/O) → check (`setImmediate`) → close callbacks. `process.nextTick` callbacks run after the current operation completes, before the loop continues. In the main module, `setTimeout(cb, 0)` against `setImmediate(cb)` is non-deterministic; inside an I/O callback, `setImmediate` always runs first. [10][11]

### From callbacks to promises to async/await

Callbacks nest (“callback hell”) and make error handling manual. A **promise** is an object for a value that arrives later, in one of three states: pending, fulfilled or rejected. Once settled it never changes. `async/await` is syntax over promises: `await` pauses the function, and the rest of it resumes as a microtask.

```js
async function loadOrder(id) {
  try {
    const res = await fetch(`/api/orders/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`); // fetch only rejects on network failure
    return await res.json();
  } catch (err) {
    console.error('load failed', err);
    throw err;                                        // let the caller decide
  }
}
```

An `async` function always returns a promise, even when you `return 5`.

### Running work in parallel

| Combinator | Settles when | Use for |
| --- | --- | --- |
| `Promise.all([...])` | All fulfil, or the first rejects | Independent calls that all must succeed |
| `Promise.allSettled([...])` | All settle, either way | Dashboards where partial results are fine |
| `Promise.race([...])` | The first settles | Timeouts |
| `Promise.any([...])` | The first fulfils | Fastest mirror or replica |

```js
// Slow: 3 sequential round trips
const a = await getUser(); const b = await getOrders(); const c = await getCart();
// Fast: all three in flight at once
const [user, orders, cart] = await Promise.all([getUser(), getOrders(), getCart()]);
```

### Common mistakes

- **`await` in a `forEach`** — `forEach` ignores returned promises, so nothing waits. Use `for...of` for sequential work or `Promise.all(items.map(...))` for parallel.
- **Forgetting `return` in a `.then` chain** — the next `.then` gets `undefined` and doesn’t wait.
- **Unhandled rejections** — a rejected promise nobody catches crashes Node (since v15) and logs an error in browsers.
- **Blocking the loop** — a 2-second CPU loop freezes the page or stalls every Node request. Move heavy work to a Web Worker or `worker_threads`.
- **Cancellation** — promises can’t be cancelled; pass an `AbortController`’s `signal` to `fetch` and abort it instead.

**Interview trap:** “Is JavaScript single-threaded?” — your code runs on one thread, but the runtime is not: browsers and Node do networking, timers and (in Node) file I/O on other threads, and Workers give you real extra threads that communicate by messages.

**Connects to:** practice Q18–Q23; bank Q61–80.

## Part 6 — Modules, tooling and the runtime landscape

Modern JavaScript uses ES modules (`import`/`export`) everywhere; CommonJS (`require`) survives in older Node code, and knowing how the two differ is a common interview question for full-stack roles.

### ES modules vs CommonJS

|  | ES modules (ESM) | CommonJS (CJS) |
| --- | --- | --- |
| Syntax | `import x from './x.js'`, `export const y` | `const x = require('./x')`, `module.exports = y` |
| Loading | Static: imports are resolved before code runs | Dynamic: `require` runs when the line runs |
| Tree-shaking | Yes — bundlers can drop unused exports | Hard |
| Top-level `await` | Yes | No |
| In Node | `.mjs`, or `"type": "module"` in package.json | `.cjs`, or the default with no `type` |
| Strict mode | Always | Opt-in |

```js
// math.js
export const add = (a, b) => a + b;   // named export
export default function mul(a, b) { return a * b; } // default export

// app.js
import mul, { add } from './math.js';
const { heavy } = await import('./heavy.js');  // dynamic import: loads on demand (code splitting)
```

Prefer named exports: they autocomplete, rename safely, and tree-shake well. Current Node versions can `require()` most ES modules, which has eased the ESM migration, but a new project should simply be ESM.

### The toolchain, by job

| Job | Common choice | What it does |
| --- | --- | --- |
| Package manager | npm, pnpm, Yarn | Installs dependencies, runs scripts; the lockfile pins exact versions |
| Dev server + bundler | Vite | Instant dev server; bundles and minifies for production |
| Type checking | TypeScript (`tsc`) | Catches type errors; Part 9 |
| Linting | ESLint (flat config) | Finds bugs and unsafe patterns |
| Formatting | Prettier or Biome | Ends formatting debates |
| Testing | Vitest or Jest; Playwright for browsers | Unit, integration and end-to-end tests |

The `package.json` file is your `pom.xml`: dependencies, scripts (`npm run build`), and metadata. Semver ranges like `^1.4.2` allow minor and patch upgrades; the lockfile (`package-lock.json`) records what was actually installed, so commit it and use `npm ci` in CI for exact, repeatable installs.

### Where JavaScript runs

- **Browsers** — the DOM, `fetch`, `localStorage`, Web Workers. Engines: V8 (Chrome, Edge), SpiderMonkey (Firefox), JavaScriptCore (Safari).
- **Node.js** — V8 plus file system, networking and process APIs. Node 26 is the current LTS line (LTS since October 2026); Node 24 is in maintenance. From Node 27 (April 2027) there is one major release a year and every release becomes LTS. See the Node.js masterclass (https://claude.ai/artifact/C56QiLi2L99TD4zRaaf12w).
- **Deno and Bun** — newer runtimes with built-in TypeScript, test runners and bundlers; both largely Node-compatible.
- **Edge runtimes** — Cloudflare Workers, Vercel Edge: a trimmed, web-standard API running close to users.

**Interview trap:** “Why can a bundler remove unused code from ESM but not CJS?” — ESM imports and exports are static and known before the code runs; `require` can be called conditionally with a computed path, so the bundler can’t prove code is unused.

### Dependency kinds

| Field | Meaning | Example |
| --- | --- | --- |
| `dependencies` | Needed at runtime | `express`, `react` |
| `devDependencies` | Build and test only | `vite`, `vitest`, `typescript` |
| `peerDependencies` | The host project must supply it | A React component library peering on `react` |

The `"exports"` field defines a package’s public entry points and stops consumers importing its internals.

**Connects to:** practice Q24–Q25; bank Q81–90.

## Part 7 — Modern JavaScript: collections, iterators and recent features

The language gains a small batch of features every June, and the recent ones mostly replace utility-library code. Know the collections and iteration protocol well; know the newest additions by name.

### Map, Set and their weak versions

| Use | Choose | Why |
| --- | --- | --- |
| Keys that aren’t strings, frequent add/remove, ordered iteration | `Map` | Any key type, `.size`, no prototype keys to collide with |
| Unique values, membership tests | `Set` | O(1) `has`; `union`, `intersection`, `difference` built in (ES2025) |
| Data attached to an object without keeping it alive | `WeakMap` / `WeakSet` | Entries vanish when the key object is garbage-collected |
| JSON-shaped records | Plain object | Serialises directly with `JSON.stringify` |

```js
const seen = new Set([1, 2, 2, 3]);          // {1, 2, 3}
const counts = new Map();
for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
```

### Iterators and generators

Anything with a `[Symbol.iterator]()` method works with `for...of`, spread and destructuring. A generator (`function*`) is the easy way to write one: it pauses at each `yield` and resumes when asked for the next value, so it can describe infinite or lazy sequences.

```js
function* ids() { let n = 1; while (true) yield n++; }
const gen = ids();
gen.next().value; // 1

// Iterator helpers (ES2025): lazy map/filter/take on any iterator
const firstThreeEven = ids().filter(n => n % 2 === 0).take(3).toArray(); // [2, 4, 6]

// Async iteration: read a paginated API or a stream
for await (const page of fetchPages('/api/orders')) render(page);
```

### What arrived recently

| Edition | Features worth knowing |
| --- | --- |
| ES2022 | `#private` fields, top-level `await`, `.at(-1)`, `Object.hasOwn`, error `cause` |
| ES2023 | `toSorted`, `toReversed`, `toSpliced`, `with`, `findLast` |
| ES2024 | `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers` |
| ES2025 | Iterator helpers, `Set` methods, `Promise.try`, `RegExp.escape`, JSON modules |
| ES2026 (approved June 2026) | `Map`/`WeakMap` `getOrInsert`, `Math.sumPrecise`, `Error.isError`, `Array.fromAsync`, `Iterator.concat`, `Uint8Array` base64/hex, `JSON.parse` source text access |
| ES2027 (finished, not yet published) | `Temporal` date/time API; `using` / `await using` for automatic cleanup |

```js
const byCity = new Map();
byCity.getOrInsert('Melbourne', []).push(user);   // ES2026: no more has/get/set dance
[1e20, 0.1, -1e20].reduce((a, b) => a + b);      // 0 — the 0.1 is lost
Math.sumPrecise([1e20, 0.1, -1e20]);             // 0.1
```

`Temporal` fixes the old `Date` object’s mutability and time-zone pain; Node 26 already enables it by default; for browsers, check support and use the polyfill or a library such as date-fns until your targets have it. Always check runtime support (MDN’s compatibility tables, or the Node release notes) before using a feature from the last two editions.

### Proxy and Reflect (briefly)

A `Proxy` wraps an object and intercepts reads, writes and calls — the mechanism behind Vue’s reactivity and many mocking libraries. You will rarely write one, but you should be able to say what it is.

### Template literals and how features arrive

```js
const msg = `Order ${id} total ${total.toFixed(2)}`;           // interpolation, multi-line allowed
const q = sql`SELECT * FROM orders WHERE id = ${id}`;          // tagged: sql() receives strings and values separately
```

Tagged templates let a library escape values safely (SQL, HTML) or build styles. New features go through TC39 stages 0–4; stage 3 means engines are implementing it, stage 4 means it ships in the next June edition.

**Connects to:** practice Q26–Q27; bank Q91–102.

## Part 8 — Errors, immutability, memory and performance

JavaScript has no checked exceptions, so nothing forces you to handle an error. Good JavaScript code is explicit about where errors are caught, avoids shared mutation, and keeps the main thread free.

### Errors

```js
class NotFoundError extends Error {
  constructor(resource, options) {
    super(`${resource} not found`, options); // options.cause chains the original error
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
}
```

- You can `throw` anything, so a `catch` must not assume it got an `Error`; ES2026’s `Error.isError(x)` checks reliably.
- `try/catch` catches errors in `await`ed promises, but not in a promise you forgot to await, or in a `setTimeout` callback.
- Fail loudly at boundaries (HTTP handlers, event listeners); don’t swallow errors with an empty `catch`.

### Immutability

`const` stops re-assignment, not mutation. For immutable data, copy instead of changing: spread, `toSorted`, `structuredClone`. `Object.freeze(obj)` blocks changes but only one level deep. Libraries like Immer let you write “mutating” code that produces a copy — Redux Toolkit uses it.

### Memory and garbage collection

V8 frees objects that nothing reachable refers to (mark-and-sweep, with a fast young generation). Leaks happen when you keep a reference by accident:

- Event listeners and intervals never removed (`removeEventListener`, `clearInterval`, an effect cleanup in React).
- Ever-growing module-level caches or arrays — cap them, or use `WeakMap` keyed by the object.
- Closures that hold a large object they no longer need.
- Detached DOM nodes still referenced from JavaScript.

Find them with the Memory panel in Chrome DevTools (compare two heap snapshots) or `node --inspect`.

### Performance basics

| Problem | Fix |
| --- | --- |
| A long synchronous loop freezes the UI | Split the work, or move it to a Web Worker / `worker_threads` |
| Handler fires on every keystroke or scroll | Debounce or throttle (Part 4) |
| Sequential `await`s on independent calls | `Promise.all` (Part 5) |
| O(n²) lookups like `arr.find` inside a loop | Build a `Map` or `Set` first for O(1) lookups |
| Large JavaScript bundle | Code-split with dynamic `import()`, tree-shake, drop heavy libraries |
| Layout thrashing in the browser | Batch DOM reads, then writes; animate `transform` and `opacity` |

Measure before optimising: `performance.now()`, the DevTools Performance panel, and Lighthouse for page metrics.

**Connects to:** practice Q28–Q29; bank Q103–112.

## Part 9 — The TypeScript bridge

TypeScript is JavaScript with a compile-time type checker, and it is the default for professional React and Node work. Its types are erased before the code runs, so everything in Parts 1–8 still applies at runtime — TypeScript cannot stop bad data arriving from an API.

### The ideas that differ from Java

| Idea | What it means |
| --- | --- |
| Structural typing | Two types are compatible if their shapes match; names don’t matter (Java is nominal) |
| Inference | `const n = 5` is already `number`; annotate function boundaries, not every variable |
| Union types | `string \| null`, `'open' \| 'paid'` — a value is one of several types |
| Narrowing | `if (typeof x === 'string')`, `in`, `instanceof` and discriminant checks refine a union |
| `unknown` vs `any` | `unknown` forces you to narrow before use; `any` switches checking off — avoid it |
| Erasure | No types at runtime: validate external data with a schema library such as Zod |

```ts
type Order =
  | { status: 'open'; items: Item[] }
  | { status: 'paid'; items: Item[]; paidAt: Date }
  | { status: 'cancelled'; reason: string };

function describe(order: Order): string {
  switch (order.status) {          // discriminated union: status narrows the type
    case 'open': return `${order.items.length} items`;
    case 'paid': return `paid ${order.paidAt.toISOString()}`;
    case 'cancelled': return order.reason;
    default: { const never: never = order; return never; } // compile error if a case is missing
  }
}
```

### Generics and utility types

```ts
function first<T>(items: T[]): T | undefined { return items[0]; }

interface User { id: string; name: string; email: string; role: 'dev' | 'lead' }
type UserPreview = Pick<User, 'id' | 'name'>;
type UserPatch   = Partial<Omit<User, 'id'>>;
type ById        = Record<string, User>;
```

`interface` and `type` overlap heavily: use `interface` for object shapes that might be extended, `type` for unions and computed types.

### Settings that matter

Turn on `"strict": true` in `tsconfig.json` from day one — it enables `strictNullChecks`, which catches most real bugs. Node 24 and later can run `.ts` files directly by stripping types, but you still run `tsc --noEmit` in CI to actually check them.

**Connects to:** practice Q30; bank Q113–122.

## Part 10 — The browser: DOM, events, storage, security and performance

Frameworks hide the browser, but interviews still ask how it works underneath: how events travel, where data can be stored safely, what CORS, XSS and CSRF are, and what happens between typing a URL and seeing a page.

### The DOM and events

```js
const list = document.querySelector('#orders');
const li = document.createElement('li');
li.textContent = order.name;          // textContent, never innerHTML, for user data
list.append(li);

// Event delegation: one listener for every current and future row
list.addEventListener('click', (e) => {
  const row = e.target.closest('li[data-id]');
  if (row) select(row.dataset.id);
});
```

Events travel in three phases: **capture** (window down to the target), **target**, and **bubble** (back up). Listeners run in the bubble phase unless `{ capture: true }`. `preventDefault()` cancels the browser’s default action (submitting a form, following a link); `stopPropagation()` stops the event reaching other elements. Remove listeners you no longer need, or pass `{ signal }` from an `AbortController` and abort it.

### Storage

| Store | Lifetime | Size | Sent to server | Use for |
| --- | --- | --- | --- | --- |
| Cookies | Set by expiry | \~4 KB each | Every request to the domain | Session ids (httpOnly, Secure, SameSite) |
| `localStorage` | Until cleared | \~5 MB, synchronous | No | Preferences, non-sensitive cache |
| `sessionStorage` | Until the tab closes | \~5 MB | No | Per-tab wizard state |
| IndexedDB | Until cleared | Large, async | No | Offline data, big caches |
| Cache Storage | Until cleared | Large | No | Service worker response caches |

Anything JavaScript can read, an XSS attack can read. Keep session tokens in httpOnly cookies, not `localStorage`.

### Web security essentials

| Threat | What happens | Defence |
| --- | --- | --- |
| XSS | Attacker’s script runs in your page | Frameworks escape output; never inject user HTML (sanitise with DOMPurify if you must); Content-Security-Policy |
| CSRF | Another site makes the browser send your cookies | `SameSite=Lax/Strict` cookies, CSRF tokens, checking `Origin` |
| Clickjacking | Your page framed invisibly | `frame-ancestors` in CSP |
| CORS errors | Browser blocks reading a cross-origin response | The server must send `Access-Control-Allow-Origin` (and handle the OPTIONS preflight); CORS protects users, not your API |

### From URL to pixels

1. DNS resolves the host; a TCP + TLS (or QUIC for HTTP/3) connection opens.
2. The browser sends the HTTP request; the server (or CDN) responds.
3. HTML is parsed into the DOM; CSS into the CSSOM. `<script>` without `async`/`defer` blocks parsing.
4. DOM + CSSOM → render tree → layout (positions) → paint → composite.
5. JavaScript runs, may change the DOM, and the browser re-renders what changed.

`defer` scripts run in order after parsing; `async` scripts run as soon as they download, in any order; `type="module"` scripts defer by default.

### Caching, performance and workers

- **HTTP caching:** `Cache-Control: max-age=31536000, immutable` for hashed assets; `no-cache` plus `ETag` for HTML so it revalidates (304 Not Modified).
- **Core Web Vitals:** LCP (largest content loads quickly), INP (interactions respond quickly), CLS (layout doesn’t jump). Measure with Lighthouse and real-user monitoring.
- **Observers:** `IntersectionObserver` for lazy loading and infinite scroll; `ResizeObserver` for element size changes.
- **Workers:** Web Workers run heavy computation off the main thread; Service Workers intercept network requests for offline support and caching.
- **Real-time:** WebSockets for two-way messaging; Server-Sent Events for a server-to-client stream over plain HTTP; polling only when nothing else is available.

**Connects to:** bank Q123–138.

## Part 11 — Coding challenges with worked solutions

Live JavaScript rounds reuse a small set of utilities. Each one below exercises a part of this masterclass; write it yourself first, then compare. Say the edge cases out loud — interviewers score that as much as the code.

### Timing: debounce and throttle (Part 4)

```js
function debounce(fn, ms) {
  let timer;
  return function (...args) {                  // regular function keeps the caller's this
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
function throttle(fn, ms) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn.apply(this, args); }
  };
}
```

### Data: deep clone, flatten, get-by-path (Parts 1, 4)

```js
function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);            // cycles
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const [k, v] of Object.entries(value)) copy[k] = deepClone(v, seen);
  return copy;
}
const flatten = (arr) => arr.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), []);
function get(obj, path, fallback) {
  const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur = obj;
  for (const k of keys) { if (cur == null) return fallback; cur = cur[k]; }
  return cur ?? fallback;
}
```

### Functions: memoize, curry, bind (Parts 2, 3, 4)

```js
function memoize(fn) {
  const cache = new Map();
  return (...args) => {
    const key = JSON.stringify(args);                   // fine for primitive arguments
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}
Function.prototype.myBind = function (thisArg, ...bound) {
  const fn = this;
  return function (...args) { return fn.apply(new.target ? this : thisArg, [...bound, ...args]); };
};
```

(`curry` is in Part 2.)

### Events: a tiny EventEmitter (Part 4)

```js
class Emitter {
  #listeners = new Map();
  on(evt, fn) { (this.#listeners.get(evt) ?? this.#listeners.set(evt, new Set()).get(evt)).add(fn); return () => this.off(evt, fn); }
  off(evt, fn) { this.#listeners.get(evt)?.delete(fn); }
  once(evt, fn) { const off = this.on(evt, (...a) => { off(); fn(...a); }); return off; }
  emit(evt, ...args) { for (const fn of [...(this.#listeners.get(evt) ?? [])]) fn(...args); }
}
```

### Async: Promise.all, a pool, retry (Part 5)

```js
function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = []; let done = 0;
    if (items.length === 0) return resolve(results);
    items.forEach((p, i) => Promise.resolve(p).then(v => {
      results[i] = v;
      if (++done === items.length) resolve(results);
    }, reject));
  });
}
async function pool(items, limit, worker) {
  const results = []; let next = 0;
  const run = async () => { while (next < items.length) { const i = next++; results[i] = await worker(items[i]); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function retry(fn, attempts = 3, baseMs = 200) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) { if (i >= attempts - 1) throw e; await sleep(baseMs * 2 ** i + Math.random() * baseMs); }
  }
}
```

`allSettled` is the same as `promiseAll` but stores `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }` and never rejects.

### Caching: LRU in O(1) (Part 7)

```js
class LRU {
  #map = new Map();
  constructor(capacity) { this.capacity = capacity; }
  get(k) { if (!this.#map.has(k)) return undefined; const v = this.#map.get(k); this.#map.delete(k); this.#map.set(k, v); return v; }
  put(k, v) {
    this.#map.delete(k); this.#map.set(k, v);
    if (this.#map.size > this.capacity) this.#map.delete(this.#map.keys().next().value); // oldest = first key
  }
}
```

A `Map` remembers insertion order, so re-inserting on access keeps the most recent entry last and the least recent first.

**Connects to:** bank Q139–150 (and Q28, Q29, Q45, Q57, Q60, Q75–77).

## Interview playbook

JavaScript interviews test prediction (“what does this print?”), small implementations (debounce, promise utilities) and judgement (when to use what). Answer in that order: state the rule, trace the example, name the trade-off.

- **Output questions:** say which part applies (coercion, hoisting, `this`, event loop) before tracing. Trace out loud, line by line.
- **Implement-this questions:** debounce, throttle, `once`, `memoize`, `Promise.all`, deep clone, flatten, an event emitter. Write the happy path, then name the edge cases (errors, `this`, arguments).
- **Java bridge:** you can credibly say “in Java I’d use a `CompletableFuture`; in JavaScript the equivalent is a promise, and `Promise.all` is `allOf`”. Use only comparisons you can defend.
- **Your own story:** have one real example of an async bug, a performance fix or a TypeScript migration from your own work. Use only what you actually did.

## Practice questions

Open each to check your answer.

- Q1. What are JavaScript's primitive types, and how do they differ from objects?

  string, number, bigint, boolean, undefined, null, symbol. Primitives are immutable and copied by value; objects are mutable and passed by reference. (Part 1)
- Q2. Difference between == and ===? When is == acceptable?

  === compares without conversion; == coerces types first. `x == null` is the accepted use: it matches null and undefined. (Part 1)
- Q3. Why is 0.1 + 0.2 !== 0.3, and how do you handle money?

  Numbers are 64-bit binary floats, which can’t represent 0.1 exactly. Store money as integer cents, or use a decimal library. (Part 1)
- Q4. Difference between || and ??

  || falls back on any falsy value (0, ‘’, false); ?? only on null or undefined. Use ?? for defaults where 0 or ‘’ is valid. (Part 1)
- Q5. Explain var, let and const.

  var is function-scoped and hoisted as undefined; let/const are block-scoped and in the temporal dead zone until declared; const can’t be re-assigned but its object can mutate. (Part 2)
- Q6. What is hoisting? What is the temporal dead zone?

  Declarations are registered before a scope runs. Functions are usable early, var reads undefined, let/const throw ReferenceError until their line — that gap is the TDZ. (Part 2)
- Q7. What is a closure? Give a practical use.

  A function plus the variables in scope where it was created, kept alive with it. Uses: private state, factories, memoisation, debounce, React handlers. (Part 2)
- Q8. Why does a var loop with setTimeout print 3 3 3?

  One shared var binding; callbacks run after the loop ends. let creates a new binding per iteration, giving 0 1 2. (Part 2)
- Q9. Implement once(fn).

  Close over a done flag and cached result; on later calls return the cache. See Part 2’s snippet. (Part 2)
- Q10. How is `this` determined?

  new → the new object; call/apply/bind → the given object; obj.fn() → obj; plain call → undefined in strict mode. Arrow functions take this from the enclosing scope. (Part 3)
- Q11. Difference between call, apply and bind?

  call and apply invoke immediately (arguments listed vs as an array); bind returns a new function with this fixed. (Part 3)
- Q12. Explain prototypal inheritance.

  Objects link to a prototype; missing properties are looked up along the chain to null. Classes are syntax over this: methods live on Class.prototype. (Part 3)
- Q13. What does `new` do?

  Creates an object, links it to Constructor.prototype, runs the constructor with this bound to it, returns it unless the constructor returns another object. (Part 3)
- Q14. map vs forEach vs reduce?

  map returns a new array of the same length; forEach returns undefined and is for side effects; reduce folds to one value. (Part 4)
- Q15. Why does \[10, 9, 1\].sort() give \[1, 10, 9\]?

  Default sort compares strings. Pass (a, b) => a - b. Prefer toSorted to avoid mutating. (Part 4)
- Q16. Shallow vs deep copy?

  Spread and Object.assign copy one level; nested objects are shared. structuredClone makes a deep copy (no functions). (Part 4)
- Q17. Implement debounce. Debounce vs throttle?

  Clear and restart a timer on each call; fire after quiet. Throttle fires at most once per interval. (Part 4)
- Q18. Explain the event loop.

  One task runs to completion; then every microtask drains; then rendering (browser); then the next task. Slow work runs in the runtime and queues callbacks. (Part 5)
- Q19. Microtask vs macrotask — give examples.

  Microtasks: promise callbacks, await continuations, queueMicrotask. Tasks: setTimeout, setInterval, I/O, UI events. Microtasks always go first. (Part 5)
- Q20. Promise.all vs allSettled vs race vs any?

  all: all succeed or first failure; allSettled: every outcome; race: first to settle; any: first success. (Part 5)
- Q21. Why doesn't await work inside forEach?

  forEach ignores returned promises. Use for...of (sequential) or Promise.all with map (parallel). (Part 5)
- Q22. Implement Promise.all.

  Return a new promise; track results by index and a count; resolve when the count reaches the length; reject on the first error; resolve immediately for an empty array. (Part 5)
- Q23. How do you cancel a fetch or add a timeout?

  AbortController: pass its signal to fetch and call abort(); AbortSignal.timeout(ms) for timeouts. (Part 5)
- Q24. ES modules vs CommonJS?

  ESM is static, async-capable, tree-shakeable and strict; CJS is dynamic require. New code should be ESM. (Part 6)
- Q25. What do package-lock.json and npm ci do?

  The lockfile pins exact installed versions; npm ci installs exactly those and fails if package.json disagrees — repeatable CI builds. (Part 6)
- Q26. Map vs plain object? When WeakMap?

  Map: any key type, size, safe iteration order, no prototype keys. WeakMap: attach data to objects without preventing garbage collection. (Part 7)
- Q27. What is a generator, and where is it useful?

  A function that pauses at yield and resumes on next(). Lazy or infinite sequences, custom iterators, async pagination. (Part 7)
- Q28. How do memory leaks happen in JavaScript?

  Keeping references by accident: listeners or timers never removed, growing caches, closures over large objects, detached DOM nodes. Diagnose with heap snapshots. (Part 8)
- Q29. A page freezes when a button is clicked. How do you investigate?

  Profile in DevTools Performance; look for a long task. Split the work, move it to a Worker, or fix the algorithm (e.g. Map lookups). (Part 8)
- Q30. any vs unknown? Why validate API data even with TypeScript?

  any disables checking; unknown requires narrowing. Types are erased at runtime, so external data must be validated (e.g. Zod). (Part 9)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| Falsy | `false 0 -0 0n '' null undefined NaN` |
| Equality | `===` by default; `x == null` is the one exception |
| Scope | `const` > `let` > never `var` |
| `this` | new > bind/call/apply > obj.fn() > plain call; arrows inherit |
| Event loop | task → all microtasks → render → next task |
| Parallel async | `Promise.all`, never `await` in `forEach` |
| Copies | spread is shallow; `structuredClone` is deep |
| Mutating array methods | `sort reverse splice push pop shift unshift` |
| Modules | ESM, named exports, dynamic `import()` to split |
| TypeScript | `strict: true`, `unknown` not `any`, validate at the boundary |

## Sources

For “One turn of the loop, in detail” (Part 5):

1. HTML Standard, “Event loops”: <https://html.spec.whatwg.org/multipage/webappapis.html#event-loops>
2. MDN, “The event loop” (JavaScript execution model): <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop>
3. ECMAScript spec, “Jobs and Host Operations to Enqueue Jobs”: <https://tc39.es/ecma262/#sec-jobs>
4. Jake Archibald, “Tasks, microtasks, queues and schedules”: <https://jakearchibald.com/2015/tasks-microtasks-queues-and-schedules/>
5. MDN, “Using microtasks in JavaScript with queueMicrotask()”: <https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide>
6. MDN, `await`: <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await>
7. MDN, “In depth: Microtasks and the JavaScript runtime environment”: <https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide/In_depth>
8. MDN, `setTimeout()` (minimum delay, nested-timeout clamping): <https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout>
9. MDN, `requestAnimationFrame()`: <https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame>
10. Node.js, “The Node.js Event Loop”: <https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick>
11. Node.js, “Understanding process.nextTick()”: <https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick>
