import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 6,
 * with Questions from its interview bank, Q73–84 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'error-kinds': {
    title: 'Two kinds of error',
    sides: [{ name: 'Operational', holds: 'OP', tone: 'green' }, { name: 'Programmer', holds: 'BUG', tone: 'rose' }],
    rows: [
      { id: 'examples', label: 'Examples', values: ['Bad input, timeout', 'undefined is not a fn'] },
      { id: 'response', label: 'Response', values: ['4xx/5xx, retry', 'Log it, crash, fix'] },
      { id: 'recover', label: 'Recover in-process?', values: ['Yes', 'No: state may be bad'] },
    ],
    caption: 'Handle operational errors at the edge. Let a bug crash the process, and let the platform restart it.',
  },
})

const board = boardVisual({
  logging: {
    title: 'Structured logging',
    items: [
      { id: 'stdout', name: 'JSON to stdout', detail: 'The platform collects it: no log files in containers', tone: 'blue' },
      { id: 'als', name: 'A request id on each line', detail: 'AsyncLocalStorage: Node’s MDC', tone: 'violet' },
      { id: 'redact', name: 'Redact secrets', detail: 'Tokens, passwords, personal data', tone: 'rose' },
      { id: 'pino', name: 'Pino', detail: 'Far faster than console.log in hot paths', tone: 'green' },
      { id: 'otel', name: 'OpenTelemetry', detail: 'Auto-instruments HTTP, Express and pg', tone: 'orange' },
    ],
    caption: 'One JSON object per line, so you can follow one request across every line it wrote.',
  },
})

const timeline = timelineVisual({
  shutdown: {
    title: 'Graceful shutdown',
    ends: ['SIGTERM', 'SIGKILL'],
    events: [
      { id: 'term', at: 0.02, label: 'SIGTERM', detail: 'readiness fails', tone: 'orange' },
      { id: 'close', at: 0.16, label: 'server.close()', detail: 'no new conns', tone: 'blue' },
      { id: 'drain', at: 0.45, label: 'in-flight done', tone: 'green' },
      { id: 'pool', at: 0.58, label: 'pool.end()', detail: 'consumers stop', tone: 'violet' },
      { id: 'exit', at: 0.68, label: 'exit(0)', tone: 'green' },
      { id: 'kill', at: 0.98, label: 'SIGKILL', detail: 'if still running', tone: 'rose' },
    ],
    ranges: [{ id: 'grace', from: 0.02, to: 0.98, label: '30 s grace', tone: 'orange' }],
    caption: 'Kubernetes waits a grace period (30 s by default) after SIGTERM, then sends SIGKILL. Finish before it.',
  },
})

export const nodeErrorsAndShutdown: TechnicalTopic = {
  kind: 'technical',
  id: 'node-errors-and-shutdown',
  title: 'Errors, Logging and Graceful Shutdown',
  summary: 'Operational against programmer errors, crash handlers, structured logs, SIGTERM and timeouts.',
  steps: [
    {
      id: 'error-kinds',
      heading: 'Operational and programmer errors',
      explanation:
        'In one Node process, one unhandled error can take down **every** in-flight request. So separate errors you expect and can answer (bad input, not found, a downstream timeout) from **bugs** (a `TypeError`, a broken invariant).',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'crash-handlers',
      heading: 'Log, then crash',
      explanation:
        'Since Node 15 an unhandled rejection already **crashes** the process by default. These handlers just make sure it is logged first, then exit so Docker, Kubernetes or your platform restarts a clean process.',
      callout: { kind: 'watch-out', text: 'Don’t keep serving after an uncaught exception: in-process state may be corrupt.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `process.on('unhandledRejection', (reason) => { throw reason; });
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaught exception, shutting down');
  process.exit(1);   // let the orchestrator restart us
});`,
      },
    },
    {
      id: 'logging',
      heading: 'Structured logging',
      explanation:
        'Log **JSON to stdout** and let the platform (CloudWatch, Cloud Logging, Loki) collect it. Add a request id to every line with `AsyncLocalStorage`, Node’s equivalent of a thread-local or MDC.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'shutdown',
      heading: 'Graceful shutdown',
      explanation:
        'When Kubernetes or ECS stops a container it sends `SIGTERM`, waits a grace period, then sends `SIGKILL`. In that window: fail readiness, stop accepting connections, let in-flight requests finish, close the pool and consumers, and exit.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'shutdown-code',
      heading: 'Shutdown in code',
      explanation:
        'A hard-stop timer, `unref()`ed so it doesn’t keep the process alive, guarantees an exit before `SIGKILL`.\n\nRun `node` directly in the Dockerfile’s `CMD`, not `npm start`, which may not forward signals, or add `--init` or tini.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `async function shutdown(signal) {
  if (shuttingDown) return; shuttingDown = true;
  logger.info({ signal }, 'shutting down');
  setTimeout(() => process.exit(1), 25_000).unref();
  const closed = new Promise(r => server.close(r));
  server.closeIdleConnections();
  await closed;            // in-flight requests finish
  await pool.end();
  await queueConsumer.stop();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);`,
      },
    },
    {
      id: 'timeouts',
      heading: 'Timeouts and circuit breakers',
      explanation:
        'Every outbound call needs a **timeout**: `AbortSignal.timeout` for `fetch`, client-level timeouts for the database and Redis, and an overall request deadline.\n\nA **circuit breaker** (for example `opossum`) stops calling a dependency that keeps failing, returns a fallback at once, and probes again later: the same idea as Resilience4j in Spring.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const res = await fetch(url, { signal: AbortSignal.timeout(2000) });

import CircuitBreaker from 'opossum';
const breaker = new CircuitBreaker(callPayments, { timeout: 2000 });
breaker.fallback(() => ({ status: 'pending' }));
await breaker.fire(order);`,
      },
    },
  ],
  questions: [
    {
      id: 'node-err-kinds',
      prompt: 'Which of these is a programmer error?',
      options: ['TypeError: undefined is not a function', 'A downstream timeout', 'Record not found', 'Invalid user input'],
      answer: 'TypeError: undefined is not a function',
      explanation: 'Programmer errors are bugs: log, crash and fix. The others are operational.',
      stepId: 'error-kinds',
    },
    {
      id: 'node-err-recover',
      prompt: 'Why not keep the process running after an uncaught exception?',
      options: ['Its state may be corrupt; a clean restart is safer', 'Node can’t log after one', 'It slows the event loop', 'The port closes automatically'],
      answer: 'Its state may be corrupt; a clean restart is safer',
      explanation: 'Log it, exit, and let the orchestrator restart the process.',
      stepId: 'crash-handlers',
    },
    {
      id: 'node-err-unhandled',
      prompt: 'Since Node 15, what does an unhandled promise rejection do by default?',
      options: ['Crashes the process', 'Logs a warning only', 'Is silently ignored', 'Retries the promise'],
      answer: 'Crashes the process',
      explanation: 'Handlers just make sure it is logged first.',
      stepId: 'crash-handlers',
    },
    {
      id: 'node-err-als',
      prompt: 'Which Node API carries a request id through every log line, like Java’s MDC?',
      options: ['AsyncLocalStorage', 'process.env', 'EventEmitter', 'worker_threads'],
      answer: 'AsyncLocalStorage',
      explanation: 'It keeps context across awaits for the lifetime of one request.',
      stepId: 'logging',
    },
    {
      id: 'node-err-logfiles',
      prompt: 'Where should a containerised Node service write its logs?',
      options: ['JSON to stdout', 'A log file inside the container', 'A local SQLite database', 'console.log strings to stderr only'],
      answer: 'JSON to stdout',
      explanation: 'The platform collects stdout; files inside a container are lost with it.',
      stepId: 'logging',
    },
    {
      id: 'node-err-sigterm',
      prompt: 'What does Kubernetes send to stop a pod, and what comes after the grace period?',
      options: ['SIGTERM, then SIGKILL', 'SIGKILL, then SIGTERM', 'SIGINT only', 'SIGHUP, then SIGTERM'],
      answer: 'SIGTERM, then SIGKILL',
      explanation: 'The default grace period is 30 seconds.',
      stepId: 'shutdown',
    },
    {
      id: 'node-err-npm-start',
      prompt: 'Why run CMD ["node", "dist/server.js"] rather than npm start?',
      options: ['npm may not forward SIGTERM to Node', 'npm start is slower to boot', 'npm isn’t installed in production images', 'node starts more workers'],
      answer: 'npm may not forward SIGTERM to Node',
      explanation: 'Without the signal, graceful shutdown never runs. --init or tini also helps.',
      stepId: 'shutdown-code',
    },
    {
      id: 'node-err-breaker',
      prompt: 'What does a circuit breaker do when a dependency keeps failing?',
      options: ['Stops calling it, returns a fallback at once, and probes again later', 'Retries faster', 'Restarts the dependency', 'Queues requests forever'],
      answer: 'Stops calling it, returns a fallback at once, and probes again later',
      explanation: 'opossum in Node, Resilience4j in Spring.',
      stepId: 'timeouts',
    },
  ],
}
