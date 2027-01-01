import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 7, with Questions from its interview bank, Q91–102 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  collections: {
    title: 'Which collection?',
    items: [
      { id: 'map', name: 'Map', detail: 'Any key type, .size, ordered, no prototype keys', holds: 'M', tone: 'blue' },
      { id: 'set', name: 'Set', detail: 'Unique values, O(1) has, union and intersection', holds: 'S', tone: 'green' },
      { id: 'weak', name: 'WeakMap / WeakSet', detail: 'Entries vanish when the key object is collected', holds: 'W', tone: 'violet' },
      { id: 'object', name: 'Plain object', detail: 'JSON-shaped records: JSON.stringify works', holds: '{}', tone: 'paper' },
    ],
    caption: 'Reach for Map when keys aren’t strings or change often; WeakMap to attach data without keeping it alive.',
  },
})

const timeline = timelineVisual({
  editions: {
    title: 'A batch every June',
    ends: ['ES2022', 'ES2027'],
    events: [
      { id: 'es22', at: 0.04, label: 'ES2022', detail: '#private, .at(-1)', tone: 'blue' },
      { id: 'es23', at: 0.24, label: 'ES2023', detail: 'toSorted, with', tone: 'blue' },
      { id: 'es24', at: 0.44, label: 'ES2024', detail: 'Object.groupBy', tone: 'green' },
      { id: 'es25', at: 0.64, label: 'ES2025', detail: 'iterator helpers', tone: 'green' },
      { id: 'es26', at: 0.82, label: 'ES2026', detail: 'getOrInsert', tone: 'violet' },
      { id: 'es27', at: 0.98, label: 'ES2027', detail: 'Temporal, using', tone: 'orange' },
    ],
    caption: 'Stage 3 means engines are implementing a feature; stage 4 means it ships in the next June edition. ES2027 is finished but not yet published.',
  },
})

export const jsModernJavascript: TechnicalTopic = {
  kind: 'technical',
  id: 'js-modern-javascript',
  title: 'Modern JavaScript',
  summary: 'Map, Set and weak collections, iterators and generators, and the features of recent editions.',
  steps: [
    {
      id: 'collections',
      heading: 'Map, Set and their weak versions',
      explanation:
        'A `Map` takes **any key type**, has `.size`, iterates in insertion order and has no prototype keys to collide with. A `Set` holds **unique values** with O(1) `has`, and since ES2025 it has `union`, `intersection` and `difference` built in.\n\n`WeakMap` and `WeakSet` let you attach data to an object **without keeping it alive**: entries vanish when the key object is garbage-collected.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'counting',
      heading: 'Collections in code',
      explanation:
        'A `Set` removes duplicates on the way in. Counting words is the classic `Map` job, and ES2026’s `getOrInsert` removes the has/get/set dance for grouping.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const seen = new Set([1, 2, 2, 3]);   // {1, 2, 3}

const counts = new Map();
for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);

const byCity = new Map();
byCity.getOrInsert('Melbourne', []).push(user);   // ES2026`,
      },
    },
    {
      id: 'generators',
      heading: 'Iterators and generators',
      explanation:
        'Anything with a `[Symbol.iterator]()` method works with `for...of`, spread and destructuring. A **generator** (`function*`) is the easy way to write one: it pauses at each `yield` and resumes when asked for the next value, so it can describe **infinite or lazy** sequences.\n\nES2025’s **iterator helpers** add lazy `map`, `filter` and `take` to any iterator, and `for await` reads async sources such as a paginated API.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function* ids() { let n = 1; while (true) yield n++; }
const gen = ids();
gen.next().value; // 1

// Iterator helpers (ES2025): lazy, no intermediate arrays
ids().filter(n => n % 2 === 0).take(3).toArray(); // [2, 4, 6]

// Async iteration
for await (const page of fetchPages('/api/orders')) render(page);`,
      },
    },
    {
      id: 'editions',
      heading: 'What arrived recently',
      explanation:
        'The language gains a small batch of features **every June**, and the recent ones mostly replace utility-library code. Know the collections and iteration well; know the newest additions by name.\n\nCheck runtime support (MDN’s compatibility tables, or the Node release notes) before using a feature from the last two editions.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'precise',
      heading: 'sumPrecise and Temporal',
      explanation:
        'Adding floats one by one loses small values next to huge ones. ES2026’s `Math.sumPrecise` adds them exactly.\n\n`Temporal` fixes the old `Date` object’s mutability and time-zone pain. Node 26 enables it by default; for browsers, check support and use the polyfill or a library such as date-fns until your targets have it.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `[1e20, 0.1, -1e20].reduce((a, b) => a + b);   // 0: the 0.1 is lost
Math.sumPrecise([1e20, 0.1, -1e20]);          // 0.1`,
      },
    },
    {
      id: 'templates',
      heading: 'Template literals and Proxy',
      explanation:
        'Template literals interpolate values and allow multiple lines. A **tagged** template passes the strings and the values to a function **separately**, so a library can escape values safely (SQL, HTML) or build styles.\n\nA `Proxy` wraps an object and intercepts reads, writes and calls. It is the mechanism behind Vue’s reactivity and many mocking libraries.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const msg = \`Order \${id} total \${total.toFixed(2)}\`;

// Tagged: sql() receives strings and values separately
const q = sql\`SELECT * FROM orders WHERE id = \${id}\`;`,
      },
    },
  ],
  questions: [
    {
      id: 'js-modern-map',
      prompt: 'When should you use a Map instead of a plain object?',
      options: ['When keys aren’t strings or entries are added and removed often', 'Always: objects are deprecated', 'When you need JSON.stringify to work', 'When the data is a fixed record'],
      answer: 'When keys aren’t strings or entries are added and removed often',
      explanation: 'Map takes any key type, has .size and no prototype keys. Plain objects suit JSON-shaped records.',
      stepId: 'collections',
    },
    {
      id: 'js-modern-weakmap',
      prompt: 'What makes a WeakMap different from a Map?',
      options: ['It is faster for string keys', 'Its entries vanish when the key object is garbage-collected', 'Its values are weakly typed', 'It can’t be iterated by mistake'],
      answer: 'Its entries vanish when the key object is garbage-collected',
      explanation: 'That lets you attach data to an object without keeping it alive.',
      stepId: 'collections',
    },
    {
      id: 'js-modern-set',
      prompt: 'How do you remove duplicates from an array of primitives?',
      options: ['arr.filter(Boolean)', 'Object.groupBy(arr)', '[...new Set(arr)]', 'arr.unique()'],
      answer: '[...new Set(arr)]',
      explanation: 'A Set keeps only unique values, and spread turns it back into an array.',
      stepId: 'counting',
    },
    {
      id: 'js-modern-generator',
      prompt: 'What does a generator do at each yield?',
      options: ['Starts a new thread', 'Pauses, and resumes when the next value is asked for', 'Throws if no one is listening', 'Returns and ends the function'],
      answer: 'Pauses, and resumes when the next value is asked for',
      explanation: 'That’s why generators can describe infinite or lazy sequences.',
      stepId: 'generators',
    },
    {
      id: 'js-modern-iterator-helpers',
      prompt: 'Why can ids().filter(...).take(3) work on an infinite generator?',
      options: ['take(3) stops the generator from starting', 'Iterator helpers are lazy: they pull values only as needed', 'It doesn’t: it runs forever', 'filter builds an array first'],
      answer: 'Iterator helpers are lazy: they pull values only as needed',
      explanation: 'ES2025 iterator helpers don’t build intermediate arrays.',
      stepId: 'generators',
    },
    {
      id: 'js-modern-stage4',
      prompt: 'What does stage 4 mean for a TC39 proposal?',
      options: ['It ships in the next June edition', 'It has been withdrawn', 'Engines are starting to implement it', 'It has just been proposed'],
      answer: 'It ships in the next June edition',
      explanation: 'Stage 3 means engines are implementing it.',
      stepId: 'editions',
    },
    {
      id: 'js-modern-temporal',
      prompt: 'What does Temporal fix?',
      options: ['Date’s mutability and time-zone pain', 'Missing Map methods', 'Floating-point rounding', 'Slow timers'],
      answer: 'Date’s mutability and time-zone pain',
      explanation: 'Node 26 enables it by default; browsers may still need the polyfill.',
      stepId: 'precise',
    },
    {
      id: 'js-modern-tagged',
      prompt: 'Why can a tagged template like sql`...${id}` be safer than string concatenation?',
      options: ['Tagged templates are compiled to SQL', 'They reject any value', 'They run on the server only', 'The tag function receives the strings and values separately, so it can escape the values'],
      answer: 'The tag function receives the strings and values separately, so it can escape the values',
      explanation: 'Libraries use that to build safe SQL, HTML and styles.',
      stepId: 'templates',
    },
  ],
}
