import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 1, with Questions from its interview bank, Q1–15 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  types: {
    title: 'Seven primitives',
    items: [
      { id: 'text', name: 'string, symbol', detail: 'typeof gives "string" and "symbol"', holds: 'ab', tone: 'blue' },
      { id: 'num', name: 'number, bigint', detail: 'One 64-bit float, plus bigint for big integers', holds: '42', tone: 'green' },
      { id: 'bool', name: 'boolean', detail: 'true or false', holds: 'T', tone: 'violet' },
      { id: 'empty', name: 'undefined, null', detail: 'typeof null is "object": a historic bug', mark: 'TRAP', markTone: 'rose', holds: '∅', tone: 'orange' },
      { id: 'obj', name: 'object', detail: 'Arrays, dates and functions too; passed by reference', holds: '{}', tone: 'paper' },
    ],
    caption: 'Primitives are immutable and copied by value. Everything else is an object, shared by reference.',
  },
  falsy: {
    title: 'The eight falsy values',
    items: [
      { id: 'false', name: 'false', mark: 'FALSY', markTone: 'rose', tone: 'rose' },
      { id: 'zeros', name: '0, -0, 0n', mark: 'FALSY', markTone: 'rose', tone: 'rose' },
      { id: 'blank', name: "'' (empty string)", mark: 'FALSY', markTone: 'rose', tone: 'rose' },
      { id: 'nothing', name: 'null, undefined, NaN', mark: 'FALSY', markTone: 'rose', tone: 'rose' },
      { id: 'truthy', name: "'0', 'false', [], {}", detail: 'Everything else is truthy', mark: 'TRUTHY', markTone: 'green', tone: 'green' },
    ],
    caption: 'Exactly eight values are falsy. An empty array and an empty object are both truthy.',
  },
})

const compare = compareVisual({
  equality: {
    title: '=== against ==',
    sides: [{ name: 'Strict ===', holds: '===', tone: 'green' }, { name: 'Loose ==', holds: '==', tone: 'orange' }],
    rows: [
      { id: 'convert', label: 'Converts types?', values: ['Never', 'First, then compares'], win: 0 },
      { id: 'one', label: "'1' vs 1", values: ['false', 'true'] },
      { id: 'zero', label: "0 vs ''", values: ['false', 'true'] },
      { id: 'null', label: 'null vs undefined', values: ['false', 'true'] },
      { id: 'use', label: 'Use it', values: ['By default', 'Only for x == null'], win: 0 },
    ],
    caption: 'Objects compare by reference either way: {} === {} is false, like Java’s == on objects.',
  },
  defaults: {
    title: '|| against ??',
    sides: [{ name: 'OR ||', holds: '||', tone: 'orange' }, { name: 'Nullish ??', holds: '??', tone: 'green' }],
    rows: [
      { id: 'when', label: 'Falls back on', values: ['Any falsy value', 'null or undefined'] },
      { id: 'zero', label: 'count = 0', values: ['10 (0 lost)', '0 (kept)'], win: 1 },
      { id: 'empty', label: "name = ''", values: ['Fallback', "'' (kept)"], win: 1 },
      { id: 'use', label: 'Use for', values: ['Boolean logic', 'Defaults'], win: 1 },
    ],
    caption: 'Use ?? for defaults where 0 or an empty string is a valid value. ?. stops a TypeError on a missing link.',
  },
})

export const jsValuesAndTypes: TechnicalTopic = {
  kind: 'technical',
  id: 'js-values-and-types',
  title: 'Values, Types and Coercion',
  summary: 'The seven primitives, equality, truthiness, floating-point numbers and type coercion.',
  steps: [
    {
      id: 'types',
      heading: 'Seven primitives and objects',
      explanation:
        'JavaScript has **seven primitive types**: string, number, bigint, boolean, undefined, null and symbol. Everything else, including arrays and functions, is an **object**.\n\nPrimitives are immutable and copied by value. Objects are passed as a **reference**, so a function that mutates one changes the caller’s object too.\n\nTypes live on **values**, not on variables, which is the first big difference from Java.',
      callout: { kind: 'watch-out', text: '`typeof null` is `\'object\'`: a bug from the first implementation, kept so the web doesn’t break. Check with `x === null`.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'null-undefined',
      heading: 'Two kinds of nothing',
      explanation:
        '`undefined` means **never set**: a declared variable with no value, a missing property, a missing argument. `null` means **deliberately set to nothing**.\n\nJava has only `null`. In JavaScript you meet both, and `x == null` is the one idiomatic use of `==`, because it matches either.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `let x;
x;                 // undefined: never set
const user = { name: null };
user.name;         // null: set to nothing
user.age;          // undefined: no such property

typeof undefined;  // 'undefined'
typeof null;       // 'object' (the historic bug)
x == null;         // true for both`,
      },
    },
    {
      id: 'equality',
      heading: 'Strict and loose equality',
      explanation:
        '`===` compares type and value with **no conversion**. Use it by default.\n\n`==` converts types first, which gives surprises such as `\'1\' == 1` and `0 == \'\'` both being `true`.\n\n`Object.is(a, b)` is `===` with two fixes: `NaN` equals `NaN`, and `0` differs from `-0`.',
      callout: { kind: 'key-idea', text: 'The one place `==` is idiomatic: `x == null`, which checks for both null and undefined.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'falsy',
      heading: 'Truthy and falsy',
      explanation:
        'In a condition, every value is either truthy or falsy. Exactly **eight values are falsy**: `false`, `0`, `-0`, `0n`, `\'\'`, `null`, `undefined` and `NaN`.\n\nEverything else is truthy, including `\'0\'`, `\'false\'`, `[]` and `{}`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'defaults',
      heading: '|| , ?? and ?.',
      explanation:
        '`a || b` falls back on **any falsy value**, so a real `0` or empty string is lost. `a ?? b` falls back only on `null` or `undefined`.\n\nOptional chaining, `user?.address?.city`, returns `undefined` instead of throwing a TypeError when a link in the chain is missing.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'numbers',
      heading: 'One number type',
      explanation:
        'Every `number` is an IEEE 754 **double**, like Java’s `double`. So `0.1 + 0.2` is `0.30000000000000004`, and integers are exact only up to `Number.MAX_SAFE_INTEGER` (2^53 − 1).\n\nUse `bigint` for larger integers, and integer cents or a decimal library for money.\n\n`NaN` is the only value not equal to itself: test it with `Number.isNaN(x)`.',
      callout: { kind: 'watch-out', text: 'Never store money as a floating-point number. Store integer cents.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `0.1 + 0.2;                   // 0.30000000000000004
0.1 + 0.2 === 0.3;           // false
Number.MAX_SAFE_INTEGER;     // 9007199254740991 (2^53 − 1)
9007199254740993n;           // a bigint: exact
NaN === NaN;                 // false
Number.isNaN(NaN);           // true

const priceCents = 1999;     // money as integer cents`,
      },
    },
    {
      id: 'coercion',
      heading: 'Coercion in practice',
      explanation:
        '`+` with a string **concatenates**, while the other maths operators convert to a **number**. Unary `+` converts to a number too.\n\nThat is why `\'5\' + 1` is `\'51\'` but `\'5\' - 1` is `4`.',
      callout: { kind: 'key-idea', text: 'Say which rule applies before you trace an output question: here, “+ with a string concatenates”.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `'5' + 1     // '51'  + with a string concatenates
'5' - 1     // 4     other maths operators convert to number
[] + {}     // '[object Object]'
+'42'       // 42    unary + converts to number
Number('')  // 0
Number('abc') // NaN`,
      },
    },
  ],
  questions: [
    {
      id: 'js-types-typeof-null',
      prompt: 'What does typeof null return?',
      options: ["'object'", "'null'", "'undefined'", 'It throws a TypeError'],
      answer: "'object'",
      explanation: 'It’s a bug from the first implementation that can’t be fixed without breaking the web. Check for null with x === null.',
      stepId: 'types',
    },
    {
      id: 'js-types-pass',
      prompt: 'A function receives an object and changes one of its properties. What does the caller see?',
      options: ['The change: objects are passed as a reference to the same object', 'Nothing: arguments are always copied', 'Nothing, unless the parameter is declared with let', 'A TypeError'],
      answer: 'The change: objects are passed as a reference to the same object',
      explanation: 'Primitives are copied by value; objects are shared, so mutations are visible to the caller.',
      stepId: 'types',
    },
    {
      id: 'js-types-null-check',
      prompt: 'Which check is true for both null and undefined, and nothing else?',
      options: ['x == null', 'x === null', '!x', "typeof x === 'undefined'"],
      answer: 'x == null',
      explanation: '== treats null and undefined as equal to each other only. !x is also true for 0, empty string and NaN.',
      stepId: 'equality',
    },
    {
      id: 'js-types-object-is',
      prompt: 'How does Object.is(a, b) differ from a === b?',
      options: ['NaN equals NaN, and 0 differs from -0', 'It converts types first', 'It compares objects by their contents', 'There is no difference'],
      answer: 'NaN equals NaN, and 0 differs from -0',
      explanation: 'Object.is is === with those two fixes. Objects still compare by reference.',
      stepId: 'equality',
    },
    {
      id: 'js-types-truthy-array',
      prompt: 'Which of these values is truthy?',
      options: ['[]', "''", '0n', 'NaN'],
      answer: '[]',
      explanation: 'Only eight values are falsy. An empty array, an empty object and the string \'0\' are all truthy.',
      stepId: 'falsy',
    },
    {
      id: 'js-types-nullish',
      prompt: 'const count = 0. What is count ?? 10?',
      options: ['0', '10', 'undefined', 'null'],
      answer: '0',
      explanation: '?? only replaces null or undefined. count || 10 would give 10, because || treats 0 as missing.',
      stepId: 'defaults',
    },
    {
      id: 'js-types-float',
      prompt: 'Why is 0.1 + 0.2 === 0.3 false?',
      options: ['Numbers are 64-bit binary floats, which can’t represent 0.1 exactly', '=== compares types, not values', 'Decimals are stored as strings', 'JavaScript rounds to integers'],
      answer: 'Numbers are 64-bit binary floats, which can’t represent 0.1 exactly',
      explanation: 'The sum is 0.30000000000000004. Store money as integer cents or use a decimal library.',
      stepId: 'numbers',
    },
    {
      id: 'js-types-coerce',
      prompt: "What are '5' + 1 and '5' - 1?",
      options: ["'51' and 4", "6 and 4", "'51' and '4'", "6 and NaN"],
      answer: "'51' and 4",
      explanation: '+ with a string concatenates; the other maths operators convert to a number.',
      stepId: 'coercion',
    },
  ],
}
