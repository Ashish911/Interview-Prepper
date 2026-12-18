import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/API Communication/System Design
 * Masterclass 2 — API communication REST, RPC and GraphQL.md, section "RPC and
 * gRPC in depth" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', sub: 'one HTTP/2 conn', tone: 'violet' }
const server = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `s${n}`, name: `Server ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'l4-pinning': {
    title: 'Layer 4: pinned',
    nodes: [client, { id: 'lb', name: 'L4 balancer', tone: 'orange' }, server(1, 'all', 'rose'), server(2, 'idle', 'muted')],
    arrows: [
      { from: 'client', to: 'lb', label: 'one long connection' },
      { from: 'lb', to: 's1', label: 'every call', tone: 'rose' },
    ],
    caption: 'HTTP/2 keeps one connection open, so a plain layer-4 balancer sends every call to one server.',
  },
  'l7-balancing': {
    title: 'Layer 7: per call',
    nodes: [client, { id: 'lb', name: 'Envoy', sub: 'layer 7', tone: 'orange' }, server(1), server(2)],
    arrows: [
      { from: 'client', to: 'lb', label: 'one long connection' },
      { from: 'lb', to: 's1', label: 'call 1', tone: 'green' },
      { from: 'lb', to: 's2', label: 'call 2', tone: 'green' },
    ],
    caption: 'A layer-7 proxy, a service mesh or client-side balancing spreads individual calls.',
  },
  rpc: {
    title: 'A remote function call',
    nodes: [
      { id: 'orders', name: 'Orders', tone: 'blue' },
      { id: 'inventory', name: 'Inventory', holds: 'reserve', tone: 'green' },
    ],
    arrows: [
      { from: 'orders', to: 'inventory', label: 'reserve(sku, qty)' },
      { from: 'inventory', to: 'orders', label: 'Reservation', tone: 'green' },
    ],
    caption: 'RPC makes a call to another service look local. gRPC is the usual choice for internal traffic.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'call-types': {
    title: 'Four call types',
    items: [
      { id: 'unary', name: 'Unary', detail: 'One request, one response', mark: '1 → 1', tone: 'blue' },
      { id: 'server', name: 'Server streaming', detail: 'Live prices', mark: '1 → N', tone: 'green' },
      { id: 'client', name: 'Client streaming', detail: 'Uploading sensor readings', mark: 'N → 1', tone: 'orange' },
      { id: 'bidi', name: 'Bidirectional', detail: 'Chat, real-time sync', mark: 'N ↔ N', tone: 'violet' },
    ],
    caption: 'Built in: deadlines that propagate, cancellation, status codes, metadata and interceptors.',
  },
  'schema-evolution': {
    title: 'Field numbers rule',
    items: [
      { id: 'add', name: 'Add a field', detail: 'With a new number', mark: 'SAFE', tone: 'green', markTone: 'green' },
      { id: 'remove', name: 'Remove a field', detail: 'Mark its number reserved', mark: 'RESERVED', tone: 'orange', markTone: 'orange' },
      { id: 'reuse', name: 'Reuse a number', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'renumber', name: 'Renumber a field', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Numbers are the contract, not names. Old clients ignore fields they don’t know.',
  },
  'grpc-limits': {
    title: 'gRPC’s limits',
    items: [
      { id: 'browser', name: 'Browsers', detail: 'Need gRPC-Web and a proxy', tone: 'orange' },
      { id: 'inspect', name: 'Binary payloads', detail: 'Use grpcurl, not curl', tone: 'orange' },
      { id: 'coupled', name: 'Shared proto files', detail: 'Need a process for publishing them', tone: 'rose' },
      { id: 'others', name: 'Other RPC', detail: 'JSON-RPC, Thrift, tRPC, SOAP', tone: 'paper' },
    ],
    caption: 'Great between services you own; awkward at the browser edge.',
  },
})

export const grpc: TechnicalTopic = {
  kind: 'technical',
  id: 'rpc-and-grpc',
  title: 'RPC and gRPC',
  summary: 'Protobuf contracts over HTTP/2, the four call types, schema evolution and the load-balancing gotcha.',
  steps: [
    {
      id: 'rpc',
      heading: 'A remote function call',
      explanation:
        'RPC makes a call to another service look like a local function: `inventory.reserve(sku, qty)`. **gRPC**, from Google, is the dominant modern implementation, and the usual choice for high-volume internal traffic between microservices.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'how-grpc-works',
      heading: 'How gRPC works',
      explanation:
        'Define services and messages in a `.proto` file. Generators produce typed client stubs and server interfaces for Java, Node, Go and more. Messages are binary **protobuf**, typically several times smaller and faster to parse than JSON. It runs over **HTTP/2**: many concurrent calls share one long-lived connection, with header compression.',
      illustration: {
        kind: 'code',
        language: 'protobuf',
        source: `syntax = "proto3";
service Inventory {
  rpc Reserve (ReserveRequest) returns (ReserveReply);
  rpc WatchStock (StockQuery) returns (stream StockLevel); // server streaming
}
message ReserveRequest { string sku = 1; int32 qty = 2; string idempotency_key = 3; }
message ReserveReply { bool ok = 1; string reservation_id = 2; }`,
      },
    },
    {
      id: 'call-types',
      heading: 'Four call types',
      explanation:
        '**Unary**: one request, one response. **Server streaming**: one request, many responses (live prices). **Client streaming**: many requests, one response (uploading sensor readings). **Bidirectional streaming**: chat, real-time sync.\n\nBuilt in: **deadlines that propagate across hops**, cancellation, status codes (`UNAVAILABLE`, `DEADLINE_EXCEEDED`, `RESOURCE_EXHAUSTED`), metadata for auth and trace headers, interceptors.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'schema-evolution',
      heading: 'Field numbers are the contract',
      explanation:
        'Field **numbers** are the contract, not names. Add new fields with new numbers. Never reuse or renumber a field. Mark removed fields `reserved`.\n\nOld clients ignore fields they don’t know, which gives backward and forward compatibility.',
      callout: { kind: 'watch-out', text: 'Never reuse or renumber a protobuf field.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'l4-pinning',
      heading: 'The load-balancing gotcha',
      explanation:
        'Because HTTP/2 keeps one long connection open, a plain **layer-4** load balancer pins all calls from a client to one server.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'l7-balancing',
      heading: 'Balance per call',
      explanation:
        'Use **layer-7** balancing (Envoy, a service mesh such as Istio or Linkerd, an ALB with gRPC support) or **client-side** balancing.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'grpc-limits',
      heading: 'Limitations',
      explanation:
        'Browsers can’t call gRPC directly: you need **gRPC-Web** and a proxy. Binary payloads are hard to inspect with curl (use grpcurl). Clients and servers are tightly coupled through shared proto files, so you need a process for publishing them.\n\nOther RPC styles: JSON-RPC, Apache Thrift, **tRPC** (TypeScript end to end), and SOAP in enterprise and legacy banking.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'grpc-use',
      prompt: 'Where is gRPC the usual choice?',
      options: [
        'High-volume internal traffic between microservices',
        'Public APIs for browsers',
        'Webhooks to partners',
        'CDN-cached content',
      ],
      answer: 'High-volume internal traffic between microservices',
      explanation: 'Browsers need gRPC-Web and a proxy to call it at all.',
      stepId: 'rpc',
    },
    {
      id: 'grpc-transport',
      prompt: 'What does gRPC run over, and how are messages encoded?',
      options: ['HTTP/2, binary protobuf', 'HTTP/1.1, JSON', 'WebSockets, XML', 'UDP, Avro'],
      answer: 'HTTP/2, binary protobuf',
      explanation: 'Many concurrent calls share one long-lived connection.',
      stepId: 'how-grpc-works',
    },
    {
      id: 'grpc-client-stream',
      prompt: 'A device uploads many sensor readings and gets one summary back. Which call type?',
      options: ['Client streaming', 'Server streaming', 'Unary', 'Bidirectional streaming'],
      answer: 'Client streaming',
      explanation: 'Many requests, one response. Live prices would be server streaming.',
      stepId: 'call-types',
    },
    {
      id: 'grpc-deadlines',
      prompt: 'Which gRPC feature carries a time limit across every hop?',
      options: ['Deadline propagation', 'Interceptors', 'Reflection', 'Field numbers'],
      answer: 'Deadline propagation',
      explanation: 'Inner calls know how much of the caller’s budget is left.',
      stepId: 'call-types',
    },
    {
      id: 'grpc-reserved',
      prompt: 'You remove a protobuf field. What must you do?',
      options: [
        'Mark its number reserved, and never reuse it',
        'Reuse its number for the next new field',
        'Renumber the remaining fields',
        'Rename it to _old',
      ],
      answer: 'Mark its number reserved, and never reuse it',
      explanation: 'Field numbers are the contract, not names.',
      stepId: 'schema-evolution',
    },
    {
      id: 'grpc-l4',
      prompt: 'gRPC calls behind a plain layer-4 load balancer all hit one server. Why?',
      options: [
        'HTTP/2 keeps one long connection open, and L4 balances connections, not calls',
        'gRPC disables load balancing',
        'Protobuf is too large',
        'Health checks fail for gRPC',
      ],
      answer: 'HTTP/2 keeps one long connection open, and L4 balances connections, not calls',
      explanation: 'Use L7 balancing (Envoy, a mesh, an ALB with gRPC support) or client-side balancing.',
      stepId: 'l7-balancing',
    },
    {
      id: 'grpc-browser',
      prompt: 'How does a browser call a gRPC service?',
      options: ['Through gRPC-Web and a proxy', 'Directly, natively', 'Over SSE', 'It can’t, ever'],
      answer: 'Through gRPC-Web and a proxy',
      explanation: 'Browsers can’t speak gRPC directly.',
      stepId: 'grpc-limits',
    },
  ],
}
