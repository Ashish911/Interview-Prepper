import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 8,
 * with Questions from its interview bank, Q99–108 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  builtins: {
    title: 'Now built in',
    items: [
      { id: 'test', name: 'node --test', detail: 'Runner, mocks, coverage: was Jest or Mocha', tone: 'green' },
      { id: 'watch', name: 'node --watch', detail: 'Restart on change: was nodemon', tone: 'blue' },
      { id: 'env', name: 'node --env-file', detail: 'Load .env: was dotenv', tone: 'violet' },
      { id: 'ts', name: 'node server.ts', detail: 'Types stripped, not checked: was ts-node', mark: 'NOT CHECKED', markTone: 'rose', tone: 'orange' },
      { id: 'fetch', name: 'Global fetch', detail: 'Undici: was axios or node-fetch', tone: 'paper' },
    ],
    caption: 'A small service can now run with very few dev dependencies.',
  },
  extra: {
    title: 'Beyond the pyramid',
    items: [
      { id: 'load', name: 'Load', detail: 'k6 or autocannon: p95/p99, errors, loop delay', tone: 'orange' },
      { id: 'contract', name: 'Contract', detail: 'Pact or OpenAPI checks before deploy', tone: 'violet' },
      { id: 'time', name: 'Time', detail: 'mock.timers or fake timers: no real waiting', tone: 'blue' },
      { id: 'lint', name: 'no-floating-promises', detail: 'Catches forgotten awaits', tone: 'rose' },
    ],
    caption: 'A forgotten await is one of the most common Node bugs, and a lint rule catches it.',
  },
})

const stack = stackVisual({
  pyramid: {
    title: 'The test pyramid',
    layers: [
      { id: 'unit', name: 'Unit', note: 'Services and pure functions with fakes', tone: 'green', size: 1 },
      { id: 'integration', name: 'Integration', note: 'Supertest + Testcontainers: real Postgres', tone: 'blue', size: 0.8, focus: true },
      { id: 'contract', name: 'Contract', note: 'Pact, schema validation', tone: 'violet', size: 0.6 },
      { id: 'e2e', name: 'End-to-end', note: 'Playwright; k6 for load', tone: 'orange', size: 0.4 },
    ],
    caption: 'Testcontainers works in Node as it does in Java, so Spring integration-testing habits carry over.',
  },
})

export const nodeTesting: TechnicalTopic = {
  kind: 'technical',
  id: 'node-testing',
  title: 'Testing and the Built-in Toolchain',
  summary: 'node:test, watch mode and type stripping, the test pyramid with Supertest, and linting.',
  steps: [
    {
      id: 'builtins',
      heading: 'What Node now ships',
      explanation:
        'Modern Node ships much of what used to need packages: a **test runner**, a **watch mode**, `.env` loading, **TypeScript type stripping**, `fetch`, argument parsing and SQLite.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'type-stripping',
      heading: 'Type stripping isn’t checking',
      explanation:
        '`node server.ts` only **removes** types; it doesn’t check them. Run `tsc --noEmit` in CI.\n\nAvoid TypeScript features that need code generation, such as enums and namespaces, or enable the transform flag.',
      callout: { kind: 'watch-out', text: 'A type error still runs under `node server.ts`. Only tsc finds it.' },
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `node --watch --env-file=.env server.ts   # dev: restart on change
node --test                              # run node:test files
npx tsc --noEmit                         # CI: actually check types`,
      },
    },
    {
      id: 'pyramid',
      heading: 'The test pyramid',
      explanation:
        'Many fast **unit** tests of services, fewer **integration** tests through the routes to a real database, a few **contract** tests, and a handful of **end-to-end** tests against the deployed stack.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'supertest',
      heading: 'Testing a route',
      explanation:
        'Supertest drives the Express `app` in-process, so export the app **separately** from `app.listen()`: tests import it without opening a port. `mock.method` swaps out a service for one test.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

describe('POST /orders', () => {
  test('rejects an empty order with 400', async () => {
    const res = await request(app).post('/orders')
      .send({ customerId: crypto.randomUUID(), items: [] });
    assert.equal(res.status, 400);
  });
  test('creates an order', async () => {
    mock.method(orderService, 'create', async () => ({ id: 'o1' }));
    const res = await request(app).post('/orders')
      .set('Authorization', \`Bearer \${token}\`).send(validOrder);
    assert.equal(res.status, 201);
  });
});`,
      },
    },
    {
      id: 'extra',
      heading: 'Load, contract, time and lint',
      explanation:
        'Load-test with **k6** or autocannon and watch p95/p99 latency, error rate, event loop delay and pool usage. Use fake timers to test retries and TTLs without waiting.\n\nLint with ESLint (flat config), `typescript-eslint` and `eslint-plugin-n`, and turn on `no-floating-promises`.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-test-strip',
      prompt: 'node server.ts runs a file with a type error. Why?',
      options: ['It doesn’t: Node refuses to start', 'Node ignores .ts files', 'Type errors are warnings in Node', 'Node only strips types; it doesn’t check them'],
      answer: 'Node only strips types; it doesn’t check them',
      explanation: 'Run tsc --noEmit in CI to check them.',
      stepId: 'type-stripping',
    },
    {
      id: 'node-test-nodemon',
      prompt: 'Which built-in flag replaces nodemon?',
      options: ['node --env-file', 'node --watch', 'node --inspect', 'node --test'],
      answer: 'node --watch',
      explanation: '--env-file replaces dotenv; --test runs node:test.',
      stepId: 'builtins',
    },
    {
      id: 'node-test-export-app',
      prompt: 'Why export the Express app separately from app.listen()?',
      options: ['To run two servers', 'So Supertest can bind port 80', 'So tests can import it without opening a port', 'listen() is deprecated'],
      answer: 'So tests can import it without opening a port',
      explanation: 'Supertest drives the app in-process.',
      stepId: 'supertest',
    },
    {
      id: 'node-test-testcontainers',
      prompt: 'How do integration tests get a real Postgres in Node?',
      options: ['They mock the pg driver', 'They use SQLite instead', 'Testcontainers starts one in Docker', 'They connect to production'],
      answer: 'Testcontainers starts one in Docker',
      explanation: 'It works the same way as in Java.',
      stepId: 'pyramid',
    },
    {
      id: 'node-test-floating',
      prompt: 'Which lint rule catches a forgotten await?',
      options: ['eqeqeq', 'no-unused-vars', 'prefer-const', 'no-floating-promises'],
      answer: 'no-floating-promises',
      explanation: 'It comes from typescript-eslint.',
      stepId: 'extra',
    },
    {
      id: 'node-test-timers',
      prompt: 'How do you test retry backoff without waiting in real time?',
      options: ['Use setImmediate', 'Set every delay to 0 in production', 'Enable fake timers, such as mock.timers in node:test', 'Run the test in a worker'],
      answer: 'Enable fake timers, such as mock.timers in node:test',
      explanation: 'vi.useFakeTimers() does the same in Vitest.',
      stepId: 'extra',
    },
  ],
}
