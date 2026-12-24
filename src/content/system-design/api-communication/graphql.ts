import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/API Communication/System Design
 * Masterclass 2 — API communication REST, RPC and GraphQL.md, section
 * "GraphQL in depth" (ADR-0001). Nothing here may contradict it; new facts go
 * back into it.
 */

const resolver: FlowNode = { id: 'resolver', name: 'Resolver', sub: 'product ×50', tone: 'blue' }
const db = (holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'db', name: 'Database', holds, tone })

const frames: Record<string, FlowFrame> = {
  'n-plus-one': {
    title: 'Naive resolvers',
    nodes: [resolver, db('busy', 'rose')],
    arrows: [
      { from: 'resolver', to: 'db', label: 'product 1', tone: 'rose' },
      { from: 'resolver', to: 'db', label: 'product 2', tone: 'rose' },
      { from: 'resolver', to: 'db', label: '… product 50', tone: 'rose' },
    ],
    caption: 'Resolving product once per item fires 50 queries for one screen.',
  },
  dataloader: {
    title: 'DataLoader',
    nodes: [resolver, { id: 'loader', name: 'DataLoader', sub: 'one tick', tone: 'paper' }, db()],
    arrows: [
      { from: 'resolver', to: 'loader', label: 'lookups for 50 items' },
      { from: 'loader', to: 'db', label: 'WHERE id IN (…)', tone: 'green' },
    ],
    caption: 'Every lookup in one tick is batched into a single query, and cached within the request.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  'core-pieces': {
    title: 'GraphQL’s pieces',
    layers: [
      { id: 'resolvers', name: 'Resolvers', note: 'One per field: DB, REST or gRPC', tone: 'green' },
      { id: 'operations', name: 'Operations', note: 'Queries, mutations, subscriptions', tone: 'blue' },
      { id: 'schema', name: 'Schema (SDL)', note: 'The contract; introspectable', tone: 'violet', focus: true },
    ],
    caption: 'Clients query the schema; resolvers fetch each field from wherever it lives.',
  },
  federation: {
    title: 'Federation',
    layers: [
      { id: 'subgraphs', name: 'Subgraphs', note: 'One per team', tone: 'blue' },
      { id: 'router', name: 'Router', note: 'Apollo Router, Mesh, AppSync', tone: 'orange' },
      { id: 'supergraph', name: 'Supergraph', note: 'One graph for the product UI', tone: 'violet', focus: true },
    ],
    caption: 'Suits large organisations where many services feed one product UI.',
  },
})

const board = boardVisual({
  'caching-cost': {
    title: 'Caching and abuse',
    items: [
      { id: 'post', name: 'Everything is a POST', detail: 'HTTP and CDN caching don’t just work', tone: 'rose' },
      { id: 'persisted', name: 'Persisted queries', detail: 'Send a hash, allow GET', mark: 'FIX', tone: 'green', markTone: 'green' },
      { id: 'clients', name: 'Client caches', detail: 'Apollo, urql, Relay', mark: 'FIX', tone: 'green', markTone: 'green' },
      { id: 'nested', name: 'Deeply nested query', detail: 'Can take down your database', tone: 'rose' },
      { id: 'limits', name: 'Depth + cost limits', detail: 'Plus timeouts and allow-lists', mark: 'FIX', tone: 'green', markTone: 'green' },
    ],
    caption: 'An unbounded query is an attack surface. Limit depth and cost.',
  },
  'errors-auth': {
    title: 'Errors, auth, paging',
    items: [
      { id: 'errors', name: 'Errors', detail: 'HTTP 200 + an errors array: read the body', tone: 'rose' },
      { id: 'auth', name: 'Authorization', detail: 'Per field, in resolvers or business layer', tone: 'orange' },
      { id: 'paging', name: 'Pagination', detail: 'Relay connections: edges, node, pageInfo', tone: 'blue' },
    ],
    caption: 'Monitoring that only watches status codes misses GraphQL errors.',
  },
})

export const graphql: TechnicalTopic = {
  kind: 'technical',
  id: 'graphql',
  title: 'GraphQL',
  summary: 'One typed graph shaped by the client, DataLoader for N+1, and the hard parts: caching, cost and errors.',
  steps: [
    {
      id: 'one-graph',
      heading: 'Exactly what the client asks for',
      explanation:
        'GraphQL exposes one endpoint and a strongly typed schema. The client asks for exactly the fields it needs, across related objects, in a single request. Facebook built it to stop mobile apps making many round trips and downloading fields they never used.',
      illustration: {
        kind: 'code',
        language: 'graphql',
        source: `query OrderPage($id: ID!) {
  order(id: $id) {
    id
    status
    customer { name email }
    items { qty product { name price } }
  }
}`,
      },
    },
    {
      id: 'core-pieces',
      heading: 'Schema, operations, resolvers',
      explanation:
        'The **schema** (SDL) is the contract, and it can be introspected, so tools like GraphiQL autocomplete it. **Queries** read, **mutations** write, **subscriptions** push live updates (usually over WebSockets). **Resolvers** are one function per field, fetching from a database, a REST service or a gRPC service.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'n-plus-one',
      heading: 'N+1, GraphQL edition',
      explanation: 'Resolving `product` for each of 50 items naively fires 50 queries.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dataloader',
      heading: 'DataLoader',
      explanation:
        '**DataLoader** batches every `product` lookup in one tick into a single `WHERE id IN (...)` query, and caches within the request. Spring for GraphQL has `@BatchMapping` for the same purpose.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'caching-cost',
      heading: 'Caching and abuse',
      explanation:
        '**Caching**: everything is a POST to `/graphql`, so HTTP and CDN caching don’t work out of the box. Use **persisted queries** (send a hash, allow GET), client caches (Apollo, urql, Relay) and per-resolver server caching.\n\n**Abuse**: a client can write a deeply nested, very expensive query. Enforce **depth limits, query cost analysis, timeouts**, and for public APIs an allow-list of persisted queries.',
      callout: { kind: 'watch-out', text: 'An unbounded query can take down your database. Limit depth and cost.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'errors-auth',
      heading: 'Errors, auth and paging',
      explanation:
        '**Errors** often come back as HTTP 200 with an `errors` array, so monitoring must read the body, not only the status. **Authorization per field** belongs in the business layer or resolvers, not just at the endpoint. **Pagination**: the Relay cursor connection pattern (`edges`, `node`, `pageInfo`).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'federation',
      heading: 'Federation',
      explanation:
        'Each team owns a **subgraph**; a router (Apollo Router, GraphQL Mesh, AppSync merged APIs) combines them into one **supergraph**. It suits large organisations where many services feed one product UI.',
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'gql-why',
      prompt: 'What problem was GraphQL built to solve?',
      options: [
        'Mobile apps making many round trips and downloading fields they never used',
        'Server-to-server streaming',
        'Slow binary serialisation',
        'Database sharding',
      ],
      answer: 'Mobile apps making many round trips and downloading fields they never used',
      explanation: 'One request returns exactly the shape the screen needs.',
      stepId: 'one-graph',
    },
    {
      id: 'gql-subscriptions',
      prompt: 'Which GraphQL operation pushes live updates?',
      options: ['Queries', 'Mutations', 'Subscriptions', 'Fragments'],
      answer: 'Subscriptions',
      explanation: 'Usually over WebSockets. Queries read; mutations write.',
      stepId: 'core-pieces',
    },
    {
      id: 'gql-dataloader',
      prompt: 'Resolving `product` for 50 items fires 50 queries. What fixes it?',
      options: [
        'Persisted queries',
        'DataLoader, batching the lookups into one WHERE id IN (...) query',
        'Federation',
        'A depth limit',
      ],
      answer: 'DataLoader, batching the lookups into one WHERE id IN (...) query',
      explanation: 'In Spring for GraphQL, @BatchMapping does the same.',
      stepId: 'dataloader',
    },
    {
      id: 'gql-caching',
      prompt: 'Why doesn’t CDN caching work for GraphQL out of the box?',
      options: [
        'CDNs block GraphQL',
        'Everything is a POST to /graphql',
        'GraphQL has no URLs at all',
        'GraphQL responses are binary',
      ],
      answer: 'Everything is a POST to /graphql',
      explanation: 'Persisted queries send a hash and allow GET, which caches can store.',
      stepId: 'caching-cost',
    },
    {
      id: 'gql-abuse',
      prompt: 'How do you stop a malicious, deeply nested GraphQL query from taking down the database?',
      options: [
        'Depth limits, query cost analysis, timeouts and an allow-list of persisted queries',
        'Add a read replica',
        'Disable introspection only',
        'Return HTTP 500 for every nested query',
      ],
      answer: 'Depth limits, query cost analysis, timeouts and an allow-list of persisted queries',
      explanation: 'The allow-list suits public APIs.',
      stepId: 'caching-cost',
    },
    {
      id: 'gql-errors',
      prompt: 'Why must GraphQL monitoring read the response body?',
      options: [
        'GraphQL never uses status codes',
        'Errors often come back as HTTP 200 with an errors array',
        'Headers are stripped',
        'Bodies are encrypted',
      ],
      answer: 'Errors often come back as HTTP 200 with an errors array',
      explanation: 'Status-code alerts alone would miss them.',
      stepId: 'errors-auth',
    },
    {
      id: 'gql-federation',
      prompt: 'Many teams each own part of the graph. What combines them?',
      options: ['One giant schema file', 'Federation: subgraphs joined by a router into a supergraph', 'A CDN', 'gRPC-Web'],
      answer: 'Federation: subgraphs joined by a router into a supergraph',
      explanation: 'Apollo Router, GraphQL Mesh or AppSync merged APIs.',
      stepId: 'federation',
    },
  ],
}
