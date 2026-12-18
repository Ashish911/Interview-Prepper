import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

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
}

const flow = cacheFlowVisual(frames)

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
    },
    {
      id: 'options',
      heading: 'Registries to know',
      explanation:
        '**Kubernetes** (etcd + EndpointSlices + CoreDNS): pods register when their readiness probe passes; Services give stable virtual IPs and DNS names. **AWS Cloud Map**: managed DNS or API discovery for ECS, EKS and Lambda. **Consul**: CP (Raft), an agent per node, health checks, DNS and HTTP, key–value config and a mesh. **Eureka**: AP with peer replication, clients cache the registry, common in older Spring Cloud stacks. **etcd / ZooKeeper**: consensus stores used as building blocks.',
    },
    {
      id: 'ap-cp',
      heading: 'AP vs CP registries',
      explanation:
        'A **CP** registry (Consul, etcd) refuses updates without a quorum: never inconsistent, but possibly unavailable during a partition. An **AP** registry (Eureka) keeps answering with possibly stale data.\n\nFor discovery, slightly stale is usually better than nothing, which is why clients cache.',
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
        'A 3- or 5-node consensus cluster, with clients caching results',
        'A single large server',
        'A nightly backup',
        'By putting it behind a CDN',
      ],
      answer: 'A 3- or 5-node consensus cluster, with clients caching results',
      explanation: 'Every call depends on it, so a blip mustn’t stop traffic.',
      stepId: 'registry',
    },
    {
      id: 'reg-ap',
      prompt: 'Why is slightly stale discovery data usually acceptable?',
      options: [
        'An answer that may be stale beats no answer at all',
        'Instances never change IP',
        'Clients verify every IP with the registry first',
        'Discovery data is always consistent anyway',
      ],
      answer: 'An answer that may be stale beats no answer at all',
      explanation: 'Which is why clients cache, and why AP registries like Eureka exist.',
      stepId: 'ap-cp',
    },
    {
      id: 'reg-cp',
      prompt: 'What does a CP registry like Consul do during a partition without quorum?',
      options: ['Refuses updates', 'Accepts conflicting updates', 'Deletes all instances', 'Switches to AP mode'],
      answer: 'Refuses updates',
      explanation: 'Never inconsistent, but possibly unavailable.',
      stepId: 'ap-cp',
    },
    {
      id: 'reg-k8s',
      prompt: 'When does a Kubernetes pod start receiving Service traffic?',
      options: ['When its readiness probe passes', 'As soon as the container starts', 'When liveness passes', 'After a manual registration'],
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
        'It’s deleted from the cluster',
        'It keeps receiving traffic',
      ],
      answer: 'It’s removed from rotation but keeps running',
      explanation: 'Failing liveness is what restarts it.',
      stepId: 'readiness',
    },
    {
      id: 'reg-deep-readiness',
      prompt: 'Readiness checks the database, and the database blips. What happens?',
      options: [
        'Every instance goes unready at once, turning a partial outage into a total one',
        'Only one instance goes unready',
        'Nothing; readiness ignores dependencies',
        'Instances restart and recover faster',
      ],
      answer: 'Every instance goes unready at once, turning a partial outage into a total one',
      explanation: 'Keep readiness shallow.',
      stepId: 'readiness',
    },
    {
      id: 'reg-startup',
      prompt: 'Why use a startup probe for a slow JVM app?',
      options: [
        'So liveness doesn’t kill it mid-boot',
        'To make it boot faster',
        'To skip readiness',
        'To register it with Eureka',
      ],
      answer: 'So liveness doesn’t kill it mid-boot',
      explanation: 'Liveness only starts once the startup probe passes.',
      stepId: 'readiness',
    },
    {
      id: 'reg-shutdown',
      prompt: 'What is the first thing an instance does on SIGTERM in a graceful shutdown?',
      options: ['Fail readiness', 'Exit immediately', 'Restart', 'Drop in-flight requests'],
      answer: 'Fail readiness',
      explanation: 'Then wait for traffic to stop, finish in-flight requests, and exit.',
      stepId: 'shutdown',
    },
  ],
}
