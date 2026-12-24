import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Service Discovery/System Design
 * Masterclass 11 — Service discovery.md, sections "Failure modes" and
 * "Interview playbook and cheat sheet" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const caller: FlowNode = { id: 'caller', name: 'Caller', sub: 'cached IPs', tone: 'violet' }
const proxy: FlowNode = { id: 'proxy', name: 'Proxy', sub: 'Envoy', tone: 'orange' }
const inst = (n: number, holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `i${n}`, name: `Instance ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  stale: {
    title: 'Stale endpoints',
    nodes: [caller, inst(1, 'gone', 'muted'), inst(2, 'healthy')],
    arrows: [
      { from: 'caller', to: 'i1', label: 'old IP: refused', tone: 'rose' },
      { from: 'caller', to: 'i2', label: 'retry elsewhere', tone: 'green' },
    ],
    caption: 'Cached DNS sends calls to a dead instance; short TTLs and retries limit the damage.',
  },
  outlier: {
    title: 'Outlier detection',
    nodes: [proxy, inst(1, '5xx', 'rose'), inst(2, 'healthy'), inst(3, 'healthy')],
    arrows: [
      { from: 'proxy', to: 'i1', label: 'ejected for now', tone: 'rose' },
      { from: 'proxy', to: 'i2', label: 'traffic', tone: 'green' },
      { from: 'proxy', to: 'i3', label: 'traffic', tone: 'green' },
    ],
    caption: 'The proxy watches real responses and ejects an instance throwing 5xx, even if “healthy”.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  sneaky: {
    title: 'Registry outage',
    items: [
      { id: 'register', name: 'New instances', detail: 'Can’t register', mark: 'STUCK', tone: 'rose', markTone: 'rose' },
      { id: 'lookup', name: 'Lookups', detail: 'Fail, though services look healthy', mark: 'FAIL', tone: 'rose', markTone: 'rose' },
      { id: 'cluster', name: 'Consensus across AZs', detail: 'The registry survives a zone', mark: 'DEFENCE', tone: 'green', markTone: 'green' },
      { id: 'cache', name: 'Last known list', detail: 'Clients keep serving from it', mark: 'DEFENCE', tone: 'green', markTone: 'green' },
    ],
    caption: 'Discovery failures look healthy while traffic goes to the wrong place, or nowhere.',
  },
  eager: {
    title: 'Four more ways',
    items: [
      { id: 'eager', name: 'Too-eager checks', detail: 'A shared blip marks all unhealthy', mark: 'FAIL OPEN', tone: 'rose', markTone: 'green' },
      { id: 'drain', name: 'No draining', detail: 'In-flight requests get 502s', mark: 'DRAIN', tone: 'rose', markTone: 'green' },
      { id: 'cold', name: 'Cold new instance', detail: 'A cold JVM gets full traffic', mark: 'SLOW START', tone: 'rose', markTone: 'green' },
      { id: 'az', name: 'Cross-AZ imbalance', detail: 'After a failure', mark: 'ZONE-AWARE', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Keep readiness shallow, shut down gracefully, warm up new instances, and spill over between zones.',
  },
  playbook: {
    title: 'One sentence',
    items: [
      { id: 'eks', name: 'EKS', detail: 'Service DNS, readiness probes, Envoy sidecars', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
      { id: 'ecs', name: 'ECS or Lambda', detail: 'Target groups, Cloud Map, Service Connect', tone: 'orange' },
      { id: 'hybrid', name: 'Non-container, hybrid', detail: 'Consul', tone: 'violet' },
      { id: 'deploys', name: 'Zero-downtime deploys', detail: 'Readiness gating, graceful shutdown, drain', tone: 'blue' },
    ],
    caption: 'Spend one sentence on discovery, then move on.',
  },
})

export const discoveryFailureModes: TechnicalTopic = {
  kind: 'technical',
  id: 'discovery-failure-modes',
  title: 'Discovery Failure Modes',
  summary: 'Stale endpoints, eager health checks, zombies and cold starts, and the one-sentence interview answer.',
  steps: [
    {
      id: 'sneaky',
      heading: 'Why they’re sneaky',
      explanation:
        'Discovery failures look healthy, yet traffic goes to the wrong place or nowhere.\n\n**Registry outage**: new instances can’t register and lookups fail; defend with a consensus cluster across AZs and clients that keep the last known list.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stale',
      heading: 'Stale DNS and cached endpoints',
      explanation:
        'Calls go to terminated instances for minutes. Use short TTLs and make sure they’re honoured (the JVM’s `networkaddress.cache.ttl`), and retry on connection errors.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'eager',
      heading: 'Eager checks, drains and cold starts',
      explanation:
        '**Too-eager health checks**: every instance marked unhealthy during a shared dependency blip. Keep readiness shallow and **fail open** when all instances look unhealthy (Envoy’s panic threshold).\n\n**Deploy without draining**: in-flight requests cut off with 502s. Use graceful shutdown and a deregistration delay on the target group.\n\n**Thundering herd on a new instance**: a cold JVM gets full traffic and times out. Use slow start or warm-up in the balancer (ALB slow start mode).\n\n**Cross-AZ imbalance** after a failure: zone-aware balancing with spill-over.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'outlier',
      heading: 'Zombies and outlier detection',
      explanation:
        '**Zombie instances**: network-partitioned but still registered. Heartbeat TTLs remove them from the registry.\n\n**Outlier detection** complements health checks: the proxy watches real responses and temporarily ejects an instance returning lots of 5xx, even if its health endpoint says “OK”.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'playbook',
      heading: 'Interview playbook',
      explanation:
        'Spend one sentence on discovery: “Services run on EKS, so callers use **Kubernetes Service DNS**; **readiness probes** gate traffic, and **Envoy sidecars** handle mTLS, retries and outlier ejection.”\n\nECS or Lambda → load balancer target groups, Cloud Map, ECS Service Connect. Non-container or hybrid → Consul. Zero-downtime deploys → readiness gating, graceful shutdown, draining.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'dfail-stale',
      prompt: 'Calls keep hitting terminated instances for minutes. What helps?',
      options: [
        'A bigger registry cluster',
        'Short DNS TTLs that are honoured, plus retries on connection errors',
        'Disabling health checks',
        'Longer DNS TTLs',
      ],
      answer: 'Short DNS TTLs that are honoured, plus retries on connection errors',
      explanation: 'On the JVM, check `networkaddress.cache.ttl`.',
      stepId: 'stale',
    },
    {
      id: 'dfail-panic',
      prompt: 'Every instance looks unhealthy during a shared dependency blip. What should the proxy do?',
      options: ['Switch region', 'Fail open and keep sending traffic (panic threshold)', 'Restart every instance', 'Stop all traffic'],
      answer: 'Fail open and keep sending traffic (panic threshold)',
      explanation: 'Otherwise a partial problem becomes a total outage.',
      stepId: 'eager',
    },
    {
      id: 'dfail-502',
      prompt: 'Deploys cause a burst of 502s. What’s the likely missing piece?',
      options: [
        'A CP registry',
        'Longer DNS TTLs',
        'More replicas',
        'Draining: graceful shutdown and a deregistration delay',
      ],
      answer: 'Draining: graceful shutdown and a deregistration delay',
      explanation: 'In-flight requests are being cut off.',
      stepId: 'eager',
    },
    {
      id: 'dfail-cold',
      prompt: 'A new JVM instance times out as soon as it joins. What helps?',
      options: ['Disabling retries', 'Round robin', 'Slow start / warm-up in the balancer', 'Removing its readiness probe'],
      answer: 'Slow start / warm-up in the balancer',
      explanation: 'A cold instance shouldn’t get its full share of traffic straight away.',
      stepId: 'eager',
    },
    {
      id: 'dfail-outlier',
      prompt: 'An instance’s health endpoint says OK but it returns many 5xx. What catches it?',
      options: ['Outlier detection on real traffic', 'A liveness probe', 'DNS TTLs', 'A bigger instance'],
      answer: 'Outlier detection on real traffic',
      explanation: 'The proxy temporarily ejects the instance based on real responses.',
      stepId: 'outlier',
    },
    {
      id: 'dfail-registry',
      prompt: 'How do callers survive a registry outage?',
      options: ['They fall back to hard-coded IPs', 'They stop calling', 'They keep the last known list of instances', 'They restart'],
      answer: 'They keep the last known list of instances',
      explanation: 'And the registry runs as a consensus cluster across AZs.',
      stepId: 'sneaky',
    },
  ],
}
