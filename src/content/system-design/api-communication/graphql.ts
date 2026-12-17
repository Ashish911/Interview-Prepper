import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/API Communication/System Design
 * Masterclass 2 — API communication REST, RPC and GraphQL.md, section
 * "GraphQL in depth" (ADR-0001). Nothing here may contradict it; new facts go
 * back into it.
 */

const resolver: FlowNode = { id: 'resolver', name: 'product resolver', sub: '50 items', tone: 'blue' }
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
    },
    {
      id: 'errors-auth',
      heading: 'Errors, auth and paging',
      explanation:
        '**Errors** often come back as HTTP 200 with an `errors` array, so monitoring must read the body, not only the status. **Authorization per field** belongs in the business layer or resolvers, not just at the endpoint. **Pagination**: the Relay cursor connection pattern (`edges`, `node`, `pageInfo`).',
    },
    {
      id: 'federation',
      heading: 'Federation',
      explanation:
        'Each team owns a **subgraph**; a router (Apollo Router, GraphQL Mesh, AppSync merged APIs) combines them into one **supergraph**. It suits large organisations where many services feed one product UI.',
    },
  ],
  questions: [
    {
      id: 'gql-why',
      prompt: 'What problem was GraphQL built to solve?',
      options: [
        'Mobile apps making many round trips and downloading fields they never used',
        'Slow binary serialisation',
        'Server-to-server streaming',
        'Database sharding',
      ],
      answer: 'Mobile apps making many round trips and downloading fields they never used',
      explanation: 'One request returns exactly the shape the screen needs.',
      stepId: 'one-graph',
    },
    {
      id: 'gql-subscriptions',
      prompt: 'Which GraphQL operation pushes live updates?',
      options: ['Subscriptions', 'Mutations', 'Queries', 'Fragments'],
      answer: 'Subscriptions',
      explanation: 'Usually over WebSockets. Queries read; mutations write.',
      stepId: 'core-pieces',
    },
    {
      id: 'gql-dataloader',
      prompt: 'Resolving `product` for 50 items fires 50 queries. What fixes it?',
      options: [
        'DataLoader, batching the lookups into one WHERE id IN (...) query',
        'Persisted queries',
        'A depth limit',
        'Federation',
      ],
      answer: 'DataLoader, batching the lookups into one WHERE id IN (...) query',
      explanation: 'In Spring for GraphQL, @BatchMapping does the same.',
      stepId: 'dataloader',
    },
    {
      id: 'gql-caching',
      prompt: 'Why doesn’t CDN caching work for GraphQL out of the box?',
      options: [
        'Everything is a POST to /graphql',
        'GraphQL responses are binary',
        'CDNs block GraphQL',
        'GraphQL has no URLs at all',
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
        'Return HTTP 500 for every nested query',
        'Disable introspection only',
        'Add a read replica',
      ],
      answer: 'Depth limits, query cost analysis, timeouts and an allow-list of persisted queries',
      explanation: 'The allow-list suits public APIs.',
      stepId: 'caching-cost',
    },
    {
      id: 'gql-errors',
      prompt: 'Why must GraphQL monitoring read the response body?',
      options: [
        'Errors often come back as HTTP 200 with an errors array',
        'GraphQL never uses status codes',
        'Bodies are encrypted',
        'Headers are stripped',
      ],
      answer: 'Errors often come back as HTTP 200 with an errors array',
      explanation: 'Status-code alerts alone would miss them.',
      stepId: 'errors-auth',
    },
    {
      id: 'gql-federation',
      prompt: 'Many teams each own part of the graph. What combines them?',
      options: ['Federation: subgraphs joined by a router into a supergraph', 'One giant schema file', 'gRPC-Web', 'A CDN'],
      answer: 'Federation: subgraphs joined by a router into a supergraph',
      explanation: 'Apollo Router, GraphQL Mesh or AppSync merged APIs.',
      stepId: 'federation',
    },
  ],
}
