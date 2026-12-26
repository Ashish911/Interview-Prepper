import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 3,
 * with Questions from its interview bank, Q29–38 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  kinds: {
    title: 'The four kinds',
    items: [
      { id: 'readable', name: 'Readable', detail: 'Produces: a file read, an incoming request, stdin', holds: 'R', tone: 'blue' },
      { id: 'writable', name: 'Writable', detail: 'Consumes: a file write, a response, stdout', holds: 'W', tone: 'green' },
      { id: 'duplex', name: 'Duplex', detail: 'Both, independently: a TCP socket', holds: 'D', tone: 'violet' },
      { id: 'transform', name: 'Transform', detail: 'Output derived from input: gzip, CSV parsing', holds: 'T', tone: 'orange' },
    ],
    caption: 'Streams process data in chunks, so a 10 GB file uses a few kilobytes of memory.',
  },
  'where-streams': {
    title: 'Streams in APIs',
    items: [
      { id: 'export', name: 'Large file or export', detail: 'Pipe a read stream into the response', tone: 'blue' },
      { id: 's3', name: 'Upload to S3', detail: 'Stream the body through the SDK’s Upload', tone: 'orange' },
      { id: 'csv', name: 'CSV report', detail: 'From a database cursor, not every row at once', tone: 'green' },
      { id: 'sse', name: 'Server-sent events', detail: 'Keep the response open, write as events happen', tone: 'violet' },
    ],
    caption: 'Readable streams are async iterables too: for await reads them one chunk at a time.',
  },
})

const flow = cacheFlowVisual({
  pipeline: {
    title: 'pipeline()',
    nodes: [
      { id: 'read', name: 'Read', sub: 'access.log', tone: 'blue' },
      { id: 'gzip', name: 'Gzip', sub: 'Transform', tone: 'orange' },
      { id: 'write', name: 'Write', sub: '.log.gz', tone: 'green' },
    ],
    arrows: [
      { from: 'read', to: 'gzip', label: 'chunks' },
      { from: 'gzip', to: 'write', label: 'compressed chunks' },
      { from: 'write', to: 'read', label: 'full? slow down', later: true, tone: 'rose' },
    ],
    caption: 'pipeline handles backpressure, propagates errors and destroys every stream on failure.',
  },
  backpressure: {
    title: 'Backpressure',
    nodes: [
      { id: 'read', name: 'Producer', sub: 'fast', tone: 'blue' },
      { id: 'write', name: 'Writable', sub: '64 KiB', holds: 'full', tone: 'rose' },
      { id: 'slow', name: 'Consumer', sub: 'slow', tone: 'paper' },
    ],
    arrows: [
      { from: 'read', to: 'write', label: 'write() returns false' },
      { from: 'write', to: 'slow', label: 'drains slowly' },
      { from: 'write', to: 'read', label: "'drain': carry on", later: true, tone: 'green' },
    ],
    caption: 'When the buffer passes highWaterMark, write() returns false. A good producer waits for drain.',
  },
})

const bars = barsVisual({
  memory: {
    title: 'Memory for a 2 GB report',
    scale: 'log',
    bars: [
      { id: 'read', name: 'readFile', value: 2048, label: '~2 GB', tone: 'rose' },
      { id: 'stream', name: 'pipeline', value: 0.064, label: 'flat', tone: 'green' },
    ],
    caption: 'Illustrative: readFile holds the whole file; a stream holds about a buffer’s worth at a time.',
  },
})

export const nodeStreams: TechnicalTopic = {
  kind: 'technical',
  id: 'node-streams',
  title: 'Streams and Backpressure',
  summary: 'The four kinds of stream, pipeline, backpressure, async iteration and custom Transforms.',
  steps: [
    {
      id: 'kinds',
      heading: 'The four kinds',
      explanation:
        'Streams process data in **chunks** as it arrives, so a 10 GB file or an endless socket uses a few kilobytes of memory instead of loading everything at once.\n\nThere are four kinds: Readable, Writable, Duplex and Transform.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pipeline',
      heading: 'pipeline: the one function to remember',
      explanation:
        '`pipeline()` from `node:stream/promises` connects streams, handles **backpressure**, **propagates errors** and **destroys every stream** on failure.\n\nThe older `a.pipe(b).pipe(c)` doesn’t forward errors or clean up, which leaks file descriptors.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'pipeline-code',
      heading: 'pipeline in code',
      explanation: 'Read a log, gzip it and write it out, in constant memory, with one `await`.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { createReadStream, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

await pipeline(
  createReadStream('access.log'),
  createGzip(),
  createWriteStream('access.log.gz'),
);`,
      },
    },
    {
      id: 'backpressure',
      heading: 'Backpressure',
      explanation:
        'A writable stream has a buffer limit, `highWaterMark` (64 KiB by default for byte streams since Node 22). `write()` returns **false** when that buffer is full, and a well-behaved producer pauses until the `\'drain\'` event.\n\nIgnore the return value and data piles up in memory: the classic cause of a Node process growing until it crashes when uploading or proxying large files.',
      callout: { kind: 'watch-out', text: 'Writing in a loop without checking write()’s return value is how streams leak memory.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'manual',
      heading: 'Respecting it by hand',
      explanation:
        'Outside `pipeline`, check every `write()` and wait for `drain`. Readable streams are **async iterables**, so `for await` reads a file one line at a time in constant memory.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `for (const row of rows) {
  if (!out.write(toCsv(row))) await once(out, 'drain');
}
out.end();

const lines = readline.createInterface({ input: createReadStream('big.csv') });
for await (const line of lines) handleLine(line);`,
      },
    },
    {
      id: 'memory',
      heading: 'The 2 GB download',
      explanation:
        'A service that runs out of memory when users download a 2 GB report is building the **whole report** in memory, with `readFile` or an array of rows, before sending it.\n\nStream it from the source to the response with `pipeline`, so memory stays flat.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'where-streams',
      heading: 'Where streams show up',
      explanation:
        'Exports, uploads, reports from a database cursor and server-sent events are all streams. Node also supports the browser’s **Web Streams** (`ReadableStream`), which `fetch` returns; `Readable.fromWeb()` and `Readable.toWeb()` convert between the two.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'transform',
      heading: 'Your own Transform',
      explanation:
        'A `Transform` receives each chunk and passes on a derived one. In **object mode**, chunks are JavaScript objects and `highWaterMark` counts objects instead of bytes.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { Transform } from 'node:stream';
const upper = new Transform({
  transform(chunk, _enc, cb) { cb(null, chunk.toString().toUpperCase()); },
});
const toRecords = new Transform({
  objectMode: true,       // chunks are objects
  transform(line, _enc, cb) { cb(null, parseCsvLine(line)); },
});`,
      },
    },
  ],
  questions: [
    {
      id: 'node-streams-socket',
      prompt: 'Which kind of stream is a TCP socket?',
      options: ['Writable', 'Readable', 'Duplex', 'Transform'],
      answer: 'Duplex',
      explanation: 'It reads and writes independently. A Transform derives its output from its input.',
      stepId: 'kinds',
    },
    {
      id: 'node-streams-pipe',
      prompt: 'Why prefer pipeline() over a.pipe(b).pipe(c)?',
      options: ['pipe only works with files', 'pipeline propagates errors and destroys every stream on failure', 'pipe doesn’t handle backpressure at all', 'pipeline is synchronous'],
      answer: 'pipeline propagates errors and destroys every stream on failure',
      explanation: '.pipe() neither forwards errors nor cleans up, which leaks file descriptors.',
      stepId: 'pipeline',
    },
    {
      id: 'node-streams-false',
      prompt: 'writable.write() returns false. What should the producer do?',
      options: ['Close the stream', 'Retry the write immediately', 'Ignore it', 'Pause until the drain event'],
      answer: 'Pause until the drain event',
      explanation: 'false means the buffer passed its highWaterMark. Ignoring it piles data up in memory.',
      stepId: 'backpressure',
    },
    {
      id: 'node-streams-hwm',
      prompt: 'Since Node 22, what is the default highWaterMark for a byte stream?',
      options: ['64 KiB', '1 MiB', '16 bytes', 'Unlimited'],
      answer: '64 KiB',
      explanation: 'In object mode it counts objects instead.',
      stepId: 'backpressure',
    },
    {
      id: 'node-streams-for-await',
      prompt: 'What is the simplest way to read a huge CSV one line at a time?',
      options: ['readFile and split on newlines', 'JSON.parse', 'for await over a readline interface on a read stream', 'readFileSync in a worker'],
      answer: 'for await over a readline interface on a read stream',
      explanation: 'Readable streams are async iterables, and memory stays constant.',
      stepId: 'manual',
    },
    {
      id: 'node-streams-oom',
      prompt: 'Users downloading a 2 GB report crash the service with out-of-memory errors. What’s the fix?',
      options: ['Raise the heap limit to 4 GB', 'Use readFileSync', 'Stream from the source to the response with pipeline', 'Gzip the array before sending'],
      answer: 'Stream from the source to the response with pipeline',
      explanation: 'The report was being built whole in memory before sending.',
      stepId: 'memory',
    },
    {
      id: 'node-streams-objectmode',
      prompt: 'In object mode, what does highWaterMark count?',
      options: ['Objects', 'Bytes', 'Lines', 'Milliseconds'],
      answer: 'Objects',
      explanation: 'Chunks are JavaScript objects rather than bytes.',
      stepId: 'transform',
    },
  ],
}
