import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 9, with Questions from its interview bank, Q113–122 (ADR-0001).
 * Nothing here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  structural: {
    title: 'Typing: Java and TS',
    sides: [{ name: 'Java', holds: 'J', tone: 'orange' }, { name: 'TypeScript', holds: 'TS', tone: 'blue' }],
    rows: [
      { id: 'compat', label: 'Compatible when', values: ['Names match', 'Shapes match'] },
      { id: 'kind', label: 'Called', values: ['Nominal', 'Structural'] },
      { id: 'annotate', label: 'Annotate', values: ['Every declaration', 'Function boundaries'] },
      { id: 'checked', label: 'Checked by', values: ['javac', 'tsc, then erased'] },
    ],
    caption: 'TypeScript infers most types: const n = 5 is already number.',
  },
  unknown: {
    title: 'unknown against any',
    sides: [{ name: 'unknown', holds: '?', tone: 'green' }, { name: 'any', holds: '*', tone: 'rose' }],
    rows: [
      { id: 'check', label: 'Checking', values: ['Stays on', 'Switched off'], win: 0 },
      { id: 'use', label: 'Before use', values: ['Must narrow first', 'Use freely'], win: 0 },
      { id: 'for', label: 'Use for', values: ['Untrusted data', 'Avoid it'], win: 0 },
    ],
    caption: 'unknown forces a typeof, instanceof or schema check before you touch the value.',
  },
})

const timeline = timelineVisual({
  erasure: {
    title: 'Where types exist',
    ends: ['write', 'run'],
    events: [
      { id: 'write', at: 0.06, label: 'You write TS', detail: 'types everywhere', tone: 'blue' },
      { id: 'check', at: 0.36, label: 'tsc --noEmit', detail: 'CI checks types', tone: 'green' },
      { id: 'strip', at: 0.62, label: 'types stripped', detail: 'plain JavaScript', tone: 'orange' },
      { id: 'api', at: 0.9, label: 'API responds', detail: 'no types left', tone: 'rose' },
    ],
    ranges: [{ id: 'safe', from: 0.06, to: 0.62, label: 'compile time', tone: 'green' }],
    caption: 'Types are erased before the code runs. Bad data from an API sails straight past them, so validate it.',
  },
})

export const jsTypescriptBridge: TechnicalTopic = {
  kind: 'technical',
  id: 'js-typescript-bridge',
  title: 'The TypeScript Bridge',
  summary: 'Structural typing, unions and narrowing, generics and utility types, and erasure.',
  steps: [
    {
      id: 'structural',
      heading: 'Structural, not nominal',
      explanation:
        'TypeScript is JavaScript with a **compile-time** type checker, and it is the default for professional React and Node work.\n\nTwo types are compatible if their **shapes** match; names don’t matter. Java is nominal. TypeScript also **infers** most types, so annotate function boundaries, not every variable.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'unions',
      heading: 'Unions and narrowing',
      explanation:
        'A **union** says a value is one of several types: `string | null`, or `\'open\' | \'paid\'`. **Narrowing** refines it: `typeof`, `in`, `instanceof` and discriminant checks each tell the compiler which member you have.\n\nIn a **discriminated union**, a shared literal field such as `status` picks the member. The `never` check makes a missing case a compile error.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `type Order =
  | { status: 'open'; items: Item[] }
  | { status: 'paid'; items: Item[]; paidAt: Date }
  | { status: 'cancelled'; reason: string };

function describe(order: Order): string {
  switch (order.status) {          // status narrows the type
    case 'open': return \`\${order.items.length} items\`;
    case 'paid': return \`paid \${order.paidAt.toISOString()}\`;
    case 'cancelled': return order.reason;
    default: { const never: never = order; return never; }
  }
}`,
      },
    },
    {
      id: 'unknown',
      heading: 'unknown, not any',
      explanation:
        '`any` switches checking **off**. `unknown` keeps checking on: you must narrow before you use the value.\n\nUse `unknown` for anything untrusted, and avoid `any`.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'generics',
      heading: 'Generics and utility types',
      explanation:
        'Generics work as in Java: `first<T>` returns the element type it was given. **Utility types** derive new types from existing ones: `Pick`, `Omit`, `Partial` and `Record`.\n\n`interface` and `type` overlap heavily: use `interface` for object shapes that might be extended, `type` for unions and computed types.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `function first<T>(items: T[]): T | undefined { return items[0]; }

interface User { id: string; name: string; email: string; role: 'dev' | 'lead' }
type UserPreview = Pick<User, 'id' | 'name'>;
type UserPatch   = Partial<Omit<User, 'id'>>;
type ById        = Record<string, User>;`,
      },
    },
    {
      id: 'erasure',
      heading: 'Types are erased',
      explanation:
        'Types are **erased** before the code runs, so everything about JavaScript still applies at runtime. TypeScript cannot stop bad data arriving from an API.\n\nValidate external data at the boundary with a schema library such as **Zod**.',
      callout: { kind: 'watch-out', text: 'A response typed as User is only a promise you made to the compiler. Check it.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'settings',
      heading: 'Settings that matter',
      explanation:
        'Turn on `"strict": true` in `tsconfig.json` from day one. It enables `strictNullChecks`, which catches most real bugs.\n\nNode 24 and later can run `.ts` files directly by **stripping types**, but you still run `tsc --noEmit` in CI to actually check them.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{
  "compilerOptions": {
    "strict": true,
    "noEmit": true
  }
}`,
      },
    },
  ],
  questions: [
    {
      id: 'ts-structural',
      prompt: 'Two TypeScript interfaces have different names but identical fields. Are they compatible?',
      options: ['Yes: TypeScript is structural, so shapes matter, not names', 'No: names must match, as in Java', 'Only if one extends the other', 'Only at runtime'],
      answer: 'Yes: TypeScript is structural, so shapes matter, not names',
      explanation: 'Java is nominal; TypeScript compares shapes.',
      stepId: 'structural',
    },
    {
      id: 'ts-narrowing',
      prompt: 'What does if (typeof x === \'string\') do to a string | number value?',
      options: ['Narrows x to string inside the block', 'Converts x to a string', 'Throws if x is a number', 'Nothing at compile time'],
      answer: 'Narrows x to string inside the block',
      explanation: 'typeof, in, instanceof and discriminant checks all narrow a union.',
      stepId: 'unions',
    },
    {
      id: 'ts-never',
      prompt: 'Why assign the value to a never variable in a switch’s default case?',
      options: ['So adding a union member without a case becomes a compile error', 'To throw at runtime', 'To speed up the switch', 'To silence strict mode'],
      answer: 'So adding a union member without a case becomes a compile error',
      explanation: 'If every case is handled, the value is never there. A missed case leaves a type that can’t be assigned to never.',
      stepId: 'unions',
    },
    {
      id: 'ts-unknown',
      prompt: 'What is the difference between unknown and any?',
      options: ['unknown must be narrowed before use; any switches checking off', 'They are the same', 'any is safer', 'unknown is only for errors'],
      answer: 'unknown must be narrowed before use; any switches checking off',
      explanation: 'Use unknown for untrusted data and avoid any.',
      stepId: 'unknown',
    },
    {
      id: 'ts-partial',
      prompt: 'What does Partial<Omit<User, \'id\'>> describe?',
      options: ['Every User field except id, each optional', 'Only the id field', 'A User with id required', 'A read-only User'],
      answer: 'Every User field except id, each optional',
      explanation: 'Omit drops id; Partial makes the rest optional. That suits a PATCH body.',
      stepId: 'generics',
    },
    {
      id: 'ts-erasure',
      prompt: 'Why validate API responses even in a strict TypeScript codebase?',
      options: ['Types are erased at runtime, so nothing checks the real data', 'TypeScript validates JSON only in development', 'fetch returns any', 'Strict mode turns validation off'],
      answer: 'Types are erased at runtime, so nothing checks the real data',
      explanation: 'Validate at the boundary with a schema library such as Zod.',
      stepId: 'erasure',
    },
    {
      id: 'ts-strict',
      prompt: 'Which tsconfig setting catches the most real bugs, and what does it enable?',
      options: ['"strict": true, which enables strictNullChecks', '"noEmit": true, which skips output', '"target": "ES2022"', '"allowJs": true'],
      answer: '"strict": true, which enables strictNullChecks',
      explanation: 'Turn it on from day one.',
      stepId: 'settings',
    },
    {
      id: 'ts-node-strip',
      prompt: 'Node 24 runs .ts files directly. Do you still need tsc in CI?',
      options: ['Yes: Node only strips types; tsc --noEmit actually checks them', 'No: Node checks the types', 'No: types are checked by npm', 'Only for browser code'],
      answer: 'Yes: Node only strips types; tsc --noEmit actually checks them',
      explanation: 'Stripping removes types without checking them.',
      stepId: 'settings',
    },
  ],
}
