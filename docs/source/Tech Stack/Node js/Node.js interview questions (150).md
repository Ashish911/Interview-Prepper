# Node.js interview questions (150)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the Node.js Module (Tech Stack → Node.js), beside `Node.js masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

150 Node.js questions for full-stack and back-end roles, tagged **B**, **I** or **A**, each ending with the [Node.js masterclass](https://claude.ai/artifact/C56QiLi2L99TD4zRaaf12w) part that teaches it. Where a Spring Boot comparison helps, the answer gives one.

| Questions | Topic | Masterclass part |
| --- | --- | --- |
| Q1–16 | Architecture, event loop | Part 1 |
| Q17–28 | Core modules | Part 2 |
| Q29–38 | Streams | Part 3 |
| Q39–56 | HTTP APIs | Part 4 |
| Q57–72 | Data, configuration, security | Part 5 |
| Q73–84 | Errors, logging, shutdown | Part 6 |
| Q85–98 | Scaling, performance | Part 7 |
| Q99–108 | Testing, toolchain | Part 8 |
| Q109–118 | Production | Part 9 |
| Q119–134 | Authentication, real-time, messaging | Part 10 |
| Q135–150 | Coding challenges | Part 11 |

## Architecture and the event loop (Q1–16)

- Q1 · B · What is Node.js?

  A JavaScript runtime built on V8 and libuv, with non-blocking I/O and a standard library for servers and tools. → Part 1
- Q2 · B · What do V8 and libuv each do?

  V8 compiles and runs JavaScript; libuv provides the event loop, thread pool and async I/O across operating systems. → Part 1
- Q3 · B · Why is Node good at I/O-heavy work?

  A waiting request is just a queued callback, not a blocked thread, so one process handles thousands of concurrent connections. → Part 1
- Q4 · B · Why is Node poor at CPU-heavy work by default?

  JavaScript runs on one thread; a long computation blocks every other request until it finishes. → Parts 1, 7
- Q5 · I · Name the event loop phases in order.

  Timers, pending callbacks, poll, check, close callbacks; nextTick and microtasks run between callbacks. → Part 1
- Q6 · I · What happens in the poll phase?

  Completed I/O callbacks run; if nothing is pending, the loop waits there for new I/O or the next timer. → Part 1
- Q7 · I · process.nextTick vs Promise.then vs setImmediate vs setTimeout(0)?

  nextTick queue first, then promise microtasks, both after the current operation; setImmediate in check; setTimeout in timers. → Part 1
- Q8 · I · Inside an I/O callback, which runs first: setImmediate or setTimeout(0)?

  setImmediate, because check follows poll; from the main module the order isn’t guaranteed. → Part 1
- Q9 · A · How can process.nextTick starve the event loop?

  Recursively scheduling nextTick keeps that queue non-empty, so I/O and timers never run. → Part 1
- Q10 · I · What runs on the libuv thread pool?

  File system calls, dns.lookup, some crypto (pbkdf2, scrypt, randomBytes async), zlib. Default 4 threads. → Part 1
- Q11 · A · When would you change UV\_THREADPOOL\_SIZE?

  When heavy concurrent fs or crypto work queues behind 4 threads; raise it at start-up (max 1024) and measure. → Part 1
- Q12 · I · Does network I/O use the thread pool?

  No; sockets use the OS’s async mechanisms (epoll, kqueue, IOCP). → Part 1
- Q13 · I · What blocks the event loop? Give four examples.

  CPU loops, \*Sync APIs on request paths, huge JSON parse/stringify, catastrophic regular expressions. → Part 1
- Q14 · I · How do you measure event loop health?

  perf\_hooks.monitorEventLoopDelay or eventLoopUtilization, plus latency rising on all routes at once. → Parts 1, 7
- Q15 · I · Node's concurrency model vs Spring Boot's?

  Node: one event loop, async I/O. Spring MVC: thread per request (or virtual threads); WebFlux is closer to Node. → Intro, Part 1
- Q16 · B · Which Node version should production use?

  The current LTS (Node 26 since October 2026), pinned in .nvmrc and the Docker base image. → Intro, Part 9

## Core modules (Q17–28)

- Q17 · B · fs vs fs/promises vs \*Sync APIs?

  Callback API, promise API (preferred in app code), and blocking versions for start-up and scripts only. → Part 2
- Q18 · B · Why use path.join instead of string concatenation?

  It handles separators and normalisation across operating systems. → Part 2
- Q19 · B · How do you get the current file's directory in an ES module?

  import.meta.dirname (and import.meta.filename); \_\_dirname exists only in CommonJS. → Part 2
- Q20 · B · What is the node: prefix for?

  Unambiguously importing built-ins (node:fs) so they can’t be confused with npm packages. → Part 2
- Q21 · B · What is process.env, and what type are its values?

  Environment variables; always strings (or undefined), so parse and validate them. → Parts 2, 5
- Q22 · I · process.exit() vs process.exitCode?

  exit() stops immediately, possibly cutting off pending I/O; setting exitCode lets the process finish naturally. → Part 2
- Q23 · B · What is an EventEmitter?

  A class for named events with on/once/emit; the base of streams, servers and sockets. → Part 2
- Q24 · I · Are EventEmitter listeners synchronous?

  Yes; emit calls listeners synchronously in registration order. → Part 2
- Q25 · I · What does the MaxListenersExceededWarning usually mean?

  A listener added repeatedly (often per request) and never removed: a leak. → Parts 2, 7
- Q26 · B · What is a Buffer?

  A fixed-size byte sequence (Uint8Array subclass) for binary data; length counts bytes. → Part 2
- Q27 · I · exec vs execFile vs spawn vs fork?

  exec runs a shell command (injection risk); execFile runs a binary with an args array; spawn streams output; fork starts a Node process with IPC. → Parts 2, 7
- Q28 · I · Which crypto functions matter for web apps?

  randomUUID and randomBytes for ids and tokens, scrypt for passwords, createHmac for signatures, timingSafeEqual for comparisons. → Parts 2, 5

## Streams (Q29–38)

- Q29 · B · Why use streams?

  Process data in chunks with constant memory, start sending output before input finishes, and compose transformations. → Part 3
- Q30 · B · Name the four stream types with examples.

  Readable (file read, request), Writable (file write, response), Duplex (TCP socket), Transform (gzip, parser). → Part 3
- Q31 · I · What is backpressure?

  A slow consumer signalling a fast producer to pause: write() returns false, resume on ‘drain’. → Part 3
- Q32 · I · What is highWaterMark?

  The buffer threshold where a stream signals backpressure (64 KiB default for byte streams in current Node). → Part 3
- Q33 · I · pipe() vs pipeline()?

  pipeline propagates errors and destroys all streams on failure; pipe doesn’t, leaking resources. → Part 3
- Q34 · I · How do you read a large file line by line?

  readline.createInterface over a read stream with for await...of. → Part 3
- Q35 · I · How do you serve a 2 GB file download without running out of memory?

  Stream it with pipeline(createReadStream(path), res), setting headers and handling range requests if needed. → Part 3
- Q36 · I · Write a Transform stream that uppercases text.

  new Transform({ transform(chunk, enc, cb) { cb(null, chunk.toString().toUpperCase()); } }). → Part 3
- Q37 · A · Node streams vs Web Streams?

  Web Streams (ReadableStream) are the browser standard used by fetch; Readable.fromWeb/toWeb convert between them. → Part 3
- Q38 · A · What is object mode?

  Streams that pass JavaScript objects instead of bytes, with highWaterMark counted in objects; used for parsed records. → Part 3

## HTTP APIs (Q39–56)

- Q39 · B · What is middleware in Express?

  A function (req, res, next) that handles part of a request and either responds or calls next(). → Part 4
- Q40 · B · Why does middleware order matter?

  It runs in registration order: parsing and auth must precede routes; 404 and error handlers come last. → Part 4
- Q41 · B · How do you write error-handling middleware?

  A four-argument function (err, req, res, next) registered after routes, mapping errors to status codes. → Part 4
- Q42 · I · How do async errors reach the error handler?

  Express 5 forwards rejected promises automatically; Express 4 needed try/catch with next(err) or a wrapper. → Part 4
- Q43 · I · What causes a request to hang in Express?

  Middleware that neither responds nor calls next, an unawaited error, or a leaked DB connection. → Parts 4, 5
- Q44 · B · Express vs Fastify vs NestJS?

  Express: minimal and familiar. Fastify: fast, JSON-schema validation and serialisation. NestJS: Spring-style modules, DI and decorators. → Part 4
- Q45 · I · How does NestJS map to Spring Boot concepts?

  Modules ≈ configuration, providers ≈ beans with DI, controllers ≈ @RestController, guards ≈ security filters, pipes ≈ validation, interceptors ≈ AOP. → Part 4
- Q46 · B · How do you validate request input?

  A schema at the edge (Zod, JSON Schema, class-validator), returning 400 with details. → Part 4
- Q47 · I · How do you structure a Node API's code?

  Thin routes/controllers, services for business logic, repositories for data access; inject dependencies so services test without HTTP. → Part 4
- Q48 · B · Which status codes do you use for create, validation error, unauthenticated, forbidden, conflict?

  201 (with Location), 400 or 422, 401, 403, 409. → Part 4
- Q49 · I · PUT vs PATCH, and what is idempotency?

  PUT replaces, PATCH partially updates. Idempotent means repeating the request has the same effect (GET, PUT, DELETE); POST needs idempotency keys. → Part 4
- Q50 · I · Offset vs cursor pagination?

  Offset is simple but slow and unstable on large or changing tables; cursors (after=id) are fast and consistent. → Part 4
- Q51 · I · How do you version an API?

  URL (/v1) or header versioning; prefer additive, backwards-compatible changes and deprecate old versions with notice. → Part 4
- Q52 · I · How do you configure CORS correctly?

  An explicit allow-list of origins, credentials only if needed, handle OPTIONS preflight; never reflect any origin with credentials. → Parts 4, 5
- Q53 · I · How do you document an API?

  OpenAPI generated from schemas (Fastify, NestJS, zod-to-openapi), served with Swagger UI. → Part 4
- Q54 · I · How do you handle file uploads?

  Stream multipart bodies (busboy/multer) with size limits, or issue pre-signed URLs so clients upload directly to S3/GCS. → Parts 3, 4
- Q55 · A · REST vs GraphQL vs tRPC for a Node back end?

  REST: simple, cacheable. GraphQL: flexible client queries, needs N+1 care. tRPC: end-to-end types for TypeScript monorepos. → Part 4
- Q56 · A · How do you implement rate limiting?

  Token bucket or sliding window per user/IP, stored in Redis for multiple instances, returning 429 with Retry-After; or at the gateway. → Parts 4, 5

## Data, configuration and security (Q57–72)

- Q57 · B · Driver vs query builder vs ORM in Node?

  pg (raw SQL), Drizzle/Kysely (typed SQL builders), Prisma/TypeORM (ORMs). Trade control against convenience. → Part 5
- Q58 · B · How do you prevent SQL injection?

  Parameterised queries ($1, ?), or a query builder/ORM that parameterises; never concatenate input. → Part 5
- Q59 · I · What is NoSQL injection?

  Passing objects like { “$gt”: “” } into Mongo filters to bypass checks; validate types before querying. → Part 5
- Q60 · I · Why pool database connections and how do you size the pool?

  Connections are expensive; reuse them. Instances × pool size must stay under the database limit; add PgBouncer or RDS Proxy for many instances. → Part 5
- Q61 · I · How do you run a transaction with pg?

  Check out one client, BEGIN, queries, COMMIT or ROLLBACK on error, always release in finally. → Part 5
- Q62 · I · What is the N+1 query problem?

  One query for a list plus one per item; fix with joins, IN queries or batching (DataLoader). → Part 5
- Q63 · I · How do you manage schema migrations?

  Versioned migrations (Prisma Migrate, Drizzle Kit, Knex, Flyway) run in CI/CD before or with the deploy, backwards-compatible. → Part 5
- Q64 · B · How do you manage configuration?

  Environment variables validated at start-up with a schema; .env locally (node --env-file); a secret manager in production. → Part 5
- Q65 · B · How should passwords be stored?

  Slow salted hashes: argon2, bcrypt or scrypt. → Part 5
- Q66 · I · What does helmet do?

  Sets security headers (CSP, HSTS, X-Content-Type-Options, frame protections). → Part 5
- Q67 · I · What is mass assignment?

  Copying req.body straight into a model so attackers set fields like role; pick allowed fields via a schema. → Part 5
- Q68 · A · What is prototype pollution?

  Input like {“**proto**”: {...}} merged into objects changes Object.prototype; validate input and avoid unsafe deep merges. → Part 5
- Q69 · I · How do you defend against supply-chain attacks?

  Lockfiles, npm ci, minimal and reviewed dependencies, automated updates, npm audit, --ignore-scripts where possible. → Part 5
- Q70 · A · What is ReDoS?

  A regular expression with catastrophic backtracking that blocks the event loop on crafted input; avoid nested quantifiers, limit input length. → Parts 1, 5
- Q71 · A · What is the Node permission model?

  --permission restricts file system, child process and worker access unless explicitly allowed. → Part 5
- Q72 · A · What is SSRF and how do you prevent it?

  An attacker makes your server fetch internal URLs (cloud metadata). Allow-list destinations, block private IP ranges, don’t fetch arbitrary user URLs. → Part 5

## Errors, logging and shutdown (Q73–84)

- Q73 · B · Operational vs programmer errors?

  Operational: expected failures (bad input, timeouts) handled with responses or retries. Programmer: bugs; log, crash, restart. → Part 6
- Q74 · I · What happens on an unhandled promise rejection?

  Since Node 15 the process crashes by default after logging; handle rejections and log before exiting. → Part 6
- Q75 · I · Is it safe to keep running after uncaughtException?

  No; state may be corrupt. Log, close what you can, exit, and let the orchestrator restart. → Part 6
- Q76 · B · Why structured (JSON) logging?

  Machines can search, filter and aggregate fields like requestId, userId and latency. → Part 6
- Q77 · I · Why Pino over console.log?

  Fast JSON logging with levels, child loggers and redaction, built for high throughput. → Part 6
- Q78 · I · What is AsyncLocalStorage?

  Context that follows a request through async calls (like MDC/ThreadLocal), used for request ids and tracing. → Part 6
- Q79 · I · What should never be logged?

  Passwords, tokens, full card numbers, secrets and unnecessary personal data; use redaction. → Part 6
- Q80 · I · How does OpenTelemetry help a Node service?

  Auto-instrumented traces and metrics across HTTP, DB and queues, linking a request across services. → Part 6
- Q81 · I · Walk through graceful shutdown.

  On SIGTERM: fail readiness, stop accepting, finish in-flight requests, close DB pools and consumers, exit before the grace period. → Part 6
- Q82 · I · Why can npm start break signal handling in containers?

  npm may not forward SIGTERM to node; run node directly in exec-form CMD, or use an init like tini. → Parts 6, 9
- Q83 · A · How do you implement timeouts for outbound calls?

  AbortSignal.timeout(ms) on fetch, client-level timeouts for DB/Redis, and an overall request deadline. → Part 6
- Q84 · A · What is a circuit breaker and how would you add one in Node?

  Stop calling a failing dependency for a while to fail fast and let it recover; libraries like opossum, plus fallbacks. → Part 6

## Scaling and performance (Q85–98)

- Q85 · B · How do you use all CPU cores?

  Run several processes: containers with more replicas (preferred), or the cluster module / PM2 on one VM. → Part 7
- Q86 · I · worker\_threads vs cluster vs child\_process?

  Threads for CPU work inside one process; cluster for multiple server processes sharing a port; child\_process for other programs. → Part 7
- Q87 · I · How do worker threads share data?

  By message passing (structured clone), transferring ArrayBuffers, or SharedArrayBuffer with Atomics. → Part 7
- Q88 · I · Why use a worker pool like Piscina?

  Creating threads is costly; a pool reuses a fixed number and queues tasks. → Part 7
- Q89 · I · When should work go to a queue instead of a worker thread?

  When it’s slow, retryable, bursty or doesn’t need to finish within the request: return 202 and process with a separate worker service. → Parts 7, 10
- Q90 · B · Why must a horizontally scaled service be stateless?

  Any instance may handle any request; sessions, files and caches must live in shared stores. → Part 7
- Q91 · I · In-process cache vs Redis?

  In-process: fastest, per-instance, lost on restart. Redis: shared and consistent, a network hop away. → Part 7
- Q92 · I · How do you prevent a cache stampede?

  Share one in-flight promise per key, add TTL jitter, and lock or serve stale while refreshing. → Part 7
- Q93 · I · How do you profile CPU in Node?

  node --cpu-prof or --inspect with Chrome DevTools, or Clinic.js flame graphs. → Part 7
- Q94 · I · How do you find a memory leak in production?

  Watch heap growth after GC, take heap snapshots (or --heapsnapshot-signal), compare retained objects. → Part 7
- Q95 · I · What does --max-old-space-size do?

  Sets V8’s old-generation heap limit in MB; set it below the container memory limit. → Parts 7, 9
- Q96 · A · How do HTTP keep-alive and connection reuse affect performance?

  Reusing sockets avoids TCP/TLS handshakes; Node’s fetch (Undici) pools connections; tune keepAliveTimeout behind load balancers. → Part 7
- Q97 · A · Your p99 latency spikes every few minutes. What do you check?

  GC pauses, event loop blocking (cron jobs, big JSON), DB pool exhaustion, cold caches, downstream timeouts. → Part 7
- Q98 · A · How do you limit concurrency of outbound calls?

  A promise pool or semaphore (p-limit), plus HTTP agent connection limits. → Parts 7, 11

## Testing and toolchain (Q99–108)

- Q99 · B · What does Node ship for testing?

  node:test (describe/test, mocks, snapshots) and node:assert, run with node --test. → Part 8
- Q100 · B · How do you test an Express endpoint?

  Export the app separately from listen(), then use Supertest to send requests and assert responses. → Part 8
- Q101 · I · How do you run integration tests against a real database?

  Testcontainers starts Postgres in Docker per test run; run migrations, test, tear down. → Part 8
- Q102 · I · How do you mock a dependency in Node tests?

  Inject it and pass a fake, or mock.method / vi.mock; for HTTP, nock or MSW. → Part 8
- Q103 · I · Does running a .ts file with Node check types?

  No, it strips them; run tsc --noEmit in CI. → Part 8
- Q104 · B · What replaced nodemon and dotenv?

  node --watch and node --env-file. → Part 8
- Q105 · I · Which lint rule catches forgotten awaits?

  @typescript-eslint/no-floating-promises. → Part 8
- Q106 · I · How would you load-test an API?

  k6 or autocannon with realistic scenarios, watching latency percentiles, errors and resource use. → Part 8
- Q107 · A · What is contract testing?

  Verifying a provider meets consumers’ expectations (Pact) or an OpenAPI schema, catching breaking API changes before deploy. → Part 8
- Q108 · A · How do you test time-dependent code?

  Fake timers (mock.timers or vi.useFakeTimers) or inject a clock. → Part 8

## Production (Q109–118)

- Q109 · B · What makes a good Node Dockerfile?

  Multi-stage, npm ci from the lockfile, production deps only, non-root user, exec-form CMD \[“node”, ...\], pinned LTS base. → Part 9
- Q110 · B · Liveness vs readiness endpoints?

  Liveness: the process is alive (restart if not). Readiness: it can take traffic now (dependencies ok, not shutting down). → Part 9
- Q111 · I · What does NODE\_ENV=production change?

  Frameworks enable caching and quieter errors; npm skips devDependencies with some commands. It’s a convention, not a security setting. → Part 9
- Q112 · I · Why set trust proxy behind a load balancer?

  So req.ip and req.protocol come from X-Forwarded-\* headers, needed for rate limiting and secure cookies. → Part 9
- Q113 · I · Lambda vs containers for a Node API?

  Lambda: per-request cost, scales to zero, cold starts, connection limits. Containers: steady cost, long-lived connections, more control. → Part 9
- Q114 · I · How do you handle DB connections from Lambda?

  Create the client outside the handler for reuse, keep pools small, use RDS Proxy or a serverless driver. → Parts 5, 9
- Q115 · I · How do you do zero-downtime deploys?

  Rolling or blue-green deploys with readiness checks, graceful shutdown, backwards-compatible DB migrations. → Parts 6, 9
- Q116 · I · What metrics do you alert on for a Node API?

  Error rate, latency percentiles, throughput, event loop delay, heap usage, restarts, DB pool saturation. → Parts 6, 9
- Q117 · A · PM2 on a VM vs Kubernetes?

  PM2: simple process management on one box. Kubernetes: scheduling, self-healing and scaling across nodes at higher complexity. → Part 9
- Q118 · A · How do you upgrade Node major versions safely?

  Read the release notes for removals, run tests and CITGM-like checks on the new version in CI, upgrade dependencies, canary deploy. → Part 9

## Authentication, real-time and messaging (Q119–134)

- Q119 · B · Sessions vs JWTs?

  Sessions: server-stored state referenced by a cookie, easy to revoke. JWTs: signed self-contained tokens, stateless but hard to revoke before expiry. → Part 10
- Q120 · I · What must you verify on a JWT?

  Signature with the expected algorithm and key, exp/nbf, issuer and audience; never trust the alg header blindly. → Part 10
- Q121 · I · Access tokens vs refresh tokens?

  Short-lived access tokens for API calls; long-lived, rotated refresh tokens (stored safely, httpOnly) to obtain new ones. → Part 10
- Q122 · I · What is OAuth 2.0 / OpenID Connect?

  OAuth delegates authorisation; OIDC adds identity. Web apps use the authorisation code flow with PKCE via a provider (Cognito, Auth0, Entra ID). → Part 10
- Q123 · I · Authentication vs authorisation in an API?

  Authentication establishes who the caller is (middleware); authorisation checks what they may do (role/ownership checks per route or resource). → Part 10
- Q124 · I · How do you store sessions with multiple instances?

  In a shared store such as Redis, or use signed stateless tokens. → Parts 7, 10
- Q125 · B · WebSockets vs Server-Sent Events?

  WebSockets: full duplex over one connection. SSE: server-to-client stream over HTTP with automatic reconnect. → Part 10
- Q126 · I · How do you scale WebSockets across instances?

  Sticky sessions at the load balancer plus a pub/sub backplane (Redis, NATS) so messages reach clients on any instance. → Part 10
- Q127 · I · How do you authenticate a WebSocket connection?

  Validate a cookie or short-lived token during the upgrade handshake; re-check permissions per subscription. → Part 10
- Q128 · B · Why use a message queue?

  Decouple services, absorb bursts, retry failed work and process it asynchronously. → Part 10
- Q129 · I · BullMQ vs SQS vs Kafka?

  BullMQ: Redis-backed jobs with retries and scheduling. SQS: managed queue. Kafka: durable ordered log for streams and replay. → Part 10
- Q130 · I · What is at-least-once delivery and how do consumers cope?

  Messages can be delivered more than once; make consumers idempotent (dedupe by message id). → Part 10
- Q131 · I · What is a dead-letter queue?

  Where messages go after repeated failures, so they don’t block the queue and can be inspected and replayed. → Part 10
- Q132 · A · What is the outbox pattern?

  Write the event to an outbox table in the same DB transaction as the change; a relay publishes it, so data and events never diverge. → Part 10
- Q133 · A · How do Node microservices find and call each other?

  HTTP or gRPC via platform DNS (Kubernetes Services, Cloud Map), with timeouts, retries, circuit breakers and tracing. → Parts 6, 10
- Q134 · A · What is a BFF (backend for frontend)?

  A Node layer tailored to one client that aggregates downstream services and shapes responses; a common Node role beside Java services. → Part 10

## Coding challenges (Q135–150)

Write these without looking, then compare with Part 11 of the masterclass.

- Q135 · B · Build a minimal HTTP server with node:http that returns JSON.

  createServer((req, res) => { res.writeHead(200, {‘content-type’: ‘application/json’}); res.end(JSON.stringify(...)); }).listen(port). → Part 11
- Q136 · B · Build a CRUD REST API for todos in Express with validation.

  Router with GET/POST/PATCH/DELETE, Zod schemas, correct status codes, error middleware, an in-memory or DB repository. → Part 11
- Q137 · I · Write request-logging middleware with timing and a request id.

  Generate an id, record start time, log on res ‘finish’ with status and duration, store the id in AsyncLocalStorage. → Part 11
- Q138 · I · Write an in-memory rate limiter middleware.

  Fixed or sliding window per key in a Map, 429 with Retry-After when exceeded; explain why Redis is needed for many instances. → Part 11
- Q139 · I · Write auth middleware that verifies a JWT.

  Read the Bearer token, verify with jose/jsonwebtoken (algorithm, issuer, audience, expiry), set req.user, else 401. → Part 11
- Q140 · I · Read a large CSV and sum a column with constant memory.

  readline over createReadStream with for await, parse each line, accumulate. → Part 11
- Q141 · I · Gzip a file with streams.

  await pipeline(createReadStream(src), createGzip(), createWriteStream(dest)). → Part 11
- Q142 · I · Fetch 100 URLs with at most 5 concurrent requests.

  A promise pool (N workers pulling from a shared index) or p-limit; collect results by index. → Part 11
- Q143 · I · Add retry with exponential backoff to a fetch helper.

  Loop attempts, retry only retryable errors (network, 429, 5xx), wait base × 2^n + jitter, honour Retry-After. → Part 11
- Q144 · I · Wrap a callback API in a promise.

  util.promisify, or new Promise((resolve, reject) => fn(args, (err, v) => err ? reject(err) : resolve(v))). → Part 11
- Q145 · A · Implement graceful shutdown for an Express server and a DB pool.

  SIGTERM handler: flag unready, server.close awaited, closeIdleConnections, pool.end, hard-exit timer. → Part 11
- Q146 · A · Build a simple job queue with retries in memory.

  An array or Map of jobs, a worker loop with limited concurrency, attempt counts, backoff, and a dead-letter list. → Part 11
- Q147 · A · Move a CPU-heavy function to a worker thread.

  new Worker(file, { workerData }) and await its ‘message’, or Piscina for a pool. → Part 11
- Q148 · A · Build an SSE endpoint that pushes updates.

  Set text/event-stream headers, keep the response open, write “data: ...\\n\\n” per event, clean up on req ‘close’. → Part 11
- Q149 · A · Implement idempotency keys for a POST /payments endpoint.

  Store key → status/response (Redis or DB with a unique constraint); return the stored response for repeats; reject a different payload with the same key. → Part 11
- Q150 · A · Add a read-through cache with stampede protection.

  Check cache; on miss share one in-flight promise per key, load, store with TTL plus jitter, return. → Part 11
