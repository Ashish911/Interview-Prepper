# JavaScript interview questions (150)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the JavaScript Module (Tech Stack → JavaScript), beside `JavaScript masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

These 150 questions cover what JavaScript interviews for full-stack roles ask, from fundamentals to senior-level judgement. Each is tagged **B** (basic), **I** (intermediate) or **A** (advanced), and each answer ends with the [JavaScript masterclass](https://claude.ai/artifact/TGyz7c8LbDsLNvrKDNe6FW) part that teaches it. Answer out loud first, then open the question to check.

| Questions | Topic | Masterclass part |
| --- | --- | --- |
| Q1–15 | Values, types, coercion | Part 1 |
| Q16–30 | Scope, hoisting, closures | Part 2 |
| Q31–45 | `this`, prototypes, classes | Part 3 |
| Q46–60 | Functions, arrays, objects | Part 4 |
| Q61–80 | Event loop, promises, async/await | Part 5 |
| Q81–90 | Modules, tooling, runtimes | Part 6 |
| Q91–102 | Modern JavaScript | Part 7 |
| Q103–112 | Errors, memory, performance | Part 8 |
| Q113–122 | TypeScript | Part 9 |
| Q123–138 | Browser, DOM, storage, web security | Part 10 |
| Q139–150 | Coding challenges | Part 11 |

A sensible plan: all B questions first, then I, then A; redo any you missed a week later.

## Values, types and coercion (Q1–15)

- Q1 · B · List JavaScript's primitive types.

  string, number, bigint, boolean, undefined, null, symbol. Everything else is an object. → Part 1
- Q2 · B · How do primitives and objects differ when assigned or passed to a function?

  Primitives are copied by value and immutable; objects are passed as a reference to the same object, so mutations are visible to the caller. → Part 1
- Q3 · B · Difference between null and undefined?

  undefined means never assigned (missing property, missing argument); null is an intentional “no value”. typeof undefined is ‘undefined’, typeof null is ‘object’. → Part 1
- Q4 · B · == vs === vs Object.is?

  === compares without coercion; == coerces first; Object.is is === except NaN equals NaN and 0 differs from -0. → Part 1
- Q5 · B · Which values are falsy?

  false, 0, -0, 0n, ‘’, null, undefined, NaN. ‘0’, \[\] and {} are truthy. → Part 1
- Q6 · B · What does typeof return for an array, a function and null?

  ‘object’, ‘function’, ‘object’. Use Array.isArray for arrays and === null for null. → Part 1
- Q7 · I · What do '5' + 1, '5' - 1 and +'' evaluate to?

  ‘51’ (string concatenation), 4 (numeric conversion), 0. + with a string concatenates; other arithmetic converts to number. → Part 1
- Q8 · I · Why is 0.1 + 0.2 !== 0.3? How should money be handled?

  IEEE 754 doubles can’t represent 0.1 exactly. Use integer cents or a decimal library; compare floats with a tolerance. → Part 1
- Q9 · I · What is NaN and how do you test for it?

  A number value for invalid numeric results; the only value not equal to itself. Use Number.isNaN, not the coercing global isNaN. → Part 1
- Q10 · I · What is Number.MAX\_SAFE\_INTEGER and when do you need bigint?

  2^53 − 1, the largest integer represented exactly. Use bigint for larger ids, counters or cryptographic math; bigint and number don’t mix in arithmetic. → Part 1
- Q11 · B · || vs ?? vs ?.

  || defaults on any falsy value; ?? only on null/undefined; ?. short-circuits property access to undefined instead of throwing. → Part 1
- Q12 · I · Why is \[\] == \!\[\] true?

  \!\[\] is false; == converts both sides: \[\] → ‘’ → 0 and false → 0, so 0 == 0. A classic reason to use ===. → Part 1
- Q13 · I · How do you convert strings to numbers safely?

  Number(s) for whole-string conversion (NaN on junk), parseInt(s, 10) to read a leading integer, then check Number.isNaN or Number.isFinite. → Part 1
- Q14 · A · How does JavaScript convert an object to a primitive?

  It calls Symbol.toPrimitive if present, otherwise valueOf then toString (or the reverse for a string hint). That’s why \[\] + {} is ‘\[object Object\]’. → Part 1
- Q15 · A · What is a Symbol used for?

  Unique property keys that can’t collide with others, and well-known symbols that customise language behaviour (Symbol.iterator, Symbol.toPrimitive). → Parts 1, 7

## Scope, hoisting and closures (Q16–30)

- Q16 · B · Compare var, let and const.

  var: function-scoped, hoisted as undefined, re-declarable. let/const: block-scoped, temporal dead zone; const can’t be re-assigned. → Part 2
- Q17 · B · What is hoisting?

  Declarations are registered before a scope runs: function declarations whole, var as undefined, let/const/class uninitialised. → Part 2
- Q18 · I · What is the temporal dead zone?

  The span between entering a scope and a let/const/class declaration line, where accessing the name throws ReferenceError. → Part 2
- Q19 · B · What is lexical scope?

  Scope is fixed by where code is written; inner functions see outer variables regardless of where they’re called. → Part 2
- Q20 · B · What is a closure?

  A function bundled with references to the variables in scope when it was created, which stay alive as long as the function does. → Part 2
- Q21 · I · Give three practical uses of closures.

  Private state (counters, modules), function factories and partial application, memoisation/debounce/once wrappers. → Part 2
- Q22 · I · Why does a var loop with setTimeout print the final value, and how do you fix it?

  One shared binding read after the loop ends. Use let (fresh binding per iteration) or pass the value into a closure. → Part 2
- Q23 · I · Function declaration vs function expression?

  Declarations are hoisted whole and callable before their line; expressions are values assigned when the line runs. → Parts 2, 4
- Q24 · I · What is an IIFE and why was it used?

  An immediately invoked function expression creating a private scope; used before modules and block scope existed. → Part 2
- Q25 · I · What is the module pattern?

  A closure (often an IIFE) that returns a public API while keeping internals private; ES modules replace it. → Parts 2, 6
- Q26 · I · What is a stale closure?

  A callback that captured an older variable binding or value and keeps reading it after newer values exist, common in React effects and intervals. → Part 2
- Q27 · A · Can closures cause memory leaks?

  Yes: a long-lived closure (listener, timer, cache) keeps everything it references reachable. Remove listeners and avoid capturing large objects. → Parts 2, 8
- Q28 · I · Implement once(fn).

  Close over a done flag and result; first call runs fn and caches, later calls return the cache. → Part 2
- Q29 · I · What is currying? Implement curry for a 3-argument function.

  Turning f(a, b, c) into f(a)(b)(c). Return functions that collect arguments until fn.length are gathered, then call fn. → Parts 2, 11
- Q30 · A · What is strict mode and what does it change?

  Opt-in stricter semantics, default in modules and classes: no implicit globals, this undefined in plain calls, errors on writes to read-only properties. → Parts 2, 3

## this, prototypes and classes (Q31–45)

- Q31 · B · How is `this` decided?

  By the call: new → new object; call/apply/bind → given object; obj.fn() → obj; plain call → undefined in strict mode. → Part 3
- Q32 · B · How do arrow functions handle `this`?

  They have no own this; they use the enclosing scope’s. They also have no arguments object and can’t be constructors. → Part 3
- Q33 · B · call vs apply vs bind?

  call(thisArg, a, b) and apply(thisArg, \[a, b\]) invoke now; bind returns a new function with this (and optionally arguments) fixed. → Part 3
- Q34 · I · Why does passing obj.method as a callback lose `this`?

  The function is detached from obj and called plainly. Fix with an arrow wrapper, bind, or a class field arrow. → Part 3
- Q35 · B · What is the prototype chain?

  Each object links to a prototype; property lookups walk the chain until found or null. → Part 3
- Q36 · I · **proto** vs prototype?

  prototype is a property on constructor functions, used as the prototype of instances; **proto** (prefer Object.getPrototypeOf) is an object’s actual link. → Part 3
- Q37 · I · What does `new` do, step by step?

  Creates an object, links it to Constructor.prototype, runs the constructor with this bound, returns the object unless another object is returned. → Part 3
- Q38 · I · Are ES classes real classes?

  They’re syntax over prototypes and constructor functions, with stricter rules (must use new, strict mode, non-enumerable methods). → Part 3
- Q39 · I · How do you make truly private fields?

  \#private class fields (enforced by the engine), or closures; the old \_underscore convention is only a hint. → Parts 2, 3
- Q40 · I · What do static members and getters/setters do?

  Static members live on the class itself; get/set define computed properties with logic on read or write. → Part 3
- Q41 · I · What does super do?

  super(...) calls the parent constructor (required before using this in a subclass); super.method() calls the parent’s method. → Part 3
- Q42 · A · Method on the prototype vs arrow function class field: trade-offs?

  Prototype methods are shared (memory-efficient) but can lose this; arrow fields bind this but create one function per instance and aren’t on the prototype. → Part 3
- Q43 · I · How does instanceof work?

  It checks whether Constructor.prototype appears in the object’s prototype chain (customisable via Symbol.hasInstance). → Part 3
- Q44 · A · Composition vs inheritance in JavaScript?

  Prefer composing small objects and functions (or mixins) over deep class hierarchies; JavaScript has single inheritance and no interfaces. → Part 3
- Q45 · A · Implement Function.prototype.bind.

  Return a function that calls the original with fn.apply(thisArg, \[...boundArgs, ...args\]); handle new by checking new.target. → Parts 3, 11

## Functions, arrays and objects (Q46–60)

- Q46 · B · What makes functions "first-class"?

  They are values: stored in variables, passed as arguments, returned from functions, given properties. → Part 4
- Q47 · B · What is a higher-order function?

  One that takes or returns a function: map, filter, debounce, middleware factories. → Part 4
- Q48 · B · map vs forEach vs filter vs reduce?

  map transforms to a new array; forEach only runs side effects; filter keeps matching items; reduce folds to one value. → Part 4
- Q49 · B · Rest parameters vs spread syntax?

  Rest gathers remaining arguments into an array (...args in a parameter list); spread expands an iterable or object into elements or properties. → Part 4
- Q50 · B · What is destructuring? Show defaults and renaming.

  Unpacking values: const { name: n = ‘anon’, ...rest } = user; const \[first, , third\] = arr. → Part 4
- Q51 · I · Shallow vs deep copy; how do you deep copy?

  Spread/Object.assign copy one level; structuredClone deep-copies (no functions, DOM nodes or class prototypes). → Part 4
- Q52 · I · Which array methods mutate, and what are the non-mutating alternatives?

  sort, reverse, splice, push/pop/shift/unshift, fill mutate; toSorted, toReversed, toSpliced, with, spread/concat return copies. → Part 4
- Q53 · I · Why does \[10, 9, 1\].sort() give \[1, 10, 9\]?

  Default sort converts to strings. Pass a comparator (a, b) => a - b. → Part 4
- Q54 · I · How do you group an array of orders by status?

  Object.groupBy(orders, o => o.status) or Map.groupBy, or reduce into an object. → Parts 4, 7
- Q55 · I · Object.keys vs Object.entries vs for...in?

  keys/entries list own enumerable string keys; for...in also walks inherited enumerable keys. Prefer Object.entries with for...of. → Part 4
- Q56 · I · Object.freeze vs const?

  const prevents re-assigning the variable; freeze prevents changing the object’s own properties, one level deep. → Parts 4, 8
- Q57 · I · Debounce vs throttle; implement debounce.

  Debounce runs after calls stop for N ms; throttle runs at most once per N ms. Debounce: clearTimeout then setTimeout in a closure. → Parts 4, 11
- Q58 · I · What is memoisation? When is it unsafe?

  Caching results by arguments. Unsafe for impure functions, unbounded caches, or object arguments compared by reference. → Part 4
- Q59 · A · What are pure functions and why do they matter?

  Same inputs, same output, no side effects; they’re easy to test, cache and parallelise, and React relies on render purity. → Part 4
- Q60 · A · Implement compose and pipe.

  compose = (...fns) => x => fns.reduceRight((v, f) => f(v), x); pipe uses reduce left to right. → Parts 4, 11

## Event loop, promises and async/await (Q61–80)

- Q61 · B · Is JavaScript single-threaded?

  Your code runs on one thread with an event loop; the runtime uses other threads for I/O and timers, and Workers add real threads. → Part 5
- Q62 · B · Explain the event loop.

  Run one task to completion, drain all microtasks, render (browser), take the next task; async work completes elsewhere and queues callbacks. → Part 5
- Q63 · I · Microtasks vs tasks: examples and order?

  Microtasks: promise reactions, await continuations, queueMicrotask. Tasks: timers, I/O, events. All microtasks run before the next task. → Part 5
- Q64 · I · Predict: log 1; setTimeout(log 2); Promise.resolve().then(log 3); log 4.

  1, 4, 3, 2. → Part 5
- Q65 · B · What are the states of a promise?

  Pending, then fulfilled or rejected (together “settled”); a settled promise never changes. → Part 5
- Q66 · I · What does .then return?

  A new promise resolved with the handler’s return value (or adopting a returned promise, or rejected if it throws), enabling chains. → Part 5
- Q67 · B · How does async/await relate to promises?

  An async function returns a promise; await pauses it until a promise settles and resumes as a microtask. → Part 5
- Q68 · B · How do you handle errors with async/await?

  try/catch around awaits, or .catch on the returned promise; rejections propagate like thrown errors. → Part 5
- Q69 · I · Promise.all, allSettled, race and any?

  all: all fulfil or first rejection; allSettled: every outcome; race: first settled; any: first fulfilled (AggregateError if none). → Part 5
- Q70 · I · Sequential vs parallel awaits: how and when?

  Sequential awaits for dependent calls; start independent calls together and await Promise.all. → Part 5
- Q71 · I · Why doesn't await inside forEach wait?

  forEach ignores returned promises. Use for...of or Promise.all(items.map(...)). → Part 5
- Q72 · I · Does fetch reject on a 404 or 500?

  No; it rejects only on network failure. Check res.ok or res.status. → Part 5
- Q73 · I · How do you cancel a request or add a timeout?

  AbortController.signal passed to fetch, then abort(); or AbortSignal.timeout(ms) and AbortSignal.any. → Part 5
- Q74 · I · What happens to an unhandled rejection?

  Browsers fire unhandledrejection and log it; Node crashes the process by default since v15. → Parts 5, 8
- Q75 · A · Implement Promise.all.

  New promise; for each input, Promise.resolve(p).then(store at index, count++, resolve when count equals length); reject on first error; resolve \[\] for empty input. → Parts 5, 11
- Q76 · A · Run 100 requests with at most 5 in flight.

  A promise pool: start 5 workers that pull the next item from a shared index until done; await all workers. → Parts 5, 11
- Q77 · A · Implement retry with exponential backoff and jitter.

  Loop attempts; on failure wait base × 2^attempt plus random jitter, stop after N tries; retry only safe or idempotent operations. → Parts 5, 11
- Q78 · A · How do you avoid blocking the main thread with CPU work?

  Chunk the work and yield (setTimeout, scheduler.yield), or move it to a Web Worker / worker\_threads. → Parts 5, 8
- Q79 · A · What is Promise.withResolvers for?

  Creating a promise plus its resolve/reject functions outside the executor, useful when bridging callbacks or events. → Parts 5, 7
- Q80 · A · What are async iterators and for await...of?

  Iterators whose next() returns promises; for await consumes streams, paginated APIs or async generators one item at a time. → Parts 5, 7

## Modules and tooling (Q81–90)

- Q81 · B · ES modules vs CommonJS?

  ESM: import/export, static, strict, top-level await, tree-shakeable. CJS: require/module.exports, dynamic, Node’s older default. → Part 6
- Q82 · B · Named vs default exports?

  Named exports are imported by exact name (better refactoring and autocomplete); one default per module, imported under any name. → Part 6
- Q83 · I · What is tree-shaking and why does it need ESM?

  Removing unused exports at build time; it needs static imports to prove code is unused. → Part 6
- Q84 · I · What does dynamic import() give you?

  A promise for a module loaded on demand, enabling code splitting and conditional loading. → Part 6
- Q85 · B · What's in package.json?

  Name, version, dependencies and devDependencies, scripts, “type” (module or commonjs), entry points (“exports”), engines. → Part 6
- Q86 · I · What does ^1.4.2 mean, and why commit the lockfile?

  Any 1.x.y ≥ 1.4.2. The lockfile pins the exact tree so every install, including CI with npm ci, is identical. → Part 6
- Q87 · I · dependencies vs devDependencies vs peerDependencies?

  Runtime needs; build/test-only tools; packages the host must provide (e.g. a React component library peers on react). → Part 6
- Q88 · I · What does a bundler like Vite do?

  Dev server with fast module reloading; production build that bundles, minifies, splits and hashes assets. → Part 6
- Q89 · I · What are ESLint and Prettier for?

  ESLint finds bugs and unsafe patterns; Prettier formats code consistently. Run both in CI and pre-commit. → Part 6
- Q90 · A · Browser vs Node vs Deno/Bun vs edge runtimes?

  Same language, different APIs: DOM in browsers, fs/process in Node, built-in tooling in Deno/Bun, trimmed web-standard APIs at the edge. → Part 6

## Modern JavaScript (Q91–102)

- Q91 · B · Map vs plain object?

  Map takes any key type, keeps insertion order, has size and no prototype keys; objects suit JSON-shaped records. → Part 7
- Q92 · B · What is a Set good for?

  Unique values and O(1) membership; \[...new Set(arr)\] de-duplicates; ES2025 adds union, intersection, difference. → Part 7
- Q93 · I · WeakMap vs Map?

  WeakMap keys must be objects and don’t prevent garbage collection; it isn’t iterable. Use it to attach metadata to objects. → Part 7
- Q94 · I · What is the iteration protocol?

  An object with Symbol.iterator returning an iterator whose next() gives { value, done }; powers for...of, spread and destructuring. → Part 7
- Q95 · I · What is a generator and when would you use one?

  A function\* that pauses at yield; lazy or infinite sequences, custom iterators, step-by-step algorithms. → Part 7
- Q96 · I · What are iterator helpers?

  ES2025 methods on iterators (map, filter, take, drop, toArray) that work lazily without building intermediate arrays. → Part 7
- Q97 · B · What do template literals and tagged templates do?

  Backtick strings with ${} interpolation and multiple lines; a tag function receives the parts, used for safe SQL or styled components. → Part 7
- Q98 · I · Name three recent additions and what they replace.

  Object.groupBy (lodash groupBy), toSorted/with (copy-then-mutate), Map getOrInsert (has/get/set dance), Promise.try, RegExp.escape. → Part 7
- Q99 · I · What problem does Temporal solve?

  Date is mutable, local-time-centric and error-prone; Temporal gives immutable dates, times, zones and durations. Finished for ES2027; enabled in Node 26. → Part 7
- Q100 · A · What are using and await using?

  Explicit resource management (ES2027): a declaration whose resource’s Symbol.dispose runs automatically at scope exit, like Java’s try-with-resources. → Part 7
- Q101 · A · What is a Proxy used for?

  Intercepting operations on an object (get, set, has, apply): reactivity systems, validation, mocks. → Part 7
- Q102 · A · How does TC39 add a feature?

  Stages 0 to 4; stage 3 means implementations are expected; stage 4 features ship in the next yearly edition. → Part 7

## Errors, memory and performance (Q103–112)

- Q103 · B · How do you create a custom error type?

  Extend Error, call super(message, { cause }), set this.name; check with instanceof. → Part 8
- Q104 · I · What is error cause and why use it?

  new Error(msg, { cause: err }) wraps a lower-level error while preserving it for logs and debugging. → Part 8
- Q105 · I · Which errors does try/catch not catch?

  Errors in un-awaited promises and in callbacks that run later (setTimeout, event handlers); those need their own handling. → Part 8
- Q106 · B · How does garbage collection work in V8?

  Reachability: objects not reachable from roots are freed; a generational collector handles short-lived objects quickly. → Part 8
- Q107 · I · Name four common memory leaks.

  Listeners or intervals never removed, unbounded caches or arrays, closures holding large objects, detached DOM nodes. → Part 8
- Q108 · I · How do you find a memory leak?

  Take heap snapshots before and after a repeated action in DevTools (or node --inspect) and compare retained objects. → Part 8
- Q109 · I · How do you make an O(n²) lookup faster?

  Build a Map or Set index first for O(1) lookups, turning nested find/includes loops into O(n). → Part 8
- Q110 · I · How do you reduce JavaScript bundle size?

  Code-split with dynamic import, tree-shake, remove heavy libraries, analyse the bundle, ship modern syntax only. → Parts 6, 8
- Q111 · A · What is layout thrashing?

  Interleaving DOM reads and writes forces repeated synchronous layout. Batch reads then writes; animate transform/opacity. → Parts 8, 10
- Q112 · A · How do you measure performance correctly?

  performance.now() and marks for code; DevTools Performance for long tasks; Lighthouse and Core Web Vitals for pages; measure before optimising. → Parts 8, 10

## TypeScript (Q113–122)

- Q113 · B · What does TypeScript add, and what does it not do at runtime?

  Static type checking and editor tooling; types are erased, so there is no runtime checking of external data. → Part 9
- Q114 · B · interface vs type?

  Both describe object shapes; interfaces can be extended and merged; type aliases also express unions, intersections and mapped types. → Part 9
- Q115 · B · any vs unknown vs never?

  any turns checking off; unknown accepts anything but must be narrowed before use; never is the type with no values (exhaustive checks, functions that throw). → Part 9
- Q116 · I · What is structural typing?

  Compatibility by shape, not by declared name, unlike Java’s nominal typing. → Part 9
- Q117 · I · What is narrowing? Name four ways.

  Refining a union: typeof, instanceof, in, discriminant property checks, user-defined type guards (x is T). → Part 9
- Q118 · I · What is a discriminated union and why use one?

  A union whose members share a literal tag (status); switching on it narrows safely and makes impossible states unrepresentable. → Part 9
- Q119 · I · Explain generics with an example.

  Type parameters that preserve type information: function first\<T>(xs: T\[\]): T | undefined. Constrain with extends. → Part 9
- Q120 · I · What do Partial, Pick, Omit and Record do?

  All properties optional; select keys; remove keys; a map type from keys to values. → Part 9
- Q121 · I · What does strict mode in tsconfig enable?

  strictNullChecks, noImplicitAny, strictFunctionTypes and more; it catches most real bugs. → Part 9
- Q122 · A · How do you validate API data in a TypeScript app?

  Parse at the boundary with a schema library (Zod, Valibot) and infer the TypeScript type from the schema. → Part 9

## The browser: DOM, events, storage and security (Q123–138)

- Q123 · B · What is the DOM?

  The browser’s tree of objects representing the page, which JavaScript reads and changes. → Part 10
- Q124 · B · Event bubbling vs capturing?

  Events travel down from window (capture), reach the target, then bubble up; listeners run in bubble phase unless { capture: true }. → Part 10
- Q125 · I · What is event delegation?

  One listener on a parent handles events from many children via event.target.closest(...); fewer listeners, works for added elements. → Part 10
- Q126 · B · preventDefault vs stopPropagation?

  preventDefault cancels the browser’s default action (form submit, link navigation); stopPropagation stops the event moving to other elements. → Part 10
- Q127 · B · localStorage vs sessionStorage vs cookies vs IndexedDB?

  localStorage persists per origin; sessionStorage per tab; cookies go to the server with requests; IndexedDB stores large structured data asynchronously. → Part 10
- Q128 · I · Where should an auth token live in a browser app?

  Prefer an httpOnly, Secure, SameSite cookie (not readable by JS); localStorage is exposed to any XSS. → Part 10
- Q129 · I · What is CORS?

  A browser rule that blocks cross-origin responses unless the server allows the origin with Access-Control-Allow-\* headers; preflight OPTIONS for non-simple requests. → Part 10
- Q130 · I · What is XSS and how do you prevent it?

  Injected script running in your page. Escape output (frameworks do by default), avoid innerHTML with user data, use a Content Security Policy. → Part 10
- Q131 · I · What is CSRF and how do you prevent it?

  A site tricks the browser into sending authenticated requests. SameSite cookies, CSRF tokens, checking Origin. → Part 10
- Q132 · I · What happens when you type a URL and press Enter?

  DNS lookup, TCP/TLS (or QUIC), HTTP request, response, HTML parse, CSS/JS fetch, render tree, layout, paint, JS execution. → Part 10
- Q133 · I · async vs defer on script tags?

  Both download in parallel; async runs as soon as loaded (any order); defer runs after parsing, in order. Modules defer by default. → Part 10
- Q134 · I · What are the Core Web Vitals?

  LCP (loading), INP (responsiveness), CLS (visual stability). → Part 10
- Q135 · I · What is IntersectionObserver used for?

  Detecting when elements enter the viewport without scroll listeners: lazy loading, infinite scroll, analytics. → Part 10
- Q136 · A · Web Workers vs Service Workers?

  Web Workers run CPU work off the main thread; Service Workers sit between page and network for caching, offline and push. → Part 10
- Q137 · A · WebSockets vs Server-Sent Events vs polling?

  WebSockets: two-way; SSE: server-to-client over HTTP with auto-reconnect; polling: simplest, wasteful. → Part 10
- Q138 · A · How does the browser cache work with HTTP headers?

  Cache-Control max-age/no-cache/immutable, ETag and If-None-Match for 304 revalidation; hash filenames for long caching. → Part 10

## Coding challenges (Q139–150)

Write these without looking, then compare with Part 11 of the masterclass.

- Q139 · I · Implement debounce(fn, ms) that preserves this and arguments.

  Close over a timer; on each call clearTimeout and setTimeout(() => fn.apply(this, args), ms) using a regular function wrapper. → Part 11
- Q140 · I · Implement throttle(fn, ms).

  Track the last run time; run immediately if ms has passed, otherwise schedule (or drop) the call. → Part 11
- Q141 · I · Implement deepClone without structuredClone.

  Recurse through arrays and plain objects, copy primitives, use a WeakMap of seen objects to handle cycles. → Part 11
- Q142 · I · Flatten a nested array to any depth.

  Recursive reduce concatenating flattened children, or iterative with a stack; arr.flat(Infinity) is the built-in. → Part 11
- Q143 · I · Implement an EventEmitter with on, off, once and emit.

  A Map from event to a Set of listeners; once wraps the listener to remove itself; emit copies the set before calling. → Part 11
- Q144 · A · Implement Promise.all and Promise.allSettled.

  Indexed results and a counter; all rejects on first failure; allSettled stores {status, value|reason} and never rejects. → Part 11
- Q145 · A · Implement a promise pool with limited concurrency.

  Start N workers that each loop taking the next index until none remain; await Promise.all of the workers; keep results by index. → Part 11
- Q146 · I · Implement memoize for functions with several arguments.

  Key the cache with a stable key (JSON.stringify for primitives) or nested Maps; consider a size limit. → Part 11
- Q147 · A · Implement an LRU cache with O(1) get and put.

  Use a Map: on get, delete and re-set to mark recent; on put over capacity, delete map.keys().next().value. → Part 11
- Q148 · I · Implement curry(fn).

  Return curried(...args): if args.length >= fn.length call fn, else return (...more) => curried(...args, ...more). → Part 11
- Q149 · A · Implement sleep and retry(fn, attempts, baseMs) with backoff.

  sleep = ms => new Promise(r => setTimeout(r, ms)); loop attempts, await sleep(baseMs \* 2 \*\* i + jitter) between failures, rethrow the last error. → Part 11
- Q150 · A · Implement a get(obj, 'a.b\[0\].c', default) path accessor.

  Split the path into keys (handle \[n\]), walk with optional checks, return default when a step is null or undefined. → Part 11
