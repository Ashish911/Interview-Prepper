import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/API Communication/System Design
 * Masterclass 2 — API communication REST, RPC and GraphQL.md, sections "The
 * mental model: how services talk" and "REST in depth" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const alice: FlowNode = { id: 'alice', name: 'Client A', tone: 'violet' }
const bob: FlowNode = { id: 'bob', name: 'Client B', tone: 'violet' }
const api = (holds: string): FlowNode => ({ id: 'api', name: 'API', sub: '/orders/42', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'if-match': {
    title: 'Optimistic concurrency',
    nodes: [alice, api('ETag v8'), bob],
    arrows: [
      { from: 'alice', to: 'api', label: 'PUT, If-Match: v7' },
      { from: 'api', to: 'alice', label: '200: now v8', tone: 'green' },
      { from: 'bob', to: 'api', label: 'PUT, If-Match: v7' },
      { from: 'api', to: 'bob', label: '412 Precondition Failed', tone: 'rose' },
    ],
    caption: 'Client B edited a stale copy, so its update is refused instead of silently overwriting A’s.',
  },
  'sync-cost': {
    title: 'Synchronous chain',
    nodes: [
      { id: 'caller', name: 'Caller', holds: 'waits', tone: 'violet' },
      { id: 'a', name: 'Service A', tone: 'blue' },
      { id: 'b', name: 'Service B', holds: 'slow', tone: 'rose' },
    ],
    arrows: [
      { from: 'caller', to: 'a', label: 'call + timeout' },
      { from: 'a', to: 'b', label: 'call + timeout', tone: 'rose' },
    ],
    caption: 'The caller’s latency and availability are tied to the callee’s. If it needn’t wait, go async.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'three-styles': {
    title: 'Three styles',
    items: [
      { id: 'rest', name: 'REST', detail: 'Resources + HTTP verbs', mark: 'PUBLIC', tone: 'blue', markTone: 'blue' },
      { id: 'rpc', name: 'RPC / gRPC', detail: 'Remote functions', mark: 'INTERNAL', tone: 'green', markTone: 'green' },
      { id: 'graphql', name: 'GraphQL', detail: 'One typed graph, client picks the shape', mark: 'RICH UIS', tone: 'violet', markTone: 'violet' },
    ],
    caption: 'None is best. Each optimises for a different caller.',
  },
  verbs: {
    title: 'Safe to retry?',
    items: [
      { id: 'get', name: 'GET', detail: 'Reads: safe', mark: 'IDEMPOTENT', tone: 'green', markTone: 'green' },
      { id: 'put', name: 'PUT', detail: 'Replaces completely', mark: 'IDEMPOTENT', tone: 'green', markTone: 'green' },
      { id: 'delete', name: 'DELETE', detail: 'Removes', mark: 'IDEMPOTENT', tone: 'green', markTone: 'green' },
      { id: 'patch', name: 'PATCH', detail: 'Partial update', mark: 'MAYBE', tone: 'orange', markTone: 'orange' },
      { id: 'post', name: 'POST', detail: 'Creates: send an idempotency key', mark: 'NO', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Idempotent: repeating it has the same effect as calling once. That decides whether a retry is safe.',
  },
  resources: {
    title: 'Resource design',
    items: [
      { id: 'nouns', name: 'GET /customers/42/orders', detail: 'Plural nouns, one level deep', mark: '✓', tone: 'green', markTone: 'green' },
      { id: 'verb', name: '/getOrdersForCustomer', mark: '✗', tone: 'rose', markTone: 'rose' },
      { id: 'action', name: 'POST /orders/42/cancellation', detail: 'Actions become sub-resources', mark: '✓', tone: 'green', markTone: 'green' },
      { id: 'query', name: '?status=OPEN&limit=50', detail: 'Filter, sort, page in the query', mark: '✓', tone: 'green', markTone: 'green' },
      { id: 'codes', name: '201, 202, 409, 422, 429', detail: 'Precise codes; RFC 9457 error bodies', tone: 'blue' },
    ],
    caption: 'One error body everywhere: Problem Details (ProblemDetail in Spring Boot 3).',
  },
  'rest-weaknesses': {
    title: 'REST’s weaknesses',
    items: [
      { id: 'over', name: 'Over-fetching', detail: 'Fields you don’t need', tone: 'orange' },
      { id: 'under', name: 'Under-fetching', detail: 'One screen, five calls', tone: 'orange' },
      { id: 'chatty', name: 'Chatty mobile clients', tone: 'rose' },
      { id: 'json', name: 'Text JSON', detail: 'Bigger, slower to parse than binary', tone: 'rose' },
    ],
    caption: 'GraphQL answers the first three; gRPC answers the last.',
  },
})

const stack = stackVisual({
  'rest-constraints': {
    title: 'REST constraints',
    layers: [
      { id: 'cs', name: 'Client–server', tone: 'paper' },
      { id: 'stateless', name: 'Stateless', note: 'Each request carries all, e.g. a JWT', tone: 'green', focus: true },
      { id: 'cache', name: 'Cacheable', tone: 'blue' },
      { id: 'uniform', name: 'Uniform interface', note: 'URLs, verbs, status codes', tone: 'blue' },
      { id: 'layered', name: 'Layered system', note: 'Caches, proxies, CDNs in between', tone: 'violet' },
    ],
    caption: 'Standard verbs and codes mean the whole web understands it. HATEOAS is rare in practice.',
  },
})

export const restApis: TechnicalTopic = {
  kind: 'technical',
  id: 'rest-apis',
  title: 'REST',
  summary: 'Three styles for three callers, then REST: verbs, idempotency, resource design, status codes and caching.',
  steps: [
    {
      id: 'three-styles',
      heading: 'Three styles, three callers',
      explanation:
        '**REST** models resources (nouns) with HTTP verbs: public APIs and simple CRUD. **RPC** models functions (verbs) called remotely, with gRPC as the modern standard: fast internal service-to-service calls. **GraphQL** exposes one typed graph the client queries in exactly the shape it wants: rich UIs aggregating many sources.\n\nNone is best. Each optimises for a different caller.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'sync-cost',
      heading: 'Synchronous means coupled',
      explanation:
        'All three are usually **synchronous**: the caller waits, so its latency and availability are coupled to the callee’s. When the caller doesn’t need the answer right away, use asynchronous messaging instead.\n\nThe network isn’t reliable and latency isn’t zero: every remote call needs a **timeout, a retry policy and a plan for failure**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rest-constraints',
      heading: 'What makes it REST',
      explanation:
        'Everything is a resource with a URL, using standard verbs and status codes, so the whole web understands it: caches, proxies, browsers, CDNs, every HTTP client.\n\nConstraints: client–server separation, **statelessness** (each request carries everything, such as a JWT), cacheability, a uniform interface, a layered system. HATEOAS is in the original definition but rare in practice.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'verbs',
      heading: 'Verbs and idempotency',
      explanation:
        '**GET** reads: safe and idempotent. **POST** creates or triggers: not idempotent, so use an idempotency key. **PUT** replaces completely: idempotent. **PATCH** partially updates: not guaranteed idempotent. **DELETE** removes: idempotent.\n\nIdempotent means repeating the call has the same effect as calling once. That decides whether a client can safely retry.',
      callout: { kind: 'key-idea', text: 'Idempotency decides whether a retry is safe.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'resources',
      heading: 'Resource design',
      explanation:
        'Plural nouns, nested one level: `GET /customers/42/orders`, not `/getOrdersForCustomer`. Non-CRUD actions become sub-resources: `POST /orders/42/cancellation`. Filter, sort and page in query strings: `?status=OPEN&sort=-createdAt&limit=50&cursor=abc`.\n\nUse status codes precisely: 201 with `Location`, 202 for async work, 409 conflict, 412 precondition failed, 422 validation, 429 too many requests, 503 with `Retry-After`. One error body everywhere: RFC 9457 Problem Details (`ProblemDetail` in Spring Boot 3).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'if-match',
      heading: 'Caching and concurrency',
      explanation:
        'HTTP caching is REST’s superpower. `Cache-Control: max-age=60` lets browsers and CloudFront answer without your servers; `ETag` with `If-None-Match` returns 304 when nothing changed.\n\n`ETag` with **`If-Match`** gives **optimistic concurrency**: an update based on a stale version returns **412**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rest-weaknesses',
      heading: 'Weaknesses',
      explanation:
        '**Over-fetching** (fields you don’t need), **under-fetching** (a screen needs five calls), chatty mobile clients, and text JSON is bigger and slower to parse than binary formats.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'rest-which-caller',
      prompt: 'Which style best fits a public API consumed by external developers?',
      options: ['REST', 'gRPC', 'GraphQL subscriptions', 'Redis Pub/Sub'],
      answer: 'REST',
      explanation: 'The whole web understands it, and OpenAPI documents it.',
      stepId: 'three-styles',
    },
    {
      id: 'rest-sync',
      prompt: 'What does a synchronous call couple?',
      options: [
        'The caller’s latency and availability to the callee’s',
        'The two services’ databases',
        'Their deploy schedules',
        'Nothing',
      ],
      answer: 'The caller’s latency and availability to the callee’s',
      explanation: 'If the caller doesn’t need the answer now, use async messaging instead.',
      stepId: 'sync-cost',
    },
    {
      id: 'rest-stateless',
      prompt: 'In REST, what does statelessness mean?',
      options: [
        'Each request carries everything needed, such as a JWT',
        'The server stores no data',
        'Responses can’t be cached',
        'Clients can’t keep state',
      ],
      answer: 'Each request carries everything needed, such as a JWT',
      explanation: 'No server-side session ties a request to one server.',
      stepId: 'rest-constraints',
    },
    {
      id: 'rest-idempotent-verbs',
      prompt: 'Which verb is NOT idempotent?',
      options: ['POST', 'PUT', 'DELETE', 'GET'],
      answer: 'POST',
      explanation: 'Use an idempotency key to make a POST safe to retry. PATCH isn’t guaranteed idempotent either.',
      stepId: 'verbs',
    },
    {
      id: 'rest-cancel',
      prompt: 'How do you model “cancel order 42” in REST?',
      options: ['POST /orders/42/cancellation', 'GET /cancelOrder?id=42', 'DELETE /orders', 'PATCH /cancel'],
      answer: 'POST /orders/42/cancellation',
      explanation: 'Actions that aren’t CRUD become sub-resources.',
      stepId: 'resources',
    },
    {
      id: 'rest-202',
      prompt: 'Which status code says “async work started”?',
      options: ['202 Accepted', '201 Created', '204 No Content', '200 OK'],
      answer: '202 Accepted',
      explanation: '201 is for a created resource, with a Location header.',
      stepId: 'resources',
    },
    {
      id: 'rest-412',
      prompt: 'A client sends PUT with If-Match: v7, but the resource is now v8. What comes back?',
      options: ['412 Precondition Failed', '409 Conflict', '304 Not Modified', '200 OK'],
      answer: '412 Precondition Failed',
      explanation: 'ETag plus If-Match is optimistic concurrency: stale updates are refused.',
      stepId: 'if-match',
    },
    {
      id: 'rest-weakness',
      prompt: 'A screen needs five REST calls to render. What is that called?',
      options: ['Under-fetching', 'Over-fetching', 'HATEOAS', 'Idempotency'],
      answer: 'Under-fetching',
      explanation: 'Over-fetching is getting fields you don’t need.',
      stepId: 'rest-weaknesses',
    },
  ],
}
