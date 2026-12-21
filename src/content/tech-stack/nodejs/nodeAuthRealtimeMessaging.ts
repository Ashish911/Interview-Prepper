import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 10,
 * with Questions from its interview bank, Q119–134 (ADR-0001). Nothing here
 * may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'sessions-tokens': {
    title: 'Sessions against JWTs',
    sides: [{ name: 'Sessions', holds: 'ID', tone: 'blue' }, { name: 'JWT tokens', holds: 'JWT', tone: 'violet' }],
    rows: [
      { id: 'stored', label: 'Stored', values: ['Redis or DB; id in cookie', 'Claims in the token'] },
      { id: 'revoke', label: 'Revocation', values: ['Delete the session', 'Hard until expiry'], win: 0 },
      { id: 'scale', label: 'Scaling', values: ['Shared store', 'Stateless check'], win: 1 },
      { id: 'use', label: 'Typical use', values: ['Web apps, one domain', 'APIs, mobile, services'] },
    ],
    caption: 'Keep access tokens short-lived, with rotating refresh tokens in an httpOnly cookie.',
  },
  realtime: {
    title: 'SSE against WebSockets',
    sides: [{ name: 'SSE', holds: 'SSE', tone: 'green' }, { name: 'WebSockets', holds: 'WS', tone: 'orange' }],
    rows: [
      { id: 'direction', label: 'Direction', values: ['Server to client', 'Two-way'] },
      { id: 'transport', label: 'Transport', values: ['Plain HTTP', 'One upgraded conn'] },
      { id: 'reconnect', label: 'Reconnect', values: ['Automatic', 'Yours to build'], win: 0 },
      { id: 'for', label: 'Suits', values: ['Dashboards, alerts', 'Chat, games, collab'] },
    ],
    caption: 'Authenticate in the handshake, and authorise each channel subscription.',
  },
})

const flow = cacheFlowVisual({
  scaling: {
    title: 'Fan-out across instances',
    nodes: [
      { id: 'a', name: 'Instance A', sub: 'user 1 here', tone: 'blue' },
      { id: 'redis', name: 'Redis', sub: 'pub/sub', tone: 'rose' },
      { id: 'b', name: 'Instance B', sub: 'user 2 here', tone: 'blue' },
    ],
    arrows: [
      { from: 'a', to: 'redis', label: 'publish update' },
      { from: 'redis', to: 'b', label: 'deliver to every instance' },
      { from: 'redis', to: 'a', label: 'and back to A', later: true },
    ],
    caption: 'Each connection is pinned to one instance, so events go through Redis pub/sub (or NATS) to all of them.',
  },
  outbox: {
    title: 'The outbox pattern',
    nodes: [
      { id: 'svc', name: 'Service', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'order + outbox', tone: 'green' },
      { id: 'relay', name: 'Relay', tone: 'violet' },
      { id: 'queue', name: 'Queue', tone: 'orange' },
    ],
    arrows: [
      { from: 'svc', to: 'db', label: 'one transaction' },
      { from: 'relay', to: 'db', label: 'read new events', later: true },
      { from: 'relay', to: 'queue', label: 'publish', later: true },
    ],
    caption: 'The change and its event commit together, so an event is never lost or sent for a rolled-back change.',
  },
})

const board = boardVisual({
  queues: {
    title: 'Queues and messaging',
    items: [
      { id: 'bullmq', name: 'BullMQ (Redis)', detail: 'Jobs with retries, delays, schedules', holds: 'BQ', tone: 'rose' },
      { id: 'sqs', name: 'SQS, Pub/Sub', detail: 'Managed: decoupling services on a cloud', holds: 'SQ', tone: 'orange' },
      { id: 'kafka', name: 'Kafka', detail: 'Durable, ordered, replayable log', holds: 'KF', tone: 'violet' },
      { id: 'rabbit', name: 'RabbitMQ', detail: 'A broker with complex routing', holds: 'RB', tone: 'blue' },
    ],
    caption: 'Delivery is at least once, so consumers must be idempotent. Retry with backoff, then dead-letter.',
  },
})

export const nodeAuthRealtimeMessaging: TechnicalTopic = {
  kind: 'technical',
  id: 'node-auth-realtime-messaging',
  title: 'Authentication, Real-Time and Messaging',
  summary: 'Sessions and JWTs, verifying tokens, SSE and WebSockets at scale, queues and the outbox pattern.',
  steps: [
    {
      id: 'sessions-tokens',
      heading: 'Sessions or tokens',
      explanation:
        'A **server session** keeps data in Redis or a database and gives the browser an id in a cookie: easy to revoke, but needs a shared store. A **JWT** carries signed claims itself: stateless to verify, but hard to revoke before it expires.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'verify-jwt',
      heading: 'Verifying a JWT',
      explanation:
        'Verify the **signature, algorithm, `exp`, issuer and audience**; never accept `alg: none` or let the token choose its key. Authorisation is separate: check role and resource ownership on every request.\n\nFor user login, delegate to an identity provider with OAuth 2.0 authorisation code + PKCE and OpenID Connect.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { jwtVerify, createRemoteJWKSet } from 'jose';
const jwks = createRemoteJWKSet(new URL(\`\${ISSUER}/.well-known/jwks.json\`));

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
  req.user.roles.includes(role) ? next() : res.status(403).end();`,
      },
    },
    {
      id: 'realtime',
      heading: 'SSE and WebSockets',
      explanation:
        '**Server-Sent Events** stream server to client over plain HTTP, reconnect automatically and work through most proxies: dashboards and notifications. **WebSockets** (`ws`, Socket.IO) are two-way over one long-lived connection: chat, collaboration and games.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'sse-code',
      heading: 'An SSE endpoint',
      explanation:
        'Keep the response open and write `data:` lines as events happen. Remove the listener when the client disconnects, or you get the EventEmitter leak.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `app.get('/events', (req, res) => {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  });
  const send = (evt) => res.write(\`data: \${JSON.stringify(evt)}\\n\\n\`);
  bus.on('order-updated', send);
  req.on('close', () => bus.off('order-updated', send));
});`,
      },
    },
    {
      id: 'scaling',
      heading: 'Scaling connections',
      explanation:
        'Each connection is **pinned to one instance**, so an event raised on instance A must reach users connected to B. Publish through **Redis pub/sub** (or NATS) to every instance, and use sticky sessions where the protocol needs them.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'queues',
      heading: 'Queues and messaging',
      explanation:
        'Delivery is **at least once**, so consumers must be **idempotent**: record processed message ids, or use upserts. Retry with backoff, then move the message to a **dead-letter queue**. For long tasks, return `202 Accepted` with a job id.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'outbox',
      heading: 'The outbox pattern',
      explanation:
        'To publish events reliably, write the event row **in the same database transaction** as the change, and let a relay publish it.\n\nNode often appears as a **backend for frontend**: a thin service that aggregates other services for one front end, with timeouts, retries, circuit breakers and tracing.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'node-auth-revoke',
      prompt: 'Why are JWT access tokens kept short-lived?',
      options: ['They’re hard to revoke before they expire', 'Signatures weaken over time', 'Browsers delete them', 'They grow with each request'],
      answer: 'They’re hard to revoke before they expire',
      explanation: 'Pair them with rotating refresh tokens in an httpOnly cookie.',
      stepId: 'sessions-tokens',
    },
    {
      id: 'node-auth-verify',
      prompt: 'Which JWT check is unsafe to skip?',
      options: ['Audience and issuer, alongside signature and expiry', 'The token’s length', 'The claim order', 'None: decoding is enough'],
      answer: 'Audience and issuer, alongside signature and expiry',
      explanation: 'Never accept alg: none or let the token choose its key.',
      stepId: 'verify-jwt',
    },
    {
      id: 'node-auth-403',
      prompt: 'A valid user requests another customer’s order. What should the API return?',
      options: ['403: authorisation fails on resource ownership', '401: they aren’t authenticated', '200 with the order', '404 always'],
      answer: '403: authorisation fails on resource ownership',
      explanation: 'Authorisation is separate from authentication: check ownership on every request.',
      stepId: 'verify-jwt',
    },
    {
      id: 'node-auth-sse',
      prompt: 'A live dashboard only needs server-to-client updates. Which fits best?',
      options: ['Server-Sent Events', 'WebSockets', 'Long polling every second', 'gRPC streaming from the browser'],
      answer: 'Server-Sent Events',
      explanation: 'SSE is one-way over plain HTTP, with automatic reconnect.',
      stepId: 'realtime',
    },
    {
      id: 'node-auth-sse-close',
      prompt: 'Why remove the bus listener when an SSE client disconnects?',
      options: ['Otherwise listeners pile up: the EventEmitter leak', 'SSE requires it to reconnect', 'To stop the HTTP server', 'It sends the final event'],
      answer: 'Otherwise listeners pile up: the EventEmitter leak',
      explanation: 'One listener per connection, never removed, triggers the leak warning.',
      stepId: 'sse-code',
    },
    {
      id: 'node-auth-pubsub',
      prompt: 'Users on different instances must see the same chat message. How?',
      options: ['Publish through Redis pub/sub to every instance', 'Store messages in each instance’s memory', 'Use one instance only', 'Increase the WebSocket timeout'],
      answer: 'Publish through Redis pub/sub to every instance',
      explanation: 'Each connection is pinned to one instance.',
      stepId: 'scaling',
    },
    {
      id: 'node-auth-idempotent',
      prompt: 'Why must queue consumers be idempotent?',
      options: ['Delivery is at least once, so a message can arrive twice', 'Queues reorder messages', 'Consumers run in parallel threads', 'It makes them faster'],
      answer: 'Delivery is at least once, so a message can arrive twice',
      explanation: 'Record processed ids, or use upserts.',
      stepId: 'queues',
    },
    {
      id: 'node-auth-outbox',
      prompt: 'What does the outbox pattern guarantee?',
      options: ['The change and its event commit together in one transaction', 'Messages are delivered exactly once', 'Events are encrypted', 'Consumers never fail'],
      answer: 'The change and its event commit together in one transaction',
      explanation: 'A relay then publishes the event row.',
      stepId: 'outbox',
    },
  ],
}
