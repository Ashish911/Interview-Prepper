# Node.js masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the Node.js Module (Tech Stack → Node.js). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–11 each have a Topic of their own, in order. The closing “Interview playbook” joins the last Topic, Part 11’s. Its companion, `Node.js interview questions (150).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

Node.js runs JavaScript on the server with one main thread and non-blocking I/O. That makes it excellent for APIs that mostly wait on databases and other services, and a poor fit for long CPU work unless you move that work off the main thread. Every part below comes back to that trade-off.

It assumes the [JavaScript masterclass](https://claude.ai/artifact/TGyz7c8LbDsLNvrKDNe6FW), especially the event loop (Part 5) and modules (Part 6). Each part ends with a “Connects to” line for the practice questions.

### Node from a Spring Boot point of view

| Spring Boot | Node.js |
| --- | --- |
| Thread per request (Tomcat pool, \~200 threads) or virtual threads | One event-loop thread handles all requests; I/O waits don’t block it |
| Blocking JDBC call parks a thread | `await db.query()` frees the thread to serve other requests |
| `@RestController`, filters, `@ControllerAdvice` | Express/Fastify routes, middleware, an error-handling middleware |
| Spring DI container | Plain module imports, or NestJS for a Spring-like DI framework |
| `application.yml`, profiles | Environment variables, `.env` files, a validated config module |
| JPA / Hibernate | Prisma, Drizzle, TypeORM, or the `pg` driver directly |
| JUnit + Mockito | `node:test`, Vitest or Jest; Supertest for HTTP |
| Fat JAR on the JVM | `node dist/server.js` in a small container image |

### Versions (December 2026)

- **Node 26** is the Active LTS line (released May 2026, LTS since 28 October 2026, end of life April 2029). It ships V8 14.6 and enables the `Temporal` date API by default.
- **Node 24** is in maintenance until April 2028; **Node 22** until April 2027.
- From **Node 27** (April 2027) Node releases one major version a year and every version becomes LTS.

Use the current LTS in production and pin it in `.nvmrc` and your Dockerfile. Parts 1, 3 and 7 carry most interview weight.

The companion [Node.js interview questions (150)](https://claude.ai/artifact/A1PVXA3sXMb66uWHLPXRJ6) maps every question to a part here.

## Part 1 — Node’s architecture: V8, libuv and the event loop

Node is V8 (the JavaScript engine from Chrome) plus libuv (a C library for asynchronous I/O) plus a standard library. Your code runs on one thread; libuv hands file work to a small thread pool and network work to the operating system, then runs your callbacks when results are ready.

*Diagram: One loop, five phases; slow I/O happens elsewhere and returns in poll (Node's event loop · five phases, thread pool and OS I/O)*

The loop visits each phase in order and runs the callbacks queued there. When nothing is ready, it waits in poll for I/O.

### Why one thread handles thousands of connections

A typical API request spends most of its time waiting — for the database, another service, the disk. In a thread-per-request server each waiting request holds a thread (and its \~1 MB stack). In Node a waiting request is just a callback in a queue, so 10,000 idle connections cost memory, not threads. Java’s virtual threads (21+) reach a similar result from the other direction.

### Ordering questions

```js
setTimeout(() => console.log('timeout'), 0);
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
console.log('sync');
// CommonJS: sync, nextTick, promise, then timeout/immediate in either order
// In an ES module, promise can print before nextTick: the module body itself runs as a microtask
```

- `process.nextTick` runs before promise microtasks; overusing it can starve the loop.
- Inside an I/O callback, `setImmediate` always runs before a `setTimeout(fn, 0)`, because check comes right after poll.
- From the main module the timeout-vs-immediate order depends on process timing, which is why interviewers ask it.

### What blocks the event loop

- CPU-heavy loops: hashing passwords synchronously, parsing a 200 MB JSON, image resizing.
- Synchronous APIs: `fs.readFileSync`, `crypto.pbkdf2Sync`, `zlib.gzipSync` on a request path.
- Catastrophic regular expressions (ReDoS) on user input.
- Huge `JSON.stringify` of large objects.

The `*Sync` APIs are fine at start-up (reading config) and in CLI scripts, never inside a request handler. Measure loop health with `perf_hooks.monitorEventLoopDelay()`.

**Interview trap:** “Is Node single-threaded?” — the JavaScript runs on one thread, but Node itself uses the libuv thread pool (4 threads by default) for file system, DNS lookup, crypto and compression, plus V8’s own background threads for garbage collection and compilation.

**Connects to:** practice Q1–Q5 below; bank Q1–16.

## Part 2 — Core modules: fs, path, process, events and buffers

Node’s standard library covers files, networking, processes, crypto and more, and recent versions add a test runner, `fetch`, a watch mode and env-file loading. Import built-ins with the `node:` prefix so they can never be confused with an npm package.

### Files and paths

```js
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'data', 'orders.json'); // never concatenate paths with '/'
const orders = JSON.parse(await readFile(file, 'utf8'));
await mkdir(path.dirname(file), { recursive: true });
await writeFile(file, JSON.stringify(orders, null, 2));
```

Use `fs/promises` in application code. `import.meta.dirname` and `import.meta.filename` replace CommonJS’s `__dirname` and `__filename` in ES modules.

### process

| API | Use |
| --- | --- |
| `process.env.PORT` | Configuration from environment variables (always strings) |
| `process.argv` | Command-line arguments (`util.parseArgs` parses them) |
| `process.exitCode = 1` | Set the exit status and let the process end naturally |
| `process.on('SIGTERM', ...)` | Graceful shutdown (Part 6) |
| `process.memoryUsage()`, `process.uptime()` | Health and diagnostics |

### EventEmitter

Much of Node is built on `EventEmitter`: streams, HTTP servers and sockets all emit events.

```js
import { EventEmitter, once } from 'node:events';
class OrderBus extends EventEmitter {}
const bus = new OrderBus();
bus.on('placed', order => sendEmail(order));
bus.emit('placed', { id: 42 });          // listeners run synchronously, in order
const [order] = await once(bus, 'placed'); // await a single event
```

Two gotchas: listeners run synchronously inside `emit`, and an `'error'` event with no listener throws and can crash the process. The “possible memory leak” warning means more than 10 listeners were added to one event — usually a listener added per request and never removed.

### Buffers

A `Buffer` is a fixed-size chunk of raw bytes (a `Uint8Array` subclass), used for files, sockets and binary protocols.

```js
const buf = Buffer.from('héllo', 'utf8');
buf.length;               // 6 — bytes, not characters (é is two bytes)
buf.toString('base64');   // 'aMOpbGxv'
```

### Other built-ins worth knowing

- `node:crypto` — `randomUUID()`, hashing, `scrypt` for passwords, `timingSafeEqual` for token comparison.
- `node:http` / `node:https` — the low-level server every framework builds on; global `fetch` for outbound calls.
- `node:child_process` — run other programs (`execFile`, `spawn`); never pass user input to a shell.
- `node:url`, `node:util` (`promisify`, `parseArgs`, `styleText`), `node:os`, `node:zlib`, `node:sqlite`.

**Connects to:** practice Q6–Q8; bank Q17–28.

## Part 3 — Streams and backpressure

Streams process data in chunks as it arrives, so a 10 GB file or an endless socket uses a few kilobytes of memory instead of loading everything at once. Backpressure is how a fast producer is slowed down to match a slow consumer, and `pipeline()` handles it for you.

### The four kinds

| Kind | Reads or writes | Examples |
| --- | --- | --- |
| Readable | Produces data | `fs.createReadStream`, an incoming HTTP request, `process.stdin` |
| Writable | Consumes data | `fs.createWriteStream`, an HTTP response, `process.stdout` |
| Duplex | Both, independently | A TCP socket |
| Transform | Both; output derived from input | `zlib.createGzip()`, a CSV parser, encryption |

### pipeline: the one function to remember

```js
import { createReadStream, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

await pipeline(
  createReadStream('access.log'),
  createGzip(),
  createWriteStream('access.log.gz'),
);   // handles backpressure, propagates errors, destroys every stream on failure
```

The older `a.pipe(b).pipe(c)` does not forward errors or clean up on failure, which leaks file descriptors. Prefer `pipeline`.

### Backpressure

A writable stream has a buffer limit (`highWaterMark`, 64 KiB by default for byte streams since Node 22). `write()` returns `false` when that buffer is full; a well-behaved producer pauses until the `'drain'` event. If you ignore the return value, data piles up in memory — the classic cause of a Node process growing until it crashes when uploading or proxying large files.

```js
for (const row of rows) {
  if (!out.write(toCsv(row))) await once(out, 'drain'); // respect backpressure manually
}
out.end();
```

### Async iteration and Web Streams

Readable streams are async iterables, which is often the simplest way to consume them:

```js
import readline from 'node:readline';
const lines = readline.createInterface({ input: createReadStream('big.csv') });
for await (const line of lines) handleLine(line);   // one line at a time, constant memory
```

Node also supports the browser’s Web Streams (`ReadableStream`), which is what `fetch` returns; `Readable.fromWeb()` and `Readable.toWeb()` convert between the two.

### Where streams show up in APIs

- Serving a large file or export: pipe a read stream into the response instead of `readFile`.
- Uploading to S3: stream the request body through (the AWS SDK’s `Upload` helper accepts streams).
- Generating a CSV report from a database cursor without loading every row.
- Server-sent events: keep the response open and write events as they happen.

**Interview trap:** “Your service runs out of memory when users download a 2 GB report. Why?” — it builds the whole report in memory (`readFile` or an array of rows) before sending. Stream it from the source to the response with `pipeline`, so memory stays flat.

### Writing your own Transform, and object mode

```js
import { Transform } from 'node:stream';
const upper = new Transform({
  transform(chunk, _enc, cb) { cb(null, chunk.toString().toUpperCase()); },
});
const toRecords = new Transform({
  objectMode: true,                      // chunks are JS objects; highWaterMark counts objects
  transform(line, _enc, cb) { cb(null, parseCsvLine(line)); },
});
```

**Connects to:** practice Q9–Q11; bank Q29–38.

## Part 4 — Building HTTP APIs

A Node API is a chain of middleware functions that each receive the request, do one job (parse, authenticate, validate, log) and pass control on, ending in a route handler. Spring’s filter chain and interceptors are the same idea with more ceremony.

### Choosing a framework

| Framework | Style | Choose it when |
| --- | --- | --- |
| Express 5 | Minimal, huge ecosystem; async errors now reach the error handler | You want the most familiar option and many examples |
| Fastify | Fast, schema-first (JSON Schema validation and serialisation), plugins | Performance matters, or you want validation built in |
| NestJS | Spring-like: modules, DI, decorators, guards, pipes; runs on Express or Fastify | Large teams, or developers coming from Spring |
| Hono | Tiny, web-standard `Request`/`Response`; runs on Node, Bun, edge | Edge or multi-runtime deployments |

### An Express 5 API, properly layered

```js
import express from 'express';
import { z } from 'zod';

const app = express();
app.use(express.json({ limit: '100kb' }));          // body parsing with a size cap

const CreateOrder = z.object({
  customerId: z.string().uuid(),
  items: z.array(z.object({ sku: z.string(), qty: z.number().int().positive() })).min(1),
});

app.post('/orders', authenticate, async (req, res) => {
  const input = CreateOrder.parse(req.body);          // throws ZodError on bad input
  const order = await orderService.create(req.user.id, input);
  res.status(201).location(`/orders/${order.id}`).json(order);
});

app.use((err, req, res, next) => {                   // error middleware: 4 arguments
  if (err instanceof z.ZodError) return res.status(400).json({ errors: err.issues });
  if (err instanceof NotFoundError) return res.status(404).json({ message: err.message });
  req.log?.error(err);
  res.status(500).json({ message: 'Internal error' }); // never leak stack traces
});

app.listen(process.env.PORT ?? 3000);
```

Keep the same layers you’d use in Spring: routes (controllers) stay thin, services hold business logic, repositories talk to the database. That makes the service testable without HTTP.

### Middleware order matters

Typical order: request id and logging → security headers (helmet) → CORS → body parsing → rate limiting → authentication → routes → 404 handler → error handler. A middleware that neither responds nor calls `next()` hangs the request.

### REST details interviewers check

- Correct status codes: 201 + `Location` for creates, 204 for empty success, 400 validation, 401 unauthenticated, 403 forbidden, 404, 409 conflict, 422 if you separate semantic errors, 429 rate limited.
- Idempotency keys for POSTs that charge money or create orders, so client retries don’t duplicate (see System Design Masterclass 8).
- Pagination with a cursor rather than offset for large tables.
- An OpenAPI document generated from your schemas (Fastify and NestJS do this well).

**Interview trap:** “What happens if an async route handler throws in Express 4?” — the rejection is not caught, so the request hangs and an unhandled rejection is logged (or crashes the process). Express 5 forwards rejected promises to the error middleware; in Express 4 you needed a wrapper.

### NestJS for a Spring developer

| Spring Boot | NestJS |
| --- | --- |
| `@Configuration` / component scan | `@Module` with providers and imports |
| `@Service` bean, constructor injection | `@Injectable()` provider, constructor injection |
| `@RestController`, `@GetMapping` | `@Controller()`, `@Get()` |
| Security filter chain | Guards |
| Bean Validation, converters | Pipes (`ValidationPipe`) |
| AOP, `HandlerInterceptor` | Interceptors |
| `@ControllerAdvice` | Exception filters |

### More API design points

- **PUT vs PATCH:** PUT replaces the resource, PATCH changes part of it. GET, PUT and DELETE are idempotent; POST is not, so take an `Idempotency-Key` header for payments and orders.
- **Versioning:** `/v1` in the path is simplest; prefer additive changes and deprecate with notice.
- **Uploads:** stream multipart bodies with size limits (busboy/multer), or hand the client a pre-signed S3/GCS URL so large files never pass through Node.
- **Rate limiting:** token bucket or sliding window keyed by user or IP, in Redis when there are several instances; respond 429 with `Retry-After`.
- **REST vs GraphQL vs tRPC:** REST is simple and HTTP-cacheable; GraphQL lets clients shape responses but needs batching (DataLoader) to avoid N+1; tRPC gives end-to-end types in a TypeScript monorepo.

**Connects to:** practice Q12–Q15; bank Q39–56.

## Part 5 — Data access, configuration and security

The same rules you follow in Spring apply in Node, but nothing enforces them by default: pool your database connections, validate config at start-up, parameterise every query, and treat every input as hostile.

### Talking to a database

| Option | Style | Spring equivalent |
| --- | --- | --- |
| `pg`, `mysql2` drivers | Raw SQL with parameters | `JdbcTemplate` |
| Drizzle, Kysely | Type-safe SQL query builder | jOOQ |
| Prisma | Schema file → generated typed client, migrations | Spring Data JPA (less magic) |
| TypeORM, MikroORM | Decorator-based entities, unit of work | JPA / Hibernate |
| Mongoose | MongoDB documents with schemas | Spring Data MongoDB |

```js
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

const { rows } = await pool.query(
  'SELECT id, total FROM orders WHERE customer_id = $1 AND status = $2',
  [customerId, 'paid'],        // parameters, never string concatenation
);

// Transactions: one client for the whole unit of work
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amt, from]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amt, to]);
  await client.query('COMMIT');
} catch (e) { await client.query('ROLLBACK'); throw e; }
finally { client.release(); }  // forgetting this leaks the connection and eventually hangs the pool
```

Size the pool against the database’s connection limit times the number of instances, and add PgBouncer or RDS Proxy when many instances or Lambdas share one database.

### Configuration

```js
import { z } from 'zod';
const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
});
export const config = Env.parse(process.env);   // crash at start-up, not at 3 a.m.
```

Locally, `node --env-file=.env server.js` loads a `.env` file without the dotenv package. In production, inject secrets from AWS Secrets Manager or GCP Secret Manager, never commit them.

### Security checklist

| Risk | Defence |
| --- | --- |
| SQL / NoSQL injection | Parameterised queries; validate types (`{ "$gt": "" }` in a Mongo filter is a classic) |
| Broken auth | Short-lived JWTs or server sessions; verify signature, `exp`, `aud`; httpOnly, Secure, SameSite cookies |
| Password storage | `bcrypt`, `argon2` or `crypto.scrypt` — never a plain hash |
| Mass assignment | Validate with a schema and pick allowed fields; never spread `req.body` into a model |
| Prototype pollution | Validate input shape; avoid deep-merging untrusted JSON |
| Missing headers, CORS | `helmet`; explicit CORS allow-list |
| Brute force, abuse | Rate limiting (`express-rate-limit`, or at the gateway) |
| Vulnerable dependencies | Commit the lockfile, `npm audit`, Dependabot or Renovate, minimal dependencies |
| Command injection | `execFile` with an argument array, never `exec` with user input |
| Over-broad permissions | Node’s permission model (`--permission`) restricts file system, child process and worker access |

Supply-chain attacks on npm packages are a real, recurring risk: review new dependencies, pin versions, and run `npm ci` with `--ignore-scripts` where you can.

### N+1 queries, migrations, SSRF and ReDoS

- **N+1:** loading 50 orders then querying each order’s customer is 51 queries. Use a join, `WHERE id = ANY($1)`, or a batching loader.
- **Migrations:** versioned files (Prisma Migrate, Drizzle Kit, Knex, or Flyway as in Spring) run by CI/CD. Keep them backwards-compatible (expand, migrate, contract) so old and new code run side by side during a rolling deploy.
- **SSRF:** if your server fetches URLs users supply (webhooks, image import), an attacker can target internal addresses such as the cloud metadata endpoint. Allow-list hosts and block private IP ranges.
- **ReDoS:** a regex with nested quantifiers like `/(a+)+$/` can take exponential time on crafted input and freeze the event loop. Limit input length and avoid ambiguous patterns.

**Connects to:** practice Q16–Q19; bank Q57–72.

## Part 6 — Errors, logging and graceful shutdown

In one Node process, one unhandled error can take down every in-flight request. So you separate errors you expect and can answer (bad input, not found) from bugs (a `TypeError`), handle the first at the edge, and let the second crash a process that is restarted by Docker, Kubernetes or your platform.

### Operational errors vs programmer errors

|  | Operational | Programmer |
| --- | --- | --- |
| Examples | Invalid input, record not found, downstream timeout, DB connection refused | `undefined is not a function`, wrong argument types, broken invariants |
| Response | Return a 4xx/5xx, retry, fall back | Log it, crash, fix the code |
| Recover in-process? | Yes | No — state may be corrupt |

```js
process.on('unhandledRejection', (reason) => { throw reason; });   // turn into an uncaught exception
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaught exception, shutting down');
  process.exit(1);                                                   // let the orchestrator restart us
});
```

Since Node 15 an unhandled rejection already crashes the process by default; the handlers above just make sure it is logged first.

### Structured logging

```js
import pino from 'pino';
const logger = pino({ level: process.env.LOG_LEVEL ?? 'info', redact: ['req.headers.authorization'] });
logger.info({ orderId, customerId, ms: 42 }, 'order created');   // one JSON object per line
```

- Log JSON to stdout; let the platform (CloudWatch, Cloud Logging, Loki) collect it. Never write log files inside a container.
- Add a request id to every line with `AsyncLocalStorage` (Node’s equivalent of a thread-local / MDC) so you can follow one request.
- Redact tokens, passwords and personal data.
- Pino is far faster than `console.log` in hot paths because it formats asynchronously.
- For traces and metrics, OpenTelemetry’s Node SDK instruments HTTP, Express, `pg` and others automatically (System Design Masterclass 9).

### Graceful shutdown

When Kubernetes or ECS stops a container it sends `SIGTERM`, waits a grace period (30 s by default in Kubernetes), then sends `SIGKILL`.

```js
const server = app.listen(config.PORT);
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return; shuttingDown = true;
  logger.info({ signal }, 'shutting down');
  setTimeout(() => process.exit(1), 25_000).unref(); // hard stop before SIGKILL
  const closed = new Promise(r => server.close(r)); // stop accepting; resolves when in-flight requests finish
  server.closeIdleConnections();                    // drop idle keep-alive sockets
  await closed;
  await pool.end();              // close the database pool
  await queueConsumer.stop();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

Also make the readiness probe fail as soon as shutdown starts, so the load balancer stops sending new traffic. Run Node as PID 1 carefully: use `node` directly in `CMD` (not `npm start`, which may not forward signals) or add `--init` / `tini`.

### Timeouts and circuit breakers

Every outbound call needs a timeout: `fetch(url, { signal: AbortSignal.timeout(2000) })`, client-level timeouts for the DB and Redis, and an overall request deadline. A circuit breaker (for example the `opossum` library) stops calling a dependency that keeps failing, returns a fallback immediately, and probes again later — the same idea as Resilience4j in Spring (System Design Masterclass 8).

**Connects to:** practice Q20–Q22; bank Q73–84.

## Part 7 — Scaling Node: CPU work, workers, clustering and caching

One Node process uses one CPU core for JavaScript. You scale I/O-bound work by running more processes (horizontally, behind a load balancer) and you keep CPU-bound work off the event loop with worker threads or a separate service.

### Pick the right tool

| Need | Tool | Notes |
| --- | --- | --- |
| CPU-heavy task inside a request (image resize, PDF, big parse) | `worker_threads` via a pool (Piscina) | Separate V8 isolate; share memory only via `SharedArrayBuffer`; pass data by message |
| Use all cores on one VM | `node:cluster` or PM2 cluster mode | Forks processes sharing one port; no shared memory |
| Use all cores in containers | One process per container, more replicas | Preferred: let Kubernetes / ECS do the scaling |
| Long or bursty background jobs | A queue (BullMQ on Redis, SQS, Pub/Sub) + worker service | Request returns 202; workers scale separately |
| Run another program | `child_process.execFile` / `spawn` | Separate OS process |

```js
// main.js
import Piscina from 'piscina';
const pool = new Piscina({ filename: new URL('./resize.js', import.meta.url).href });
app.post('/thumbnails', async (req, res) => {
  const thumb = await pool.run({ path: req.body.path, width: 200 }); // event loop stays free
  res.json(thumb);
});

// resize.js — runs in a worker thread
export default async ({ path, width }) => { /* CPU-heavy work here */ };
```

### Statelessness first

Horizontal scaling only works if any instance can serve any request. Keep sessions in Redis or a signed token, files in S3/GCS, and caches either per-instance (acceptably stale) or shared (Redis). This is the same rule as in the Scaling masterclass.

### Caching in Node

- **In-process** (`lru-cache`, a `Map` with a cap): microsecond reads, but each instance has its own copy and loses it on restart.
- **Shared** (Redis / Valkey with `ioredis`): consistent across instances; network hop per read.
- **HTTP** (`Cache-Control`, `ETag`): let CDNs and browsers avoid the request entirely.
- Watch for stampedes on a cold key: deduplicate in-flight requests by sharing one promise per key.

```js
const inFlight = new Map();
function getProduct(id) {
  if (!inFlight.has(id)) {
    inFlight.set(id, loadProduct(id).finally(() => inFlight.delete(id)));
  }
  return inFlight.get(id);   // 100 concurrent callers → 1 database query
}
```

### Diagnosing a slow or leaking service

- Event loop delay (`monitorEventLoopDelay`) above \~100 ms means something is blocking.
- CPU profile: `node --cpu-prof`, or Clinic.js flame graphs.
- Memory: heap snapshots via `node --inspect` + Chrome DevTools; rising heap after GC = a leak (Part 2’s listener warning, unbounded caches).
- Set the heap limit to fit the container: `--max-old-space-size` (in MB) below the memory limit, leaving room for buffers.

**Interview trap:** “Your Node API’s latency spikes for all users whenever one user uploads a large CSV. Why?” — the CSV is parsed synchronously on the event loop, which blocks every other request. Stream it, move parsing to a worker thread, or hand it to a background job.

**Connects to:** practice Q23–Q26; bank Q85–98.

## Part 8 — Testing and the built-in toolchain

Modern Node ships much of what used to need packages: a test runner, a watch mode, `.env` loading and TypeScript type stripping. You still pick a few tools, but a small service can run with very few dev dependencies.

### Built in to current Node

| Need | Built-in | Used to need |
| --- | --- | --- |
| Test runner, mocks, coverage | `node --test`, `node:test`, `node:assert`, `--experimental-test-coverage` | Jest / Mocha + nyc |
| Restart on change | `node --watch server.js` | nodemon |
| Load `.env` | `node --env-file=.env` | dotenv |
| Run TypeScript | `node server.ts` (types stripped, not checked) | ts-node, tsx |
| HTTP client | global `fetch` (Undici) | axios, node-fetch |
| Argument parsing, coloured output | `util.parseArgs`, `util.styleText` | yargs, chalk |
| SQLite | `node:sqlite` | better-sqlite3 |

Type stripping only removes types; it doesn’t check them. Run `tsc --noEmit` in CI, and avoid TypeScript features that need code generation (enums, namespaces) or enable the transform flag.

### The test pyramid for a Node API

```js
import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

describe('POST /orders', () => {
  test('rejects an empty order with 400', async () => {
    const res = await request(app).post('/orders').send({ customerId: crypto.randomUUID(), items: [] });
    assert.equal(res.status, 400);
  });

  test('creates an order', async () => {
    mock.method(orderService, 'create', async () => ({ id: 'o1' }));
    const res = await request(app).post('/orders').set('Authorization', `Bearer ${token}`).send(validOrder);
    assert.equal(res.status, 201);
  });
});
```

| Level | What | Tools |
| --- | --- | --- |
| Unit | Services and pure functions with fakes | `node:test` or Vitest |
| Integration | Routes through to a real database | Supertest + Testcontainers (real Postgres in Docker) |
| Contract | API matches its OpenAPI spec or consumer contracts | Pact, schema validation |
| End-to-end | Deployed stack | Playwright, k6 for load |

Testcontainers works in Node the same way as in Java, so your Spring integration-testing habits carry over. Export the Express `app` separately from `app.listen()` so tests can import it without opening a port.

### Linting and formatting

ESLint (flat config) with `typescript-eslint`, plus Prettier or Biome. Add `eslint-plugin-n` for Node-specific rules and the `no-floating-promises` rule from typescript-eslint, which catches forgotten `await`s — one of the most common Node bugs.

### Load, contract and time-based tests

- **Load:** k6 or autocannon with realistic scenarios; watch p95/p99 latency, error rate, event loop delay and DB pool usage.
- **Contract:** Pact or OpenAPI schema checks catch breaking API changes between services before deploy.
- **Time:** `mock.timers.enable()` in `node:test` (or `vi.useFakeTimers()`) to test retries, TTLs and schedules without waiting.

**Connects to:** practice Q27–Q28; bank Q99–108.

## Part 9 — Running Node in production

A production Node service is a small container image running one `node` process, configured by environment variables, exposing health checks, logging JSON to stdout, and shutting down cleanly on `SIGTERM`. The Docker, Kubernetes, AWS and GCP masterclasses build on exactly this shape.

### A production Dockerfile

```dockerfile
# syntax=docker/dockerfile:1
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev                 # production dependencies only, from the lockfile

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build                     # e.g. tsc → dist/

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node                             # never run as root
EXPOSE 3000
CMD ["node", "dist/server.js"]       # exec form: node receives SIGTERM
```

### Production checklist

| Area | Do this |
| --- | --- |
| Runtime | Current LTS, pinned (`node:26-alpine` or a digest); `NODE_ENV=production` |
| Health | `/healthz` (liveness: process is up) and `/readyz` (readiness: DB reachable, not shutting down) |
| Config | Validated env vars; secrets from a secret manager |
| Logs and traces | Pino JSON to stdout; OpenTelemetry for traces and metrics |
| Shutdown | `SIGTERM` handler, readiness fails first, connections drained (Part 6) |
| Memory | `--max-old-space-size` below the container limit |
| Security | Non-root user, minimal image, `npm audit` in CI, dependency updates automated |
| Scaling | Stateless; horizontal replicas; CPU work in workers or queues (Part 7) |
| Reverse proxy | TLS and compression at the load balancer; set `app.set('trust proxy', 1)` so client IPs are correct |

### Where to run it

| Option | Good for | Watch out for |
| --- | --- | --- |
| AWS Lambda / Cloud Run functions | Spiky, low-traffic APIs, event handlers | Cold starts; DB connections per instance (use RDS Proxy) |
| Cloud Run / ECS on Fargate (including ECS Express Mode) | Containerised APIs without managing servers | Concurrency settings; minimum instances to avoid cold starts |
| Kubernetes (EKS / GKE) | Many services, platform team | Operational overhead |
| A single VM + PM2 | Side projects, tiny budgets | Patching, no self-healing |

The AWS and GCP masterclasses compare the cheapest ways to run exactly this container.

### Deploys, alerts and upgrades

- **Zero downtime:** rolling or blue-green deploys gated on readiness, graceful shutdown, and backwards-compatible migrations.
- **Lambda and databases:** create clients outside the handler so warm invocations reuse them, keep pools tiny, and put RDS Proxy (or a serverless driver) in front of Postgres.
- **Alerts:** error rate, p95/p99 latency, event loop delay, heap usage, restarts and DB pool saturation — symptoms users feel first.
- **Major upgrades:** read the release notes for removed APIs, run the test suite on the new version in CI, update native modules, and canary the deploy.

**Connects to:** practice Q29–Q30; bank Q109–118.

## Part 10 — Authentication, real-time and messaging

Most Node services authenticate users, push updates to browsers, and hand slow work to queues. These are the three areas full-stack interviews probe after the basics, and each has a standard safe pattern.

### Sessions vs tokens

|  | Server sessions | JWT access tokens |
| --- | --- | --- |
| Stored | Session data in Redis/DB; browser holds an id in a cookie | Signed claims in the token itself |
| Revocation | Delete the session | Hard until expiry; keep tokens short-lived |
| Scaling | Shared session store | Stateless verification |
| Typical use | Web apps on one domain | APIs, mobile apps, service-to-service |

```js
import { jwtVerify, createRemoteJWKSet } from 'jose';
const jwks = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`));

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return res.status(401).end();
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: ISSUER, audience: 'orders-api' });
    req.user = { id: payload.sub, roles: payload.roles ?? [] };
    next();
  } catch { res.status(401).end(); }
}
export const requireRole = (role) => (req, res, next) =>
  req.user.roles.includes(role) ? next() : res.status(403).end();
```

- Verify signature, algorithm, `exp`, issuer and audience; never accept `alg: none` or let the token choose its key.
- Short-lived access tokens (minutes) plus rotating refresh tokens in an httpOnly cookie.
- For user login, delegate to an identity provider (Cognito, Auth0, Entra ID, Keycloak) with OAuth 2.0 authorisation code + PKCE and OpenID Connect, rather than building password flows yourself.
- Authorisation is separate: check role and resource ownership (`order.customerId === req.user.id`) on every request.

### Real-time: WebSockets and SSE

```js
// Server-Sent Events: one-way stream over plain HTTP
app.get('/events', (req, res) => {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
  const send = (evt) => res.write(`data: ${JSON.stringify(evt)}\n\n`);
  bus.on('order-updated', send);
  req.on('close', () => bus.off('order-updated', send));   // avoid the listener leak from Part 2
});
```

- **SSE** suits dashboards and notifications: server-to-client, auto-reconnect, works through most proxies.
- **WebSockets** (`ws`, Socket.IO) suit chat, collaboration and games: two-way, one long-lived connection.
- **Scaling:** each connection is pinned to one instance, so publish events through Redis pub/sub (or NATS) to every instance, and use sticky sessions where the protocol needs them.
- **Auth:** validate a cookie or short-lived token in the upgrade handshake, and authorise each channel subscription.

### Queues and messaging

| Tool | Model | Good for |
| --- | --- | --- |
| BullMQ (Redis) | Job queue with retries, delays, schedules | Background jobs inside one system |
| Amazon SQS / Google Pub/Sub | Managed queue / pub-sub | Decoupling services on a cloud |
| Kafka | Durable, ordered, replayable log | Event streams, analytics, many consumers |
| RabbitMQ | Broker with routing | Complex routing patterns |

Rules that apply to all of them:

- Delivery is **at least once**, so consumers must be **idempotent** (record processed message ids, or use upserts).
- Retry with backoff, then send to a **dead-letter queue** for inspection and replay.
- Use the **outbox pattern** to publish events reliably: write the event row in the same database transaction as the change, and let a relay publish it.
- Return `202 Accepted` with a job id for long tasks, and let the client poll or subscribe for completion.

### Node in a microservice estate

Node often appears as a **backend for frontend** (BFF): a thin service that aggregates Java or other services and shapes responses for one front end. Service-to-service calls use HTTP or gRPC over platform DNS (Kubernetes Services, Cloud Map) with timeouts, retries, circuit breakers (Part 6) and OpenTelemetry tracing.

**Connects to:** bank Q119–134.

## Part 11 — Coding challenges with worked solutions

Node live rounds ask for a small API, a piece of middleware, or a streaming or concurrency utility. Write each yourself first; these are compact references.

### Bare node:http and a CRUD router (Parts 2, 4)

```js
import { createServer } from 'node:http';
createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  res.writeHead(404).end();
}).listen(3000);
```

```js
const Todo = z.object({ title: z.string().min(1), done: z.boolean().default(false) });
const todos = new Map();
const router = express.Router();
router.get('/', (req, res) => res.json([...todos.values()]));
router.post('/', (req, res) => {
  const t = { id: crypto.randomUUID(), ...Todo.parse(req.body) };
  todos.set(t.id, t); res.status(201).location(`/todos/${t.id}`).json(t);
});
router.patch('/:id', (req, res) => {
  const t = todos.get(req.params.id); if (!t) return res.status(404).end();
  Object.assign(t, Todo.partial().parse(req.body)); res.json(t);
});
router.delete('/:id', (req, res) => res.status(todos.delete(req.params.id) ? 204 : 404).end());
```

### Middleware: request logging and rate limiting (Parts 4, 6)

```js
export const als = new AsyncLocalStorage();
export function requestLogger(req, res, next) {
  const id = req.get('x-request-id') ?? crypto.randomUUID();
  const start = performance.now();
  res.on('finish', () => logger.info({ id, method: req.method, url: req.originalUrl, status: res.statusCode, ms: Math.round(performance.now() - start) }));
  als.run({ id }, next);
}

export function rateLimit({ limit = 100, windowMs = 60_000 } = {}) {
  const hits = new Map();                         // per instance only: use Redis in production
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) { hits.set(key, { start: now, count: 1 }); return next(); }
    if (++entry.count > limit) return res.set('Retry-After', Math.ceil((entry.start + windowMs - now) / 1000)).status(429).end();
    next();
  };
}
```

The JWT middleware is in Part 10.

### Streams: sum a CSV column, gzip a file (Part 3)

```js
let total = 0;
const lines = readline.createInterface({ input: createReadStream('sales.csv') });
let header = true;
for await (const line of lines) {
  if (header) { header = false; continue; }
  total += Number(line.split(',')[3]);
}
await pipeline(createReadStream('app.log'), createGzip(), createWriteStream('app.log.gz'));
```

### Concurrency, retry and promisify (Parts 5, 7)

```js
import { promisify } from 'node:util';
const sleep = promisify(setTimeout);                  // or node:timers/promises

async function fetchWithRetry(url, { attempts = 4, baseMs = 200 } = {}) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) }).catch(e => e);
    const retryable = res instanceof Error || res.status === 429 || res.status >= 500;
    if (!retryable) return res;
    if (i === attempts - 1) throw res instanceof Error ? res : new Error(`HTTP ${res.status}`);
    const after = Number(res.headers?.get('retry-after')) * 1000;
    await sleep(after || baseMs * 2 ** i + Math.random() * baseMs);
  }
}
```

For “100 URLs, 5 at a time”, reuse the `pool` function from Part 11 of the JavaScript masterclass, or `p-limit`.

### Worker thread and SSE (Parts 7, 10)

```js
// main.js
const run = (data) => new Promise((resolve, reject) => {
  const w = new Worker(new URL('./hash.js', import.meta.url), { workerData: data });
  w.once('message', resolve); w.once('error', reject);
});
// hash.js
import { workerData, parentPort } from 'node:worker_threads';
parentPort.postMessage(expensiveHash(workerData));
```

The SSE endpoint is in Part 10; graceful shutdown in Part 6.

### Idempotency keys and a read-through cache (Parts 4, 7)

```js
app.post('/payments', async (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ message: 'Idempotency-Key required' });
  const saved = await redis.get(`idem:${key}`);
  if (saved) return res.status(200).json(JSON.parse(saved));      // replay the original result
  const locked = await redis.set(`idem-lock:${key}`, '1', 'NX', 'EX', 30);
  if (!locked) return res.status(409).json({ message: 'Request in progress' });
  const payment = await payments.charge(req.body);
  await redis.set(`idem:${key}`, JSON.stringify(payment), 'EX', 86_400);
  res.status(201).json(payment);
});

const inFlight = new Map();
async function cached(key, load, ttl = 60) {
  const hit = await redis.get(key); if (hit) return JSON.parse(hit);
  if (!inFlight.has(key)) inFlight.set(key, (async () => {
    const value = await load();
    await redis.set(key, JSON.stringify(value), 'EX', ttl + Math.floor(Math.random() * 10)); // jitter
    return value;
  })().finally(() => inFlight.delete(key)));
  return inFlight.get(key);
}
```

A production idempotency store should also reject a reused key with a different request body.

### An in-memory job queue (Part 10)

Keep pending jobs in an array, run them through a pool with a concurrency limit, increment an attempt counter on failure and re-queue with backoff, and move a job to a dead-letter list after N attempts. Then explain why production uses BullMQ or SQS: persistence across restarts and multiple workers.

**Connects to:** bank Q135–150.

## Interview playbook

Node interviews for full-stack roles probe three things: whether you understand the event loop well enough to avoid blocking it, whether you can build a clean, secure API, and whether you can run it in production. Your Spring background is an asset — compare the two models precisely instead of claiming one is better.

- **“Node vs Spring Boot?”** Node: one event loop, superb for I/O-heavy APIs and BFFs, one language with the React front end. Spring: mature ecosystem, strong typing, better for CPU-heavy or transaction-heavy domains; virtual threads narrowed the concurrency gap.
- **Live coding:** a REST endpoint with validation and error handling, a rate limiter, a promise pool with limited concurrency, an LRU cache, or reading a big file line by line.
- **Debugging scenarios:** memory growth (leaks, unbounded caches, ignored backpressure), latency spikes (blocking code), hanging requests (unreleased DB clients, middleware without `next()`).
- **Your own story:** describe a Node service you actually built or operated, its scale and one incident. Use only real experience.

## Practice questions

- Q1. What are V8 and libuv, and what does each do?

  V8 compiles and runs JavaScript; libuv provides the event loop, thread pool and cross-platform async I/O. (Part 1)
- Q2. Name the event loop phases.

  Timers, pending callbacks, poll, check (setImmediate), close callbacks; nextTick and promise microtasks run after each callback. (Part 1)
- Q3. process.nextTick vs setImmediate vs setTimeout(0)?

  nextTick runs before promise microtasks, right after the current operation; setImmediate in the check phase; setTimeout in timers. Inside I/O callbacks, setImmediate beats setTimeout. (Part 1)
- Q4. What uses the libuv thread pool?

  fs operations, dns.lookup, some crypto (pbkdf2, scrypt), zlib. Default 4 threads; network sockets use OS async I/O instead. (Part 1)
- Q5. What blocks the event loop and how do you detect it?

  CPU loops, \*Sync APIs, huge JSON, ReDoS. Detect with monitorEventLoopDelay, CPU profiles, latency spikes across all routes. (Part 1)
- Q6. Why use fs/promises and the node: prefix?

  Non-blocking, await-friendly file I/O; node: makes built-ins unambiguous and un-hijackable by npm names. (Part 2)
- Q7. What happens when an EventEmitter emits 'error' with no listener?

  It throws, which usually crashes the process. (Part 2)
- Q8. What is a Buffer?

  A fixed-size byte array (Uint8Array subclass) for binary data; length is in bytes, not characters. (Part 2)
- Q9. What are the four stream types?

  Readable, Writable, Duplex, Transform. (Part 3)
- Q10. What is backpressure?

  Slowing a fast producer when the consumer’s buffer is full: write() returns false, wait for ‘drain’. pipeline() does it for you. (Part 3)
- Q11. pipe() vs pipeline()?

  pipeline forwards errors and destroys all streams on failure; pipe does not, leaking resources. (Part 3)
- Q12. What is middleware, and why does order matter?

  Functions (req, res, next) run in sequence; auth must run before routes, error handlers last. (Part 4)
- Q13. How do you handle errors in Express?

  Throw or call next(err); a 4-argument error middleware maps errors to status codes. Express 5 catches rejected promises. (Part 4)
- Q14. Express vs Fastify vs NestJS?

  Express: minimal and familiar. Fastify: fast, schema-based. NestJS: Spring-like DI and modules for large teams. (Part 4)
- Q15. How do you validate request bodies?

  A schema (Zod, JSON Schema/Fastify, class-validator/NestJS) at the edge; reject with 400; never trust req.body. (Part 4)
- Q16. How do you prevent SQL injection in Node?

  Parameterised queries or a query builder/ORM; validate types to block NoSQL operator injection. (Part 5)
- Q17. Why use a connection pool, and how do you size it?

  Connections are expensive; a pool reuses them. Size per instance so instances × pool stays under the DB limit; add a proxy for many instances. (Part 5)
- Q18. How should passwords be stored?

  With a slow salted hash: bcrypt, argon2 or scrypt. Never plain SHA. (Part 5)
- Q19. How do you manage configuration and secrets?

  Env vars validated at start-up; .env locally; secret manager in production; never commit secrets. (Part 5)
- Q20. Operational vs programmer errors?

  Operational: expected failures, handled with responses or retries. Programmer: bugs; log, crash, restart. (Part 6)
- Q21. How do you implement graceful shutdown?

  On SIGTERM: fail readiness, stop accepting, finish in-flight requests, close pools and consumers, exit before the grace period ends. (Part 6)
- Q22. How do you correlate logs for one request?

  Generate a request id and carry it with AsyncLocalStorage into every structured log line; use OpenTelemetry trace ids. (Part 6)
- Q23. Worker threads vs cluster vs child processes?

  Workers: threads for CPU work in one process. Cluster: multiple processes sharing a port. Child processes: run other programs. (Part 7)
- Q24. How do you use all CPU cores in containers?

  One Node process per container and more replicas, scaled by the orchestrator. (Part 7)
- Q25. How do you prevent a cache stampede in Node?

  Share one in-flight promise per key; plus TTL jitter and locks in a shared cache. (Part 7)
- Q26. How do you find a memory leak?

  Compare heap snapshots over time; look for growing arrays, maps, listeners, closures. (Part 7)
- Q27. How do you test an Express API?

  Unit-test services; Supertest against the exported app; Testcontainers for a real database. (Part 8)
- Q28. Does running .ts directly in Node type-check it?

  No — it strips types only. Run tsc --noEmit in CI. (Part 8)
- Q29. What makes a good Node Dockerfile?

  Multi-stage, npm ci from the lockfile, prod deps only, non-root user, exec-form CMD with node, pinned LTS base. (Part 9)
- Q30. Liveness vs readiness probes?

  Liveness: is the process alive (restart if not). Readiness: can it serve traffic now (remove from load balancer if not). (Part 9)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| Model | one JS thread + libuv; I/O in pool or OS |
| Loop order | timers → pending → poll → check → close; nextTick + microtasks after each callback |
| Never on a request path | \*Sync APIs, CPU loops, huge JSON |
| Streams | `pipeline()` always; respect backpressure |
| API | thin routes, services, repositories; schema validation; error middleware |
| Data | pooled, parameterised, transactions on one client, always release |
| Errors | handle operational, crash on programmer errors |
| Shutdown | SIGTERM → unready → drain → close → exit |
| Scale | stateless replicas; workers for CPU; queues for jobs |
| Ops | LTS pinned, JSON logs, health probes, non-root container |
