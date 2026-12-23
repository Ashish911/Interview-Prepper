import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Service Discovery/System Design
 * Masterclass 11 — Service discovery.md, section "Load balancing and service
 * mesh" (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', tone: 'violet' }
const l4: FlowNode = { id: 'lb', name: 'L4', sub: 'sees TCP', tone: 'orange' }
const l7: FlowNode = { id: 'lb', name: 'L7', sub: 'per request', tone: 'orange' }
const pod = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `p${n}`, name: `Pod ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'l4-l7': {
    title: 'gRPC over L4',
    nodes: [client, l4, pod(1, 'all', 'rose'), pod(2, 'idle', 'muted'), pod(3, 'idle', 'muted')],
    arrows: [
      { from: 'client', to: 'lb', label: 'one long-lived connection' },
      { from: 'lb', to: 'p1', label: 'every request', tone: 'rose' },
    ],
    caption: 'L4 pins the long-lived connection to one backend, so every request lands on one pod.',
  },
  'l7-fix': {
    title: 'gRPC over L7',
    nodes: [client, l7, pod(1), pod(2), pod(3)],
    arrows: [
      { from: 'client', to: 'lb', label: 'HTTP/2 streams' },
      { from: 'lb', to: 'p1', label: 'request 1', tone: 'green' },
      { from: 'lb', to: 'p2', label: 'request 2', tone: 'green' },
      { from: 'lb', to: 'p3', label: 'request 3', tone: 'green' },
    ],
    caption: 'L7 balances each HTTP/2 or gRPC request separately across the pods.',
  },
  mesh: {
    title: 'Service mesh',
    nodes: [
      { id: 'orders', name: 'Orders', tone: 'blue' },
      { id: 'sidecar', name: 'Sidecar', sub: 'Envoy', tone: 'orange' },
      { id: 'peer', name: 'Sidecar', sub: 'Envoy', tone: 'orange' },
      { id: 'payments', name: 'Payments', tone: 'blue' },
      { id: 'cp', name: 'Control', sub: 'Istio', tone: 'paper' },
    ],
    arrows: [
      { from: 'orders', to: 'sidecar', label: 'plain call' },
      { from: 'sidecar', to: 'peer', label: 'mTLS, retries', tone: 'green' },
      { from: 'peer', to: 'payments', label: 'plain call' },
      { from: 'cp', to: 'sidecar', label: 'endpoints, policies', later: true },
    ],
    caption: 'Sidecars get live endpoints and policies from the control plane: no code changes.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  algorithms: {
    title: 'Choosing an instance',
    items: [
      { id: 'rr', name: 'Round robin', detail: 'Uniform requests', tone: 'paper' },
      { id: 'wrr', name: 'Weighted round robin', detail: 'Mixed sizes, canaries', tone: 'blue' },
      { id: 'least', name: 'Least outstanding', detail: 'Variable request cost', tone: 'green' },
      { id: 'p2c', name: 'Power of two choices', detail: 'Near-optimal, little coordination', tone: 'green' },
      { id: 'hash', name: 'Consistent hashing', detail: 'Same key, same instance', tone: 'violet' },
      { id: 'zone', name: 'Zone-aware', detail: 'Prefer the caller’s AZ', tone: 'orange' },
    ],
    caption: 'The algorithm matters most when instances or requests vary in cost.',
  },
})

const bars = barsVisual({
  'mesh-cost': {
    title: 'Is a mesh worth it?',
    bars: [
      { id: 'five', name: '5 services', value: 5, label: 'overkill', tone: 'rose' },
      { id: 'dozens', name: 'Dozens', value: 40, label: 'worth it', tone: 'green' },
    ],
    caption: 'About a millisecond more per hop, more moving parts and a steep learning curve: pay it only at scale.',
  },
})

export const balancingAndMesh: TechnicalTopic = {
  kind: 'technical',
  id: 'balancing-and-mesh',
  title: 'Load Balancing and Service Mesh',
  summary: 'Choosing an instance per request: the algorithms, L4 vs L7 for gRPC, and what a service mesh adds.',
  steps: [
    {
      id: 'algorithms',
      heading: 'Choosing an instance',
      explanation:
        '**Round robin**: next in turn; for uniform requests. **Weighted round robin**: more to bigger instances; mixed sizes, canaries. **Least connections / least outstanding requests**: fewest in flight; variable request cost (ALB supports least outstanding requests). **Power of two choices**: pick two at random, send to the less loaded; near-optimal with little coordination (Envoy). **Consistent hashing**: same key, same instance; cache affinity. **Zone-aware**: prefer the caller’s AZ; less latency and cross-AZ cost.',
      callout: { kind: 'key-idea', text: 'The algorithm matters most when instances or requests vary in cost.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'l4-l7',
      heading: 'Layer 4 vs layer 7',
      explanation:
        '**L4** (NLB, kube-proxy) balances TCP connections and can’t see HTTP. **L7** (ALB, Envoy, NGINX) sees requests, so it can route by path or header, retry, and balance each HTTP/2 or gRPC request separately.\n\ngRPC keeps one long-lived connection, so behind L4 every request lands on one pod.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'l7-fix',
      heading: 'Fixing gRPC balancing',
      explanation: 'gRPC needs **L7 or client-side balancing**, so each request is balanced on its own rather than each connection.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'mesh',
      heading: 'Service mesh',
      explanation:
        'A sidecar proxy (Envoy in Istio, linkerd2-proxy in Linkerd) or a node-level proxy sits next to every service, and a control plane pushes it live endpoints and policies. Without code changes you get discovery and L7 balancing, **mTLS** with automatic certificate rotation, retries, timeouts, circuit breaking and outlier ejection, traffic splitting for canaries, and uniform metrics and traces.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'mesh-cost',
      heading: 'When a mesh is worth it',
      explanation:
        'The cost is extra latency per hop (usually around a millisecond), more moving parts and a steep learning curve. Worth it with **dozens** of services; overkill with five.',
      illustration: { kind: 'visual', visual: bars },
    },
  ],
  questions: [
    {
      id: 'mesh-p2c',
      prompt: 'How does “power of two choices” pick an instance?',
      options: [
        'Hash the key twice',
        'Send to the two least-loaded instances at once',
        'Pick two at random and send to the less loaded',
        'Alternate between two fixed instances',
      ],
      answer: 'Pick two at random and send to the less loaded',
      explanation: 'Near-optimal with little coordination; used by Envoy and many proxies.',
      stepId: 'algorithms',
    },
    {
      id: 'mesh-variable-cost',
      prompt: 'Requests vary widely in cost. Which algorithm suits that?',
      options: ['DNS round robin', 'Random', 'Least outstanding requests', 'Round robin'],
      answer: 'Least outstanding requests',
      explanation: 'It sends work to the instance with the fewest requests in flight.',
      stepId: 'algorithms',
    },
    {
      id: 'mesh-zone',
      prompt: 'What does zone-aware balancing save?',
      options: ['Memory on the balancer', 'Database connections', 'TLS handshakes', 'Latency and cross-AZ data transfer cost'],
      answer: 'Latency and cross-AZ data transfer cost',
      explanation: 'It prefers instances in the caller’s availability zone.',
      stepId: 'algorithms',
    },
    {
      id: 'mesh-grpc',
      prompt: 'Why does all gRPC traffic land on one pod behind an L4 balancer?',
      options: [
        'gRPC can’t use HTTP/2',
        'The pods fail health checks',
        'L4 balances connections, and gRPC keeps one long-lived connection',
        'L4 balancers only support one backend',
      ],
      answer: 'L4 balances connections, and gRPC keeps one long-lived connection',
      explanation: 'Fix it with L7 or client-side balancing.',
      stepId: 'l4-l7',
    },
    {
      id: 'mesh-gives',
      prompt: 'Which does a service mesh give you without code changes?',
      options: ['A schema registry', 'mTLS between services with rotated certificates', 'Database sharding', 'Feature flags'],
      answer: 'mTLS between services with rotated certificates',
      explanation: 'Also discovery, L7 balancing, retries, outlier ejection, traffic splitting and telemetry.',
      stepId: 'mesh',
    },
    {
      id: 'mesh-worth',
      prompt: 'When is a service mesh usually overkill?',
      options: ['With around five services', 'When you run canaries', 'When you need mTLS', 'With dozens of services'],
      answer: 'With around five services',
      explanation: 'It adds about a millisecond per hop, moving parts and a steep learning curve.',
      stepId: 'mesh-cost',
    },
  ],
}
