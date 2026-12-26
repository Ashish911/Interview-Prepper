import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 4,
 * with Questions from its interview bank, Q39–56 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  frameworks: {
    title: 'Choosing a framework',
    items: [
      { id: 'express', name: 'Express 5', detail: 'Minimal, huge ecosystem, most familiar', holds: 'EX', tone: 'blue' },
      { id: 'fastify', name: 'Fastify', detail: 'Fast, schema-first validation', holds: 'FA', tone: 'green' },
      { id: 'nest', name: 'NestJS', detail: 'Spring-like: modules, DI, decorators', holds: 'NE', tone: 'rose' },
      { id: 'hono', name: 'Hono', detail: 'Tiny, web-standard; Node, Bun, edge', holds: 'HO', tone: 'orange' },
    ],
    caption: 'NestJS runs on Express or Fastify and suits large teams or developers coming from Spring.',
  },
  status: {
    title: 'Status codes they check',
    items: [
      { id: '201', name: '201 + Location', detail: 'Created', holds: '2', tone: 'green' },
      { id: '204', name: '204', detail: 'Empty success', holds: '2', tone: 'green' },
      { id: '400', name: '400, 401, 403, 404', detail: 'Validation, unauthenticated, forbidden, missing', holds: '4', tone: 'orange' },
      { id: '409', name: '409, 422', detail: 'Conflict; semantic errors if you separate them', holds: '4', tone: 'orange' },
      { id: '429', name: '429 + Retry-After', detail: 'Rate limited', holds: '4', tone: 'rose' },
    ],
    caption: 'Plus idempotency keys for POSTs that charge money, and cursor pagination for large tables.',
  },
  nest: {
    title: 'Spring → NestJS',
    items: [
      { id: 'module', name: '@Configuration → @Module', tone: 'blue' },
      { id: 'service', name: '@Service → @Injectable()', detail: 'Constructor injection in both', tone: 'green' },
      { id: 'filter', name: 'Filter chain → Guards', tone: 'violet' },
      { id: 'validation', name: 'Validation → Pipes', detail: 'ValidationPipe', tone: 'orange' },
      { id: 'advice', name: '@ControllerAdvice → Filters', detail: 'Exception filters', tone: 'rose' },
    ],
    caption: 'AOP and HandlerInterceptor map to NestJS interceptors.',
  },
})

const stack = stackVisual({
  middleware: {
    title: 'Middleware order',
    layers: [
      { id: 'log', name: 'Request id, logging', tone: 'paper' },
      { id: 'security', name: 'helmet, CORS', note: 'Security headers, allowed origins', tone: 'violet' },
      { id: 'body', name: 'Body parsing', note: 'With a size cap', tone: 'blue' },
      { id: 'auth', name: 'Rate limit, auth', tone: 'orange' },
      { id: 'routes', name: 'Routes', note: 'Thin controllers', tone: 'green', focus: true },
      { id: 'errors', name: '404, error handler', note: 'Four arguments', tone: 'rose' },
    ],
    caption: 'Each request passes up through the chain. A middleware that neither responds nor calls next() hangs it.',
  },
})

export const nodeHttpApis: TechnicalTopic = {
  kind: 'technical',
  id: 'node-http-apis',
  title: 'Building HTTP APIs',
  summary: 'Frameworks, a layered Express 5 API, middleware order, REST details and NestJS for Spring developers.',
  steps: [
    {
      id: 'frameworks',
      heading: 'Choosing a framework',
      explanation:
        'A Node API is a chain of **middleware** functions that each do one job (parse, authenticate, validate, log) and pass control on, ending in a route handler. Spring’s filter chain and interceptors are the same idea with more ceremony.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'express-api',
      heading: 'An Express 5 API',
      explanation:
        'Cap the body size, validate input with a schema, and keep routes **thin**: services hold business logic and repositories talk to the database, just as in Spring. The error middleware has **four arguments**, maps known errors to status codes, and never leaks stack traces.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const app = express();
app.use(express.json({ limit: '100kb' }));

app.post('/orders', authenticate, async (req, res) => {
  const input = CreateOrder.parse(req.body);   // throws ZodError
  const order = await orderService.create(req.user.id, input);
  res.status(201).location(\`/orders/\${order.id}\`).json(order);
});

app.use((err, req, res, next) => {             // 4 arguments
  if (err instanceof z.ZodError) return res.status(400).json({ errors: err.issues });
  if (err instanceof NotFoundError) return res.status(404).json({ message: err.message });
  req.log?.error(err);
  res.status(500).json({ message: 'Internal error' });
});`,
      },
    },
    {
      id: 'middleware',
      heading: 'Middleware order matters',
      explanation:
        'Typical order: request id and logging → security headers (helmet) → CORS → body parsing → rate limiting → authentication → routes → 404 handler → error handler.',
      callout: { kind: 'watch-out', text: 'A middleware that neither responds nor calls next() hangs the request.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'async-errors',
      heading: 'Async errors: Express 4 and 5',
      explanation:
        'In **Express 4**, an async route handler that throws isn’t caught: the request hangs and an unhandled rejection is logged, or crashes the process. You needed a wrapper.\n\n**Express 5** forwards rejected promises to the error middleware.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// Express 4: wrap every async handler
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
app.get('/orders/:id', wrap(async (req, res) => { /* ... */ }));

// Express 5: a rejected promise reaches the error middleware
app.get('/orders/:id', async (req, res) => { /* ... */ });`,
      },
    },
    {
      id: 'status',
      heading: 'REST details interviewers check',
      explanation:
        'Use the right status codes, take **idempotency keys** for POSTs that charge money or create orders so client retries don’t duplicate, paginate large tables with a **cursor** rather than an offset, and generate an **OpenAPI** document from your schemas.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'design',
      heading: 'More API design points',
      explanation:
        '**PUT** replaces a resource, **PATCH** changes part of it. GET, PUT and DELETE are idempotent; POST is not. Put `/v1` in the path, and prefer additive changes.\n\nStream uploads with size limits, or hand the client a **pre-signed** S3 or GCS URL so large files never pass through Node. Rate limit in Redis when there are several instances, and respond 429 with `Retry-After`.',
      callout: { kind: 'key-idea', text: 'GraphQL lets clients shape responses but needs DataLoader batching to avoid N+1; tRPC gives end-to-end types in a TypeScript monorepo.' },
      illustration: {
        kind: 'code',
        language: 'http',
        source: `POST /v1/payments
Idempotency-Key: 7f3c2a90-1b4e-4c1d-9a51-6c0e2f8b7d13
Content-Type: application/json

{ "orderId": "o-42", "amountCents": 1999 }

# A retry with the same key returns the first result`,
      },
    },
    {
      id: 'nest',
      heading: 'NestJS for a Spring developer',
      explanation:
        'NestJS maps almost one to one onto Spring: modules for configuration, `@Injectable()` providers with constructor injection, `@Controller()` with `@Get()`, guards for security, pipes for validation, interceptors for AOP and exception filters for `@ControllerAdvice`.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-http-fastify',
      prompt: 'Which framework is schema-first, validating and serialising with JSON Schema?',
      options: ['Express 5', 'Koa', 'Fastify', 'Hono'],
      answer: 'Fastify',
      explanation: 'Choose it when performance matters or you want validation built in.',
      stepId: 'frameworks',
    },
    {
      id: 'node-http-error-mw',
      prompt: 'How does Express recognise an error-handling middleware?',
      options: ['It takes four arguments: err, req, res, next', 'It is named onError', 'It is registered first', 'It returns a promise'],
      answer: 'It takes four arguments: err, req, res, next',
      explanation: 'Register it last, after the routes and the 404 handler.',
      stepId: 'express-api',
    },
    {
      id: 'node-http-thin',
      prompt: 'Why keep Express route handlers thin?',
      options: ['So the service holding business logic can be tested without HTTP', 'Express limits handler length', 'Thin handlers run on the thread pool', 'To avoid needing middleware'],
      answer: 'So the service holding business logic can be tested without HTTP',
      explanation: 'Routes, services and repositories: the same layers as in Spring.',
      stepId: 'express-api',
    },
    {
      id: 'node-http-hang',
      prompt: 'A middleware neither sends a response nor calls next(). What happens?',
      options: ['The next route runs anyway', 'The request hangs', 'A 500 is sent', 'Express calls next() for it'],
      answer: 'The request hangs',
      explanation: 'Every middleware must respond or pass control on.',
      stepId: 'middleware',
    },
    {
      id: 'node-http-express4',
      prompt: 'In Express 4, an async route handler throws. What happens?',
      options: ['A 400 is sent', 'The rejection isn’t caught: the request hangs and an unhandled rejection is logged or crashes the process', 'The error middleware handles it', 'Express retries the handler'],
      answer: 'The rejection isn’t caught: the request hangs and an unhandled rejection is logged or crashes the process',
      explanation: 'Express 5 forwards rejected promises to the error middleware.',
      stepId: 'async-errors',
    },
    {
      id: 'node-http-201',
      prompt: 'What should a successful create return?',
      options: ['200 with an empty body', '204', '201 with a Location header', '202 always'],
      answer: '201 with a Location header',
      explanation: '204 is for success with no body; 202 is for accepted background work.',
      stepId: 'status',
    },
    {
      id: 'node-http-idempotent',
      prompt: 'Which HTTP method is not idempotent?',
      options: ['GET', 'PUT', 'DELETE', 'POST'],
      answer: 'POST',
      explanation: 'That’s why payments and orders take an Idempotency-Key header.',
      stepId: 'design',
    },
    {
      id: 'node-http-upload',
      prompt: 'How do you keep large uploads from passing through your Node service at all?',
      options: ['Gzip them first', 'Raise the body size limit', 'Use readFileSync', 'Hand the client a pre-signed S3 or GCS URL'],
      answer: 'Hand the client a pre-signed S3 or GCS URL',
      explanation: 'The client uploads straight to storage.',
      stepId: 'design',
    },
    {
      id: 'node-http-guards',
      prompt: 'In NestJS, what plays the role of Spring’s security filter chain?',
      options: ['Interceptors', 'Exception filters', 'Guards', 'Pipes'],
      answer: 'Guards',
      explanation: 'Pipes validate, interceptors are the AOP equivalent, exception filters replace @ControllerAdvice.',
      stepId: 'nest',
    },
  ],
}
