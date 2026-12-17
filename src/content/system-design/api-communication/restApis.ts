import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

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
}

const flow = cacheFlowVisual(frames)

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
    },
    {
      id: 'sync-cost',
      heading: 'Synchronous means coupled',
      explanation:
        'All three are usually **synchronous**: the caller waits, so its latency and availability are coupled to the callee’s. When the caller doesn’t need the answer right away, use asynchronous messaging instead.\n\nThe network isn’t reliable and latency isn’t zero: every remote call needs a **timeout, a retry policy and a plan for failure**.',
    },
    {
      id: 'rest-constraints',
      heading: 'What makes it REST',
      explanation:
        'Everything is a resource with a URL, using standard verbs and status codes, so the whole web understands it: caches, proxies, browsers, CDNs, every HTTP client.\n\nConstraints: client–server separation, **statelessness** (each request carries everything, such as a JWT), cacheability, a uniform interface, a layered system. HATEOAS is in the original definition but rare in practice.',
    },
    {
      id: 'verbs',
      heading: 'Verbs and idempotency',
      explanation:
        '**GET** reads: safe and idempotent. **POST** creates or triggers: not idempotent, so use an idempotency key. **PUT** replaces completely: idempotent. **PATCH** partially updates: not guaranteed idempotent. **DELETE** removes: idempotent.\n\nIdempotent means repeating the call has the same effect as calling once. That decides whether a client can safely retry.',
      callout: { kind: 'key-idea', text: 'Idempotency decides whether a retry is safe.' },
    },
    {
      id: 'resources',
      heading: 'Resource design',
      explanation:
        'Plural nouns, nested one level: `GET /customers/42/orders`, not `/getOrdersForCustomer`. Non-CRUD actions become sub-resources: `POST /orders/42/cancellation`. Filter, sort and page in query strings: `?status=OPEN&sort=-createdAt&limit=50&cursor=abc`.\n\nUse status codes precisely: 201 with `Location`, 202 for async work, 409 conflict, 412 precondition failed, 422 validation, 429 too many requests, 503 with `Retry-After`. One error body everywhere: RFC 9457 Problem Details (`ProblemDetail` in Spring Boot 3).',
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
