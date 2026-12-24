import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/API Communication/System Design
 * Masterclass 2 — API communication REST, RPC and GraphQL.md, sections
 * "Comparison and how to choose", "Cross-cutting concerns for any API" and
 * "Interview playbook and cheat sheet" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const frames: Record<string, FlowFrame> = {
  hybrid: {
    title: 'Hybrid architecture',
    nodes: [
      { id: 'apps', name: 'Web + mobile', tone: 'violet' },
      { id: 'bff', name: 'GraphQL BFF', tone: 'orange' },
      { id: 'svc', name: 'Services', tone: 'blue' },
      { id: 'kafka', name: 'Kafka', sub: 'events', tone: 'green' },
      { id: 'partner', name: 'Partners', tone: 'violet' },
    ],
    arrows: [
      { from: 'apps', to: 'bff', label: 'GraphQL' },
      { from: 'bff', to: 'svc', label: 'gRPC' },
      { from: 'partner', to: 'svc', label: 'versioned REST' },
      { from: 'svc', to: 'kafka', label: 'domain events', later: true },
    ],
    caption: 'Each caller gets the protocol that fits it: GraphQL at the edge, gRPC inside, events async.',
  },
  idempotency: {
    title: 'Idempotency-Key',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'api', name: 'Payments API', holds: '7f9c', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'api', label: 'POST, key 7f9c' },
      { from: 'client', to: 'api', label: 'timeout: retry, key 7f9c' },
      { from: 'api', to: 'client', label: 'stored result, no 2nd charge', tone: 'green' },
    ],
    caption: 'A repeat with the same key returns the stored result instead of acting twice.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'decision-rules': {
    title: 'Decision rules',
    items: [
      { id: 'external', name: 'External developers', mark: 'REST', tone: 'blue', markTone: 'blue' },
      { id: 'internal', name: 'High-volume internal', mark: 'GRPC', tone: 'green', markTone: 'green' },
      { id: 'screen', name: 'One screen, many services', mark: 'GRAPHQL', tone: 'violet', markTone: 'violet' },
      { id: 'later', name: 'No answer needed now', mark: 'EVENT', tone: 'orange', markTone: 'orange' },
      { id: 'crud', name: 'Small team, simple CRUD', mark: 'REST', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'Don’t add GraphQL or gRPC complexity you don’t need.',
  },
  versioning: {
    title: 'Versioning',
    items: [
      { id: 'rest-url', name: 'REST: /v1/orders', detail: 'Simplest', tone: 'blue' },
      { id: 'rest-header', name: 'REST: Accept header', detail: 'Cleaner, harder to test', tone: 'blue' },
      { id: 'grpc', name: 'gRPC: package', detail: 'acme.inventory.v1', tone: 'green' },
      { id: 'graphql', name: 'GraphQL: no versions', detail: 'Add fields, @deprecated, track usage', tone: 'violet' },
    ],
    caption: 'Additive changes only. Breaking means a new version: run both, migrate, retire the old.',
  },
  'auth-gateway': {
    title: 'Auth and the gateway',
    items: [
      { id: 'users', name: 'Users', detail: 'OAuth 2.0 + OIDC; short JWTs at the gateway', tone: 'blue' },
      { id: 'services', name: 'Service to service', detail: 'mTLS via a mesh, or signed tokens', tone: 'green' },
      { id: 'resources', name: 'Every resource', detail: 'Check authorization, not only the edge', tone: 'rose' },
      { id: 'gateway', name: 'API gateway', detail: 'Routing, TLS, auth, limits, translation', tone: 'orange' },
    ],
    caption: 'The gateway handles the cross-cutting work; authorization still happens per resource.',
  },
  'payloads-contracts': {
    title: 'Payloads and contracts',
    items: [
      { id: 'compress', name: 'Compress, bound lists', tone: 'green' },
      { id: 'time', name: 'Timestamps', detail: 'ISO 8601, UTC', tone: 'blue' },
      { id: 'money', name: 'Money', detail: 'String + currency, or minor units', mark: 'NO FLOATS', tone: 'rose', markTone: 'rose' },
      { id: 'contract', name: 'Publish the contract', detail: 'OpenAPI, proto, SDL; generate clients', tone: 'violet' },
      { id: 'pact', name: 'Consumer-driven tests', detail: 'Pact, Spring Cloud Contract', tone: 'violet' },
    ],
    caption: 'Contract tests stop a provider breaking its consumers silently.',
  },
  'api-playbook': {
    title: 'Explain every arrow',
    items: [
      { id: 'caller', name: 'Name the caller', detail: 'Browser, mobile, partner, service', holds: '1', tone: 'blue' },
      { id: 'sync', name: 'Sync or async?', holds: '2', tone: 'orange' },
      { id: 'style', name: 'Pick the style', detail: 'With one reason tied to the caller', holds: '3', tone: 'violet' },
      { id: 'failure', name: 'Cover failure', detail: 'Timeout, idempotent retry, fallback', holds: '4', tone: 'rose' },
    ],
    caption: 'Every arrow between two boxes gets a protocol and a reason.',
  },
})

const compare = compareVisual({
  pagination: {
    title: 'Pagination',
    sides: [{ name: 'Offset', holds: '1000', tone: 'orange' }, { name: 'Cursor', holds: 'after', tone: 'green' }],
    rows: [
      { id: 'shape', label: 'Request', values: ['?offset=1000&limit=50', '?after=…&limit=50'] },
      { id: 'deep', label: 'Deep pages', values: ['Slower and slower', 'Stay fast'], win: 1 },
      { id: 'changes', label: 'Data changes', values: ['Skips or repeats rows', 'Stays stable'], win: 1 },
      { id: 'for', label: 'Suits', values: ['Page numbers, small data', 'Infinite scroll, big data'] },
    ],
    caption: 'Prefer cursors.',
  },
})

export const choosingAndRunningApis: TechnicalTopic = {
  kind: 'technical',
  id: 'choosing-and-running-apis',
  title: 'Choosing and Running APIs',
  summary: 'Which style for which caller, and the concerns every API needs: versions, paging, idempotency, auth.',
  steps: [
    {
      id: 'decision-rules',
      heading: 'Decision rules',
      explanation:
        'External developers → **REST** with OpenAPI. Service-to-service, high volume, latency-sensitive → **gRPC**. One screen needs many services, or web and mobile need different shapes → **GraphQL**, often as the BFF. The caller doesn’t need an answer now → none of these: **publish an event or enqueue a job**. Small team, simple CRUD → REST.',
      callout: { kind: 'key-idea', text: 'Don’t add GraphQL or gRPC complexity you don’t need.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'hybrid',
      heading: 'The common hybrid',
      explanation:
        'Mature systems use all three, each at its own layer. Mobile and web call a GraphQL BFF; the BFF calls internal services over gRPC; partners get a REST API; services publish domain events to Kafka.\n\nOnly REST gets excellent HTTP and CDN caching; gRPC has none, and GraphQL needs persisted queries.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'versioning',
      heading: 'Versioning',
      explanation:
        'REST: the URL (`/v1/orders`) is simplest; a header (`Accept: application/vnd.acme.v2+json`) is cleaner but harder to test. gRPC: version the package (`acme.inventory.v1`). GraphQL: no versions; add fields, mark old ones `@deprecated`, track usage before removing.\n\nRule for all: **additive changes only**. A breaking change means a new version: run both, migrate clients, retire the old one.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pagination',
      heading: 'Pagination',
      explanation:
        '**Offset** (`?offset=1000&limit=50`) suits small data and page numbers, but gets slower on deep pages and can skip or repeat rows when data changes. **Cursor** (`?after=<opaque cursor>&limit=50`) suits large or changing data and infinite scroll. Prefer cursors.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'idempotency',
      heading: 'Idempotency keys',
      explanation:
        'Clients will retry. For any non-idempotent call (payments, orders), accept an `Idempotency-Key` header and store the key with the result. A repeat returns the stored result instead of acting twice. Stripe’s API is the reference design.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'auth-gateway',
      heading: 'Auth and the gateway',
      explanation:
        '**OAuth 2.0 and OpenID Connect** for users, with short-lived JWT access tokens validated at the gateway. Between services, **mTLS** (often via a mesh) or signed service tokens. Check authorization on every resource, not only at the edge.\n\nThe **API gateway** does routing, TLS termination, auth, rate limiting, validation, response caching and protocol translation (REST to gRPC).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'payloads-contracts',
      heading: 'Payloads and contracts',
      explanation:
        'Compress responses. Don’t return unbounded lists. ISO 8601 UTC timestamps. Money as strings with an explicit currency, or integer minor units, **never floats**.\n\nPublish OpenAPI, proto or SDL from code, generate clients, and use consumer-driven contract tests (Pact, Spring Cloud Contract) so a provider can’t break consumers silently.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'api-playbook',
      heading: 'Explain every arrow',
      explanation:
        'When you draw an arrow between two boxes, say which protocol it is and why. 1 Name the caller: browser, mobile, partner or internal service. 2 Sync or async? 3 Pick the style, with one reason tied to the caller. 4 Cover failure: timeout, retry with an idempotency key, and what the caller does if it fails.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'apic-no-answer',
      prompt: 'The caller doesn’t need an immediate answer. Which style?',
      options: ['gRPC', 'None: publish an event or enqueue a job', 'GraphQL', 'REST'],
      answer: 'None: publish an event or enqueue a job',
      explanation: 'Synchronous styles couple the caller to the callee for no benefit.',
      stepId: 'decision-rules',
    },
    {
      id: 'apic-mobile-slow',
      prompt: 'A mobile home screen makes 7 REST calls and is slow on 4G. What’s a strong option?',
      options: ['Longer timeouts', 'Switch to gRPC in the browser', 'Add more REST endpoints', 'A GraphQL BFF that returns the screen’s data in one request'],
      answer: 'A GraphQL BFF that returns the screen’s data in one request',
      explanation: 'GraphQL fits screens that need data from many services.',
      stepId: 'hybrid',
    },
    {
      id: 'apic-breaking',
      prompt: 'You must make a breaking change to an API used by many clients. What’s the process?',
      options: [
        'Rename every field',
        'Publish a new version, run both, migrate clients, retire the old one',
        'Change it in place and announce it',
        'Remove the old fields first',
      ],
      answer: 'Publish a new version, run both, migrate clients, retire the old one',
      explanation: 'Otherwise: additive changes only.',
      stepId: 'versioning',
    },
    {
      id: 'apic-graphql-versions',
      prompt: 'How do you evolve a GraphQL API?',
      options: [
        'Ship a new schema every release',
        'Put /v2 in the endpoint URL',
        'No versions: add fields, mark old ones @deprecated, remove after tracking usage',
        'Renumber the fields',
      ],
      answer: 'No versions: add fields, mark old ones @deprecated, remove after tracking usage',
      explanation: 'gRPC versions the package; REST usually versions the URL.',
      stepId: 'versioning',
    },
    {
      id: 'apic-cursor',
      prompt: 'Why prefer cursor pagination over offset?',
      options: [
        'Offset isn’t supported by HTTP',
        'Cursors don’t need indexes',
        'Offset slows on deep pages and can skip or repeat rows when data changes',
        'Cursors return more rows',
      ],
      answer: 'Offset slows on deep pages and can skip or repeat rows when data changes',
      explanation: 'Cursors suit large or changing data and infinite scroll.',
      stepId: 'pagination',
    },
    {
      id: 'apic-idempotency',
      prompt: 'How do you make POST /payments safe to retry?',
      options: [
        'Use PATCH instead',
        'Accept an Idempotency-Key, store it with the result, return the stored result on a repeat',
        'Turn it into a GET',
        'Retry only once',
      ],
      answer: 'Accept an Idempotency-Key, store it with the result, return the stored result on a repeat',
      explanation: 'Stripe’s API is the reference design.',
      stepId: 'idempotency',
    },
    {
      id: 'apic-mtls',
      prompt: 'How should internal services authenticate to each other?',
      options: ['IP allow-lists only', 'Shared passwords in config', 'mTLS, often via a service mesh, or signed service tokens', 'No auth inside the VPC'],
      answer: 'mTLS, often via a service mesh, or signed service tokens',
      explanation: 'And check authorization on every resource, not only at the edge.',
      stepId: 'auth-gateway',
    },
    {
      id: 'apic-money',
      prompt: 'How should an API represent money?',
      options: [
        'A float',
        'Whatever the database uses',
        'A double with two decimals',
        'A string with an explicit currency, or integer minor units',
      ],
      answer: 'A string with an explicit currency, or integer minor units',
      explanation: 'Never floats: they can’t represent most decimal amounts exactly.',
      stepId: 'payloads-contracts',
    },
  ],
}
