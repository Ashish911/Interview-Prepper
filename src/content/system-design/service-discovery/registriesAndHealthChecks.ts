import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Service Discovery/System Design
 * Masterclass 11 — Service discovery.md, section "Registries and health
 * checks" (ADR-0001). Nothing here may contradict it; new facts go back into
 * it.
 */

const lb: FlowNode = { id: 'lb', name: 'Balancer', tone: 'orange' }
const pod = (n: number, holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `pod${n}`, name: `Pod ${n}`, holds, tone })
const kubelet: FlowNode = { id: 'kubelet', name: 'Platform', sub: 'probes', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  readiness: {
    title: 'Readiness vs liveness',
    nodes: [lb, pod(1, 'ready'), pod(2, 'warming', 'muted'), kubelet],
    arrows: [
      { from: 'kubelet', to: 'pod2', label: 'readiness: not yet' },
      { from: 'lb', to: 'pod1', label: 'traffic', tone: 'green' },
    ],
    caption: 'Failing readiness removes a pod from rotation without killing it.',
  },
  shutdown: {
    title: 'Graceful shutdown',
    nodes: [lb, pod(1, 'ready'), pod(2, 'drain', 'muted'), kubelet],
    arrows: [
      { from: 'kubelet', to: 'pod2', label: 'SIGTERM' },
      { from: 'pod2', to: 'kubelet', label: 'fail readiness' },
      { from: 'lb', to: 'pod1', label: 'new traffic', tone: 'green' },
      { from: 'pod2', to: 'pod2', label: 'finish in-flight, exit' },
    ],
    caption: 'Fail readiness, wait for traffic to stop, finish in-flight requests, then exit.',
  },
  registry: {
    title: 'A Raft registry',
    nodes: [
      { id: 'client', name: 'Caller', holds: 'cache', tone: 'violet' },
      { id: 'r1', name: 'Node 1', sub: 'leader', holds: 'list', tone: 'green' },
      { id: 'r2', name: 'Node 2', holds: 'list', tone: 'green' },
      { id: 'r3', name: 'Node 3', holds: 'list', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'r1', label: 'where is payments?' },
      { from: 'r1', to: 'r2', label: 'replicate', later: true },
      { from: 'r1', to: 'r3', label: 'replicate', later: true },
    ],
    caption: 'Every call depends on it, so it runs as 3 or 5 Raft nodes, and callers cache the answer.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  options: {
    title: 'Registries to know',
    items: [
      { id: 'k8s', name: 'Kubernetes', detail: 'etcd + EndpointSlices + CoreDNS', tone: 'blue' },
      { id: 'cloudmap', name: 'AWS Cloud Map', detail: 'DNS or API for ECS, EKS, Lambda', tone: 'orange' },
      { id: 'consul', name: 'Consul', detail: 'Agents, checks, DNS, KV, a mesh', mark: 'CP', tone: 'violet', markTone: 'blue' },
      { id: 'eureka', name: 'Eureka', detail: 'Peer replication, older Spring Cloud', mark: 'AP', tone: 'green', markTone: 'green' },
      { id: 'etcd', name: 'etcd, ZooKeeper', detail: 'Consensus building blocks', mark: 'CP', tone: 'paper', markTone: 'blue' },
    ],
    caption: 'On Kubernetes, pods register when their readiness probe passes.',
  },
})

const compare = compareVisual({
  'ap-cp': {
    title: 'AP vs CP registries',
    sides: [{ name: 'CP', holds: 'Consul', tone: 'blue' }, { name: 'AP', holds: 'Eureka', tone: 'green' }],
    rows: [
      { id: 'quorum', label: 'Without a quorum', values: ['Refuses updates', 'Keeps answering'] },
      { id: 'data', label: 'Its answers', values: ['Never inconsistent', 'Possibly stale'] },
      { id: 'discovery', label: 'For discovery', values: ['May be unavailable', 'Stale beats nothing'], win: 1 },
    ],
    caption: 'For discovery, slightly stale is usually better than nothing, which is why clients cache.',
  },
})

export const registriesAndHealthChecks: TechnicalTopic = {
  kind: 'technical',
  id: 'registries-and-health-checks',
  title: 'Registries and Health Checks',
  summary: 'The registry as source of truth, AP vs CP registries, and liveness, readiness and graceful shutdown.',
  steps: [
    {
      id: 'registry',
      heading: 'The registry',
      explanation:
        'The registry is the source of truth for “what’s running where”. Because every call depends on it, it must be highly available: usually a **Raft consensus cluster of 3 or 5 nodes**, with clients caching results so a registry blip doesn’t stop traffic.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'options',
      heading: 'Registries to know',
      explanation:
        '**Kubernetes** (etcd + EndpointSlices + CoreDNS): pods register when their readiness probe passes; Services give stable virtual IPs and DNS names. **AWS Cloud Map**: managed DNS or API discovery for ECS, EKS and Lambda. **Consul**: CP (Raft), an agent per node, health checks, DNS and HTTP, key–value config and a mesh. **Eureka**: AP with peer replication, clients cache the registry, common in older Spring Cloud stacks. **etcd / ZooKeeper**: consensus stores used as building blocks.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'ap-cp',
      heading: 'AP vs CP registries',
      explanation:
        'A **CP** registry (Consul, etcd) refuses updates without a quorum: never inconsistent, but possibly unavailable during a partition. An **AP** registry (Eureka) keeps answering with possibly stale data.\n\nFor discovery, slightly stale is usually better than nothing, which is why clients cache.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'readiness',
      heading: 'Liveness, readiness, startup',
      explanation:
        '**Liveness**: is the process stuck? Failing it restarts the instance. Keep it trivial.\n\n**Readiness**: can it take traffic now? Failing it removes the instance from rotation **without killing it**, for example during warm-up or draining.\n\n**Startup probes** protect slow-starting JVM apps, so liveness doesn’t kill them mid-boot.',
      illustration: { kind: 'visual', visual: flow },
      callout: {
        kind: 'watch-out',
        text: 'Don’t make readiness depend on every downstream. A database blip would make every instance unready at once.',
      },
    },
    {
      id: 'shutdown',
      heading: 'Graceful shutdown',
      explanation:
        'On **SIGTERM**: fail readiness, wait for the load balancer to stop sending traffic, finish in-flight requests, then exit. Spring Boot supports this with `server.shutdown=graceful`.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'reg-ha',
      prompt: 'How is a registry usually kept highly available?',
      options: [
        'A nightly backup',
        'A single large server',
        'By putting it behind a CDN',
        'A 3- or 5-node consensus cluster, with clients caching results',
      ],
      answer: 'A 3- or 5-node consensus cluster, with clients caching results',
      explanation: 'Every call depends on it, so a blip mustn’t stop traffic.',
      stepId: 'registry',
    },
    {
      id: 'reg-ap',
      prompt: 'Why is slightly stale discovery data usually acceptable?',
      options: [
        'Clients verify every IP with the registry first',
        'Discovery data is always consistent anyway',
        'Instances never change IP',
        'An answer that may be stale beats no answer at all',
      ],
      answer: 'An answer that may be stale beats no answer at all',
      explanation: 'Which is why clients cache, and why AP registries like Eureka exist.',
      stepId: 'ap-cp',
    },
    {
      id: 'reg-cp',
      prompt: 'What does a CP registry like Consul do during a partition without quorum?',
      options: ['Switches to AP mode', 'Accepts conflicting updates', 'Refuses updates', 'Deletes all instances'],
      answer: 'Refuses updates',
      explanation: 'Never inconsistent, but possibly unavailable.',
      stepId: 'ap-cp',
    },
    {
      id: 'reg-k8s',
      prompt: 'When does a Kubernetes pod start receiving Service traffic?',
      options: ['When liveness passes', 'When its readiness probe passes', 'After a manual registration', 'As soon as the container starts'],
      answer: 'When its readiness probe passes',
      explanation: 'EndpointSlices are updated on readiness.',
      stepId: 'options',
    },
    {
      id: 'reg-readiness',
      prompt: 'What happens when an instance fails its readiness check?',
      options: [
        'It’s removed from rotation but keeps running',
        'It’s restarted',
        'It keeps receiving traffic',
        'It’s deleted from the cluster',
      ],
      answer: 'It’s removed from rotation but keeps running',
      explanation: 'Failing liveness is what restarts it.',
      stepId: 'readiness',
    },
    {
      id: 'reg-deep-readiness',
      prompt: 'Readiness checks the database, and the database blips. What happens?',
      options: [
        'Instances restart and recover faster',
        'Nothing; readiness ignores dependencies',
        'Every instance goes unready at once, turning a partial outage into a total one',
        'Only one instance goes unready',
      ],
      answer: 'Every instance goes unready at once, turning a partial outage into a total one',
      explanation: 'Keep readiness shallow.',
      stepId: 'readiness',
    },
    {
      id: 'reg-startup',
      prompt: 'Why use a startup probe for a slow JVM app?',
      options: [
        'To skip readiness',
        'To make it boot faster',
        'To register it with Eureka',
        'So liveness doesn’t kill it mid-boot',
      ],
      answer: 'So liveness doesn’t kill it mid-boot',
      explanation: 'Liveness only starts once the startup probe passes.',
      stepId: 'readiness',
    },
    {
      id: 'reg-shutdown',
      prompt: 'What is the first thing an instance does on SIGTERM in a graceful shutdown?',
      options: ['Fail readiness', 'Restart', 'Drop in-flight requests', 'Exit immediately'],
      answer: 'Fail readiness',
      explanation: 'Then wait for traffic to stop, finish in-flight requests, and exit.',
      stepId: 'shutdown',
    },
  ],
}
