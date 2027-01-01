import type { TechnicalTopic } from '../../../catalogue/types'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 11
 * and the interview playbook, with Questions from its interview bank,
 * Q135–150 (ADR-0001). Nothing here may contradict them; new facts go back
 * into them.
 */

const timeline = timelineVisual({
  'rate-limit': {
    title: 'Fixed window, limit 3',
    ends: ['window opens', '60 s'],
    events: [
      { id: 'r1', at: 0.08, label: '1: allowed', tone: 'green' },
      { id: 'r2', at: 0.2, label: '2: allowed', tone: 'green' },
      { id: 'r3', at: 0.32, label: '3: allowed', tone: 'green' },
      { id: 'r4', at: 0.48, label: '4: 429', detail: 'Retry-After: 31', tone: 'rose' },
      { id: 'r5', at: 0.98, label: 'new window', detail: 'count resets', tone: 'blue' },
    ],
    ranges: [{ id: 'window', from: 0.02, to: 0.98, label: 'one window per IP', tone: 'violet' }],
    caption: 'An in-memory map is per instance only: use Redis in production.',
  },
  retry: {
    title: 'fetchWithRetry',
    ends: ['first try', 'give up'],
    events: [
      { id: 'a1', at: 0.04, label: 'try 1: 503', tone: 'rose' },
      { id: 'a2', at: 0.18, label: 'try 2: 503', detail: '~200 ms later', tone: 'rose' },
      { id: 'a3', at: 0.42, label: 'try 3: 429', detail: '~400 ms later', tone: 'orange' },
      { id: 'a4', at: 0.86, label: 'try 4: 200', detail: 'Retry-After obeyed', tone: 'green' },
    ],
    caption: 'Retry network errors, 429 and 5xx; back off exponentially with jitter, and honour Retry-After.',
  },
})

export const nodeCodingChallenges: TechnicalTopic = {
  kind: 'technical',
  id: 'node-coding-challenges',
  title: 'Node.js Coding Challenges',
  summary: 'A bare server and CRUD router, logging and rate-limit middleware, streams, retry, idempotency.',
  steps: [
    {
      id: 'bare-http',
      heading: 'Bare node:http',
      explanation:
        'Node live rounds ask for a small API, a piece of middleware, or a streaming or concurrency utility. Start from the bottom: `node:http` is the server every framework builds on.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { createServer } from 'node:http';
createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  res.writeHead(404).end();
}).listen(3000);`,
      },
    },
    {
      id: 'crud',
      heading: 'A CRUD router',
      explanation:
        'Validate with a schema, return **201 + Location** on create, use the schema’s `.partial()` for PATCH, and return **204** or **404** on delete.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const Todo = z.object({ title: z.string().min(1), done: z.boolean().default(false) });
const todos = new Map();
const router = express.Router();
router.get('/', (req, res) => res.json([...todos.values()]));
router.post('/', (req, res) => {
  const t = { id: crypto.randomUUID(), ...Todo.parse(req.body) };
  todos.set(t.id, t);
  res.status(201).location(\`/todos/\${t.id}\`).json(t);
});
router.patch('/:id', (req, res) => {
  const t = todos.get(req.params.id); if (!t) return res.status(404).end();
  Object.assign(t, Todo.partial().parse(req.body)); res.json(t);
});
router.delete('/:id', (req, res) =>
  res.status(todos.delete(req.params.id) ? 204 : 404).end());`,
      },
    },
    {
      id: 'logger',
      heading: 'Request-logging middleware',
      explanation:
        'Take the request id from the header or make one, log on the response’s `finish` event with the duration, and run the rest of the chain inside `AsyncLocalStorage` so every log line can find the id.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `export const als = new AsyncLocalStorage();
export function requestLogger(req, res, next) {
  const id = req.get('x-request-id') ?? crypto.randomUUID();
  const start = performance.now();
  res.on('finish', () => logger.info({
    id, method: req.method, url: req.originalUrl,
    status: res.statusCode, ms: Math.round(performance.now() - start),
  }));
  als.run({ id }, next);
}`,
      },
    },
    {
      id: 'rate-limit',
      heading: 'Rate-limiting middleware',
      explanation:
        'A fixed window per IP: start a window on the first request, count requests in it, and answer **429** with `Retry-After` when the count passes the limit.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'rate-limit-code',
      heading: 'The rate limiter in code',
      explanation: 'The map lives in one process, so each instance counts separately. Production limiters keep the count in Redis.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `export function rateLimit({ limit = 100, windowMs = 60_000 } = {}) {
  const hits = new Map();          // per instance only
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 }); return next();
    }
    if (++entry.count > limit) {
      return res.set('Retry-After', Math.ceil((entry.start + windowMs - now) / 1000))
        .status(429).end();
    }
    next();
  };
}`,
      },
    },
    {
      id: 'stream-sum',
      heading: 'Sum a CSV column',
      explanation:
        'Read the file line by line with `readline` and `for await`, skipping the header. Memory stays constant however big the file. Gzip with one `pipeline` call.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `let total = 0, header = true;
const lines = readline.createInterface({ input: createReadStream('sales.csv') });
for await (const line of lines) {
  if (header) { header = false; continue; }
  total += Number(line.split(',')[3]);
}
await pipeline(createReadStream('app.log'), createGzip(), createWriteStream('app.log.gz'));`,
      },
    },
    {
      id: 'retry',
      heading: 'fetch with retry',
      explanation:
        'Each attempt gets its own timeout. Network errors, **429** and **5xx** are retryable; anything else returns. Wait for `Retry-After` when the server sends it, else back off exponentially with jitter, and throw after the last attempt.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'retry-code',
      heading: 'Retry in code',
      explanation: 'For “100 URLs, 5 at a time”, reuse the `pool` from the JavaScript coding challenges, or `p-limit`.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const sleep = promisify(setTimeout);

async function fetchWithRetry(url, { attempts = 4, baseMs = 200 } = {}) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) }).catch(e => e);
    const retryable = res instanceof Error || res.status === 429 || res.status >= 500;
    if (!retryable) return res;
    if (i === attempts - 1) throw res instanceof Error ? res : new Error(\`HTTP \${res.status}\`);
    const after = Number(res.headers?.get('retry-after')) * 1000;
    await sleep(after || baseMs * 2 ** i + Math.random() * baseMs);
  }
}`,
      },
    },
    {
      id: 'idempotency',
      heading: 'Idempotency keys',
      explanation:
        'Require the key, **replay** a saved result, and take a short **lock** with `SET NX` so two concurrent retries can’t both charge. Save the result for a day.\n\nA production store should also reject a reused key with a **different** request body.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `app.post('/payments', async (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ message: 'Idempotency-Key required' });
  const saved = await redis.get(\`idem:\${key}\`);
  if (saved) return res.status(200).json(JSON.parse(saved));   // replay
  const locked = await redis.set(\`idem-lock:\${key}\`, '1', 'NX', 'EX', 30);
  if (!locked) return res.status(409).json({ message: 'Request in progress' });
  const payment = await payments.charge(req.body);
  await redis.set(\`idem:\${key}\`, JSON.stringify(payment), 'EX', 86_400);
  res.status(201).json(payment);
});`,
      },
    },
    {
      id: 'job-queue',
      heading: 'An in-memory job queue',
      explanation:
        'Keep pending jobs in an array, run them through a pool with a concurrency limit, count attempts and re-queue failures with backoff, and move a job to a **dead-letter** list after N attempts.\n\nThen explain why production uses BullMQ or SQS: **persistence** across restarts and **multiple workers**.',
      callout: { kind: 'key-idea', text: 'Node versus Spring: compare the two models precisely instead of claiming one is better.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const queue = [], deadLetters = [];
async function work(job) {
  try { await job.run(); }
  catch (err) {
    job.attempts = (job.attempts ?? 0) + 1;
    if (job.attempts >= 5) return deadLetters.push({ job, err });
    setTimeout(() => queue.push(job), 200 * 2 ** job.attempts);
  }
}`,
      },
    },
  ],
  questions: [
    {
      id: 'node-cc-201',
      prompt: 'In the CRUD router, what does POST return on success?',
      options: ['201 with a Location header and the new item', '202 with a job id', '200 with the list', '204'],
      answer: '201 with a Location header and the new item',
      explanation: 'Delete returns 204, or 404 if the id is unknown.',
      stepId: 'crud',
    },
    {
      id: 'node-cc-finish',
      prompt: 'Why does the request logger log on the response’s finish event?',
      options: ['It is the only event Express emits', 'finish fires before the handler runs', 'To log twice', 'Only then are the status code and duration known'],
      answer: 'Only then are the status code and duration known',
      explanation: 'It measures from the start of the request to the end of the response.',
      stepId: 'logger',
    },
    {
      id: 'node-cc-limit-instances',
      prompt: 'The in-memory rate limiter runs on 4 instances with a limit of 100. Roughly how many requests can one IP make per window?',
      options: ['25', 'Unlimited', 'Up to about 400', '100'],
      answer: 'Up to about 400',
      explanation: 'Each instance counts separately. Keep the count in Redis in production.',
      stepId: 'rate-limit-code',
    },
    {
      id: 'node-cc-429',
      prompt: 'What should a rate-limited response include?',
      options: ['400 with an error message', '429 with a Retry-After header', '503 with no body', '200 with an empty body'],
      answer: '429 with a Retry-After header',
      explanation: 'Retry-After tells the client when the window resets.',
      stepId: 'rate-limit',
    },
    {
      id: 'node-cc-retryable',
      prompt: 'Which response should fetchWithRetry retry?',
      options: ['201', '400', '404', '503'],
      answer: '503',
      explanation: 'Network errors, 429 and 5xx are retryable; client errors aren’t.',
      stepId: 'retry',
    },
    {
      id: 'node-cc-jitter',
      prompt: 'Why add random jitter to the backoff?',
      options: ['To bypass rate limits', 'So many clients don’t retry in lockstep', 'To make tests random', 'Jitter shortens the total wait'],
      answer: 'So many clients don’t retry in lockstep',
      explanation: 'Synchronised retries hit a recovering service all at once.',
      stepId: 'retry-code',
    },
    {
      id: 'node-cc-idem-lock',
      prompt: 'Why does the idempotency handler take a SET NX lock?',
      options: ['To rate limit the client', 'Redis requires it', 'So two concurrent retries with the same key can’t both charge', 'To cache the response'],
      answer: 'So two concurrent retries with the same key can’t both charge',
      explanation: 'The second gets 409 while the first is in progress.',
      stepId: 'idempotency',
    },
    {
      id: 'node-cc-bullmq',
      prompt: 'What does BullMQ or SQS give you that an in-memory job queue can’t?',
      options: ['Persistence across restarts and multiple workers', 'Faster execution', 'No need for retries', 'Synchronous jobs'],
      answer: 'Persistence across restarts and multiple workers',
      explanation: 'An in-memory queue loses everything when the process exits.',
      stepId: 'job-queue',
    },
  ],
}
