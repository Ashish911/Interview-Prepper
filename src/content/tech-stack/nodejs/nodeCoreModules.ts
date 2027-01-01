import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { barsVisual } from '../../../visuals/Bars'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 2,
 * with Questions from its interview bank, Q17–28 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  process: {
    title: 'The process object',
    items: [
      { id: 'env', name: 'process.env.PORT', detail: 'Config from environment variables: always strings', tone: 'blue' },
      { id: 'argv', name: 'process.argv', detail: 'Command-line arguments; util.parseArgs parses them', tone: 'violet' },
      { id: 'exit', name: 'process.exitCode = 1', detail: 'Set the status, let the process end naturally', tone: 'green' },
      { id: 'signal', name: "process.on('SIGTERM')", detail: 'Graceful shutdown', tone: 'orange' },
      { id: 'mem', name: 'process.memoryUsage()', detail: 'Health and diagnostics, with uptime()', tone: 'paper' },
    ],
    caption: 'Environment variables are always strings: PORT=3000 arrives as \'3000\'.',
  },
  'emitter-gotchas': {
    title: 'EventEmitter gotchas',
    items: [
      { id: 'sync', name: 'Listeners are synchronous', detail: 'They run inside emit, in order', mark: 'SYNC', markTone: 'orange', tone: 'orange' },
      { id: 'error', name: "Unhandled 'error'", detail: 'No listener: it throws and can crash the process', mark: 'CRASH', markTone: 'rose', tone: 'rose' },
      { id: 'leak', name: '“Possible memory leak”', detail: 'Over 10 listeners on one event: often one per request', mark: 'LEAK', markTone: 'violet', tone: 'violet' },
    ],
    caption: 'Streams, HTTP servers and sockets are all EventEmitters, so these apply everywhere.',
  },
  builtins: {
    title: 'Built-ins worth knowing',
    items: [
      { id: 'crypto', name: 'node:crypto', detail: 'randomUUID, scrypt, timingSafeEqual', tone: 'green' },
      { id: 'http', name: 'node:http, fetch', detail: 'The low-level server; fetch for outbound calls', tone: 'blue' },
      { id: 'child', name: 'node:child_process', detail: 'execFile, spawn: never user input in a shell', mark: 'CAREFUL', markTone: 'rose', tone: 'rose' },
      { id: 'util', name: 'node:util', detail: 'promisify, parseArgs, styleText', tone: 'violet' },
      { id: 'sqlite', name: 'node:sqlite, zlib, os', tone: 'paper' },
    ],
    caption: 'Import built-ins with the node: prefix so they can never be confused with an npm package.',
  },
})

const bars = barsVisual({
  buffers: {
    title: 'Bytes, not characters',
    bars: [
      { id: 'h', name: 'h', value: 1, label: '1 byte', tone: 'blue' },
      { id: 'e', name: 'é', value: 2, label: '2 bytes', tone: 'orange' },
      { id: 'l', name: 'l', value: 1, label: '1 byte', tone: 'blue' },
      { id: 'l2', name: 'l', value: 1, label: '1 byte', tone: 'blue' },
      { id: 'o', name: 'o', value: 1, label: '1 byte', tone: 'blue' },
    ],
    caption: 'Buffer.from(\'héllo\') is 6 bytes long for 5 characters: é takes two bytes in UTF-8.',
  },
})

export const nodeCoreModules: TechnicalTopic = {
  kind: 'technical',
  id: 'node-core-modules',
  title: 'Core Modules',
  summary: 'fs and path, the process object, EventEmitter, Buffers and the built-ins worth knowing.',
  steps: [
    {
      id: 'files',
      heading: 'Files and paths',
      explanation:
        'Use `fs/promises` in application code, and build paths with `path.join`, never by concatenating `/`.\n\nIn ES modules, `import.meta.dirname` and `import.meta.filename` replace CommonJS’s `__dirname` and `__filename`.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'data', 'orders.json');
const orders = JSON.parse(await readFile(file, 'utf8'));
await mkdir(path.dirname(file), { recursive: true });
await writeFile(file, JSON.stringify(orders, null, 2));`,
      },
    },
    {
      id: 'process',
      heading: 'process',
      explanation:
        '`process` is the running program: its environment, arguments, exit status, signals and memory.\n\nPrefer setting `process.exitCode` and letting the process **end naturally** over calling `process.exit()` mid-flight.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'emitter',
      heading: 'EventEmitter',
      explanation:
        'Much of Node is built on `EventEmitter`: streams, HTTP servers and sockets all emit events. `once(bus, \'placed\')` from `node:events` lets you `await` a single event.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { EventEmitter, once } from 'node:events';
class OrderBus extends EventEmitter {}
const bus = new OrderBus();
bus.on('placed', order => sendEmail(order));
bus.emit('placed', { id: 42 });   // listeners run synchronously, in order
const [order] = await once(bus, 'placed');`,
      },
    },
    {
      id: 'emitter-gotchas',
      heading: 'EventEmitter gotchas',
      explanation:
        'Listeners run **synchronously** inside `emit`. An `\'error\'` event with **no listener** throws and can crash the process.\n\nThe “possible memory leak” warning means more than 10 listeners were added to one event, usually one added per request and never removed.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'buffers',
      heading: 'Buffers',
      explanation:
        'A `Buffer` is a fixed-size chunk of **raw bytes** (a `Uint8Array` subclass), used for files, sockets and binary protocols. Its length counts **bytes**, not characters.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'builtins',
      heading: 'Other built-ins worth knowing',
      explanation:
        'Recent versions add a test runner, `fetch`, a watch mode and env-file loading. `node:crypto` covers `randomUUID()`, `scrypt` for passwords and `timingSafeEqual` for comparing tokens.\n\n`node:child_process` runs other programs: never pass user input to a shell.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-core-dirname',
      prompt: 'What replaces __dirname in an ES module?',
      options: ['module.dirname', 'import.meta.dirname', 'path.resolve()', 'process.cwd()'],
      answer: 'import.meta.dirname',
      explanation: 'import.meta.filename replaces __filename.',
      stepId: 'files',
    },
    {
      id: 'node-core-env',
      prompt: 'PORT=3000 is set in the environment. What is the type of process.env.PORT?',
      options: ['string', 'number', 'bigint', 'undefined'],
      answer: 'string',
      explanation: 'Environment variables are always strings; coerce and validate them.',
      stepId: 'process',
    },
    {
      id: 'node-core-exitcode',
      prompt: 'How should a script report failure without cutting off pending work?',
      options: ['Throw a string', 'Call process.exit(1) straight away', 'console.error and return', 'Set process.exitCode = 1 and let it end naturally'],
      answer: 'Set process.exitCode = 1 and let it end naturally',
      explanation: 'process.exit() ends the process immediately, even with work in flight.',
      stepId: 'process',
    },
    {
      id: 'node-core-emit-sync',
      prompt: 'When do EventEmitter listeners run?',
      options: ['Synchronously inside emit, in the order added', 'On the next tick', 'In the thread pool', 'As microtasks'],
      answer: 'Synchronously inside emit, in the order added',
      explanation: 'A slow listener blocks the code that called emit.',
      stepId: 'emitter',
    },
    {
      id: 'node-core-error-event',
      prompt: "An emitter emits 'error' and nobody listens. What happens?",
      options: ['It logs a warning', 'It retries', 'Nothing', 'It throws, which can crash the process'],
      answer: 'It throws, which can crash the process',
      explanation: "Always add an 'error' listener to streams and emitters you own.",
      stepId: 'emitter-gotchas',
    },
    {
      id: 'node-core-leak-warning',
      prompt: 'What does the “possible EventEmitter memory leak” warning usually mean?',
      options: ['The heap is full', 'A stream ended twice', 'An emitter has no listeners', 'A listener is added per request and never removed'],
      answer: 'A listener is added per request and never removed',
      explanation: 'It fires when more than 10 listeners are added to one event.',
      stepId: 'emitter-gotchas',
    },
    {
      id: 'node-core-buffer',
      prompt: "Buffer.from('héllo', 'utf8').length is?",
      options: ['10', '4', '5', '6'],
      answer: '6',
      explanation: 'Length counts bytes, and é takes two bytes in UTF-8.',
      stepId: 'buffers',
    },
    {
      id: 'node-core-timing-safe',
      prompt: 'Which built-in should compare a secret token to the expected value?',
      options: ['===', 'crypto.timingSafeEqual', 'String.prototype.localeCompare', 'Buffer.compare'],
      answer: 'crypto.timingSafeEqual',
      explanation: 'It takes the same time whatever the input, so it leaks nothing through timing.',
      stepId: 'builtins',
    },
  ],
}
