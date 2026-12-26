import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 11 and the interview playbook, with Questions from its interview bank,
 * Q139–150 (ADR-0001). Nothing here may contradict them; new facts go back
 * into them.
 */

const board = boardVisual({
  approach: {
    title: 'How live rounds are scored',
    items: [
      { id: 'rule', name: 'State the rule', detail: 'Which part applies: this, closures, the loop', holds: '1', tone: 'blue' },
      { id: 'happy', name: 'Write the happy path', holds: '2', tone: 'green' },
      { id: 'edges', name: 'Name the edge cases', detail: 'Errors, this, arguments, empty input', holds: '3', tone: 'orange' },
      { id: 'tradeoff', name: 'Name the trade-off', detail: 'Why this shape and not another', holds: '4', tone: 'violet' },
    ],
    caption: 'Say the edge cases out loud: interviewers score that as much as the code.',
  },
  lru: {
    title: 'LRU on a Map',
    items: [
      { id: 'a', name: "'a'", detail: 'Least recently used: evicted first', mark: 'OLDEST', markTone: 'rose', holds: '1', tone: 'rose' },
      { id: 'b', name: "'b'", holds: '2', tone: 'paper' },
      { id: 'c', name: "'c'", detail: 'Just read: deleted and re-inserted last', mark: 'NEWEST', markTone: 'green', holds: '3', tone: 'green' },
    ],
    caption: 'A Map remembers insertion order, so the first key is always the least recently used.',
  },
})

export const jsCodingChallenges: TechnicalTopic = {
  kind: 'technical',
  id: 'js-coding-challenges',
  title: 'JavaScript Coding Challenges',
  summary: 'The utilities live rounds ask for: debounce, deep clone, bind, an emitter, Promise.all, a pool and LRU.',
  steps: [
    {
      id: 'approach',
      heading: 'How to answer',
      explanation:
        'Live JavaScript rounds reuse a small set of utilities. Write each one yourself before comparing.\n\nState the rule, write the happy path, then name the edge cases (errors, `this`, arguments) and the trade-off.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'timing',
      heading: 'Debounce and throttle',
      explanation:
        'Use a **regular function** for the wrapper so it keeps the caller’s `this`, and pass it on with `fn.apply(this, args)`.\n\nDebounce restarts its timer on every call. Throttle remembers when it last ran and skips calls inside the interval.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function debounce(fn, ms) {
  let timer;
  return function (...args) {       // keeps the caller's this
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
}`,
      },
    },
    {
      id: 'deep-clone',
      heading: 'Deep clone and get-by-path',
      explanation:
        'Recurse into objects and arrays, and keep a `WeakMap` of what you’ve copied so **cycles** don’t recurse forever.\n\nA `get(obj, \'a.b[0].c\', fallback)` helper turns brackets into dots, walks the keys, and returns the fallback as soon as it meets `null` or `undefined`.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);          // cycles
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const [k, v] of Object.entries(value)) copy[k] = deepClone(v, seen);
  return copy;
}
function get(obj, path, fallback) {
  const keys = path.replace(/\\[(\\d+)\\]/g, '.$1').split('.');
  let cur = obj;
  for (const k of keys) { if (cur == null) return fallback; cur = cur[k]; }
  return cur ?? fallback;
}`,
      },
    },
    {
      id: 'memo-bind',
      heading: 'Memoize and bind',
      explanation:
        'Memoize keys its cache on `JSON.stringify(args)`, which is fine for primitive arguments.\n\nA hand-written `bind` returns a function that applies the original with the bound `this` and arguments first. If it is called with `new`, `new.target` is set, and `this` must be the new object instead.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function memoize(fn) {
  const cache = new Map();
  return (...args) => {
    const key = JSON.stringify(args);    // fine for primitives
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}
Function.prototype.myBind = function (thisArg, ...bound) {
  const fn = this;
  return function (...args) {
    return fn.apply(new.target ? this : thisArg, [...bound, ...args]);
  };
};`,
      },
    },
    {
      id: 'emitter',
      heading: 'A tiny EventEmitter',
      explanation:
        'Keep a `Map` from event name to a `Set` of listeners. `on` returns an unsubscribe function, and `once` unsubscribes itself before calling through.\n\n`emit` iterates over a **copy**, so a listener that removes itself doesn’t disturb the loop.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `class Emitter {
  #listeners = new Map();
  on(evt, fn) {
    if (!this.#listeners.has(evt)) this.#listeners.set(evt, new Set());
    this.#listeners.get(evt).add(fn);
    return () => this.off(evt, fn);
  }
  off(evt, fn) { this.#listeners.get(evt)?.delete(fn); }
  once(evt, fn) { const off = this.on(evt, (...a) => { off(); fn(...a); }); return off; }
  emit(evt, ...args) { for (const fn of [...(this.#listeners.get(evt) ?? [])]) fn(...args); }
}`,
      },
    },
    {
      id: 'promise-all',
      heading: 'Implement Promise.all',
      explanation:
        'Return a new promise. Store each result **by index**, count completions, and resolve when the count reaches the length. Reject on the first error, and resolve straight away for an empty array.\n\n`allSettled` is the same, but stores `{ status, value }` or `{ status, reason }` and never rejects.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = []; let done = 0;
    if (items.length === 0) return resolve(results);
    items.forEach((p, i) => Promise.resolve(p).then(v => {
      results[i] = v;
      if (++done === items.length) resolve(results);
    }, reject));
  });
}`,
      },
    },
    {
      id: 'pool-retry',
      heading: 'A pool and a retry',
      explanation:
        'A **pool** starts `limit` workers that each pull the next index until none are left, so at most `limit` calls are in flight.\n\n**Retry** waits longer each time, with exponential backoff plus random jitter, and rethrows after the last attempt.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `async function pool(items, limit, worker) {
  const results = []; let next = 0;
  const run = async () => {
    while (next < items.length) { const i = next++; results[i] = await worker(items[i]); }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function retry(fn, attempts = 3, baseMs = 200) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= attempts - 1) throw e;
      await sleep(baseMs * 2 ** i + Math.random() * baseMs);
    }
  }
}`,
      },
    },
    {
      id: 'lru',
      heading: 'An LRU cache in O(1)',
      explanation:
        'A `Map` remembers **insertion order**. On every read, delete the key and set it again, so the most recently used entry is always last.\n\nWhen the map grows past capacity, delete the **first** key: `map.keys().next().value`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lru-code',
      heading: 'LRU in code',
      explanation: 'Both `get` and `put` are O(1), because `Map` deletes, inserts and finds its first key in constant time.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `class LRU {
  #map = new Map();
  constructor(capacity) { this.capacity = capacity; }
  get(k) {
    if (!this.#map.has(k)) return undefined;
    const v = this.#map.get(k);
    this.#map.delete(k); this.#map.set(k, v);   // now newest
    return v;
  }
  put(k, v) {
    this.#map.delete(k); this.#map.set(k, v);
    if (this.#map.size > this.capacity) {
      this.#map.delete(this.#map.keys().next().value); // oldest
    }
  }
}`,
      },
    },
  ],
  questions: [
    {
      id: 'js-cc-edge',
      prompt: 'You’ve written the happy path of debounce. What should you do next in a live round?',
      options: ['Name the edge cases out loud: this, arguments, errors', 'Stop: the happy path is the answer', 'Rewrite it with classes', 'Add TypeScript types'],
      answer: 'Name the edge cases out loud: this, arguments, errors',
      explanation: 'Interviewers score the edge cases as much as the code.',
      stepId: 'approach',
    },
    {
      id: 'js-cc-debounce-this',
      prompt: 'Why does debounce return a regular function rather than an arrow?',
      options: ['Regular functions are faster', 'Arrows can’t take rest parameters', 'So it keeps the caller’s this and can pass it on with apply', 'Arrows can’t use setTimeout'],
      answer: 'So it keeps the caller’s this and can pass it on with apply',
      explanation: 'An arrow wrapper would take this from where debounce was defined.',
      stepId: 'timing',
    },
    {
      id: 'js-cc-clone-cycles',
      prompt: 'How does deepClone avoid infinite recursion on an object that refers to itself?',
      options: ['It records copied objects in a WeakMap and reuses them', 'It uses JSON.stringify', 'It stops at depth 10', 'It can’t: cycles always overflow'],
      answer: 'It records copied objects in a WeakMap and reuses them',
      explanation: 'When it meets an object it has already copied, it returns that copy.',
      stepId: 'deep-clone',
    },
    {
      id: 'js-cc-bind-new',
      prompt: 'In a hand-written bind, why check new.target?',
      options: ['To stop it being called twice', 'To make it asynchronous', 'When called with new, this must be the new object, not the bound one', 'To support arrow functions'],
      answer: 'When called with new, this must be the new object, not the bound one',
      explanation: 'new takes priority over explicit binding.',
      stepId: 'memo-bind',
    },
    {
      id: 'js-cc-emit-copy',
      prompt: 'Why does emit loop over a copy of the listener set?',
      options: ['So a once listener removing itself doesn’t disturb the loop', 'Sets can’t be iterated', 'To run listeners in parallel', 'To sort them by priority'],
      answer: 'So a once listener removing itself doesn’t disturb the loop',
      explanation: 'Changing a collection while iterating over it is fragile.',
      stepId: 'emitter',
    },
    {
      id: 'js-cc-promise-all-order',
      prompt: 'How does a hand-written Promise.all keep results in input order?',
      options: ['It awaits each promise in turn', 'It stores each result at its input index', 'It sorts the results at the end', 'Promises always settle in order'],
      answer: 'It stores each result at its input index',
      explanation: 'A separate counter decides when every promise has fulfilled.',
      stepId: 'promise-all',
    },
    {
      id: 'js-cc-pool',
      prompt: 'pool(items, 3, worker). At most how many worker calls are in flight at once?',
      options: ['1', '3', 'items.length', 'Unlimited'],
      answer: '3',
      explanation: 'It starts min(limit, items.length) runners, each pulling the next index.',
      stepId: 'pool-retry',
    },
    {
      id: 'js-cc-lru',
      prompt: 'In a Map-based LRU, which key is evicted when the cache is full?',
      options: ['The last key in the Map', 'The key with the largest value', 'A random key', 'The first key in the Map'],
      answer: 'The first key in the Map',
      explanation: 'Every read re-inserts its key at the end, so the first key is the least recently used.',
      stepId: 'lru',
    },
  ],
}
