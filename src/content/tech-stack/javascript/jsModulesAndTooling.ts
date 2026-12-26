import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 6, with Questions from its interview bank, Q81–90 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'esm-cjs': {
    title: 'ESM against CommonJS',
    sides: [{ name: 'ES modules', holds: 'ESM', tone: 'green' }, { name: 'CommonJS', holds: 'CJS', tone: 'orange' }],
    rows: [
      { id: 'syntax', label: 'Syntax', values: ['import / export', 'require / exports'] },
      { id: 'loading', label: 'Loading', values: ['Static, before run', 'When the line runs'] },
      { id: 'shake', label: 'Tree-shaking', values: ['Yes', 'Hard'], win: 0 },
      { id: 'tla', label: 'Top-level await', values: ['Yes', 'No'], win: 0 },
      { id: 'strict', label: 'Strict mode', values: ['Always', 'Opt-in'], win: 0 },
    ],
    caption: 'In Node: .mjs or "type": "module" for ESM; .cjs or no type for CommonJS. New projects should be ESM.',
  },
})

const board = boardVisual({
  toolchain: {
    title: 'The toolchain, by job',
    items: [
      { id: 'pm', name: 'npm, pnpm, Yarn', detail: 'Install dependencies and run scripts', mark: 'PACKAGES', markTone: 'blue', tone: 'blue' },
      { id: 'vite', name: 'Vite', detail: 'Instant dev server; bundles and minifies', mark: 'BUNDLE', markTone: 'violet', tone: 'violet' },
      { id: 'tsc', name: 'TypeScript (tsc)', detail: 'Catches type errors', mark: 'TYPES', markTone: 'green', tone: 'green' },
      { id: 'lint', name: 'ESLint, Prettier', detail: 'Find bugs; end formatting debates', mark: 'LINT', markTone: 'orange', tone: 'orange' },
      { id: 'test', name: 'Vitest, Jest, Playwright', detail: 'Unit, integration and end-to-end tests', mark: 'TEST', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'package.json is your pom.xml: dependencies, scripts and metadata.',
  },
  runtimes: {
    title: 'Where JavaScript runs',
    items: [
      { id: 'browser', name: 'Browsers', detail: 'DOM, fetch, Workers; V8, SpiderMonkey, JSC', holds: 'WB', tone: 'blue' },
      { id: 'node', name: 'Node.js', detail: 'V8 plus files, networking and processes', holds: 'ND', tone: 'green' },
      { id: 'deno', name: 'Deno and Bun', detail: 'Built-in TypeScript, tests and bundling', holds: 'DB', tone: 'violet' },
      { id: 'edge', name: 'Edge runtimes', detail: 'Cloudflare Workers, Vercel Edge', holds: 'EG', tone: 'orange' },
    ],
    caption: 'Node 26 is the current LTS line. From Node 27, one major a year, and every release becomes LTS.',
  },
  deps: {
    title: 'Dependency kinds',
    items: [
      { id: 'deps', name: 'dependencies', detail: 'Needed at runtime: express, react', tone: 'blue' },
      { id: 'dev', name: 'devDependencies', detail: 'Build and test only: vite, vitest', tone: 'green' },
      { id: 'peer', name: 'peerDependencies', detail: 'The host project supplies it', tone: 'violet' },
      { id: 'exports', name: '"exports" field', detail: 'The package’s public entry points', tone: 'orange' },
    ],
    caption: 'A React component library peers on react, so the app and the library share one copy.',
  },
})

export const jsModulesAndTooling: TechnicalTopic = {
  kind: 'technical',
  id: 'js-modules-and-tooling',
  title: 'Modules, Tooling and Runtimes',
  summary: 'ES modules against CommonJS, the toolchain, lockfiles and semver, and where JavaScript runs.',
  steps: [
    {
      id: 'esm-cjs',
      heading: 'ES modules and CommonJS',
      explanation:
        'Modern JavaScript uses **ES modules** (`import`/`export`) everywhere. **CommonJS** (`require`) survives in older Node code.\n\nESM imports are **static**: resolved before the code runs. `require` is **dynamic**: it runs when its line runs.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'exports',
      heading: 'Named, default and dynamic imports',
      explanation:
        'Prefer **named exports**: they autocomplete, rename safely and tree-shake well. A **dynamic** `import()` loads a module on demand, which is how code splitting works.\n\nCurrent Node versions can `require()` most ES modules, which has eased the migration, but a new project should simply be ESM.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// math.js
export const add = (a, b) => a + b;                  // named
export default function mul(a, b) { return a * b; }  // default

// app.js
import mul, { add } from './math.js';
const { heavy } = await import('./heavy.js');       // loads on demand`,
      },
    },
    {
      id: 'tree-shaking',
      heading: 'Why ESM tree-shakes',
      explanation:
        'A bundler can drop unused exports from ESM because imports and exports are **known before the code runs**.\n\n`require` can be called conditionally with a computed path, so the bundler can’t prove code is unused.',
      callout: { kind: 'key-idea', text: 'Static structure is what lets tools reason about ESM.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// ESM: the bundler sees exactly what is used
import { add } from './math.js';   // mul can be dropped

// CJS: which module? Only known at runtime
const lib = require(\`./locales/\${lang}.js\`);
if (debug) require('./devtools');`,
      },
    },
    {
      id: 'toolchain',
      heading: 'The toolchain, by job',
      explanation:
        'A package manager installs dependencies and runs scripts. **Vite** gives an instant dev server and bundles for production. `tsc` checks types, **ESLint** finds bugs, **Prettier** or Biome formats, and **Vitest** or Jest test, with Playwright for browsers.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lockfile',
      heading: 'Semver and the lockfile',
      explanation:
        'A range like `^1.4.2` allows **minor and patch** upgrades. The lockfile, `package-lock.json`, records what was **actually installed**.\n\nCommit it, and use `npm ci` in CI: it installs exactly those versions and fails if `package.json` disagrees.',
      callout: { kind: 'watch-out', text: '`npm install` in CI can pull newer versions than you tested. `npm ci` can’t.' },
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{
  "type": "module",
  "scripts": { "build": "vite build", "test": "vitest run" },
  "dependencies": { "react": "^19.3.1" },
  "devDependencies": { "vite": "^8.4.3" }
}`,
      },
    },
    {
      id: 'deps',
      heading: 'Dependency kinds',
      explanation:
        '`dependencies` are needed at **runtime**. `devDependencies` are for **build and test** only. A `peerDependency` must be **supplied by the host** project, as a React component library does with `react`.\n\nThe `"exports"` field defines a package’s public entry points and stops consumers importing its internals.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'runtimes',
      heading: 'Where JavaScript runs',
      explanation:
        '**Browsers** give the DOM, `fetch`, `localStorage` and Web Workers. **Node.js** is V8 plus file system, networking and process APIs. **Deno** and **Bun** build in TypeScript, test runners and bundlers. **Edge runtimes** run a trimmed, web-standard API close to users.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'js-mod-static',
      prompt: 'How does loading differ between ES modules and CommonJS?',
      options: ['ESM only works in browsers', 'ESM imports are resolved before code runs; require runs when its line runs', 'They load identically', 'CommonJS is static; ESM is dynamic'],
      answer: 'ESM imports are resolved before code runs; require runs when its line runs',
      explanation: 'That static structure is why ESM tree-shakes and supports top-level await.',
      stepId: 'esm-cjs',
    },
    {
      id: 'js-mod-node-esm',
      prompt: 'How do you make Node treat .js files as ES modules?',
      options: ['Rename them .cjs', 'Add "use module" at the top', 'Pass --commonjs', 'Set "type": "module" in package.json'],
      answer: 'Set "type": "module" in package.json',
      explanation: 'Or use the .mjs extension for a single file.',
      stepId: 'esm-cjs',
    },
    {
      id: 'js-mod-dynamic',
      prompt: 'What does a dynamic import(\'./heavy.js\') give you?',
      options: ['A CommonJS module', 'A copy of the module with no exports', 'A synchronous require', 'Loading a module on demand, which enables code splitting'],
      answer: 'Loading a module on demand, which enables code splitting',
      explanation: 'It returns a promise for the module.',
      stepId: 'exports',
    },
    {
      id: 'js-mod-shake',
      prompt: 'Why can a bundler drop unused code from ESM but not from CommonJS?',
      options: ['CommonJS files are minified already', 'ESM files are smaller', 'ESM imports and exports are known before the code runs', 'Bundlers don’t support CommonJS'],
      answer: 'ESM imports and exports are known before the code runs',
      explanation: 'require can be called conditionally with a computed path, so nothing is provably unused.',
      stepId: 'tree-shaking',
    },
    {
      id: 'js-mod-npm-ci',
      prompt: 'What does npm ci do that npm install doesn’t?',
      options: ['Skips devDependencies', 'Upgrades every dependency', 'Deletes the lockfile', 'Installs exactly the lockfile’s versions and fails if package.json disagrees'],
      answer: 'Installs exactly the lockfile’s versions and fails if package.json disagrees',
      explanation: 'That makes CI builds repeatable.',
      stepId: 'lockfile',
    },
    {
      id: 'js-mod-caret',
      prompt: 'What does the range ^1.4.2 allow?',
      options: ['Only patch upgrades', 'Any version', 'Only 1.4.2', 'Minor and patch upgrades within 1.x'],
      answer: 'Minor and patch upgrades within 1.x',
      explanation: 'The lockfile then pins what was actually installed.',
      stepId: 'lockfile',
    },
    {
      id: 'js-mod-peer',
      prompt: 'A React component library lists react as a peerDependency. Why?',
      options: ['Peer dependencies install faster', 'The host app must supply react, so both share one copy', 'It bundles its own react', 'react is only needed in tests'],
      answer: 'The host app must supply react, so both share one copy',
      explanation: 'dependencies are runtime needs, devDependencies are build and test only.',
      stepId: 'deps',
    },
  ],
}
