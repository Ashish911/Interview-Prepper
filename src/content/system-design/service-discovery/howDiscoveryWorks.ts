import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Service Discovery/System Design
 * Masterclass 11 — Service discovery.md, sections "The problem" and
 * "Client-side vs server-side discovery" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const orders: FlowNode = { id: 'orders', name: 'Orders', sub: 'caller', tone: 'violet' }
const registry: FlowNode = { id: 'registry', name: 'Registry', holds: '#1 #2', tone: 'orange' }
const balancer: FlowNode = { id: 'lb', name: 'Balancer', sub: 'or proxy', tone: 'orange' }
const payments = (n: number): FlowNode => ({ id: `p${n}`, name: 'Payments', sub: `#${n}`, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  'client-side': {
    title: 'Client-side discovery',
    nodes: [orders, registry, payments(1), payments(2)],
    arrows: [
      { from: 'orders', to: 'registry', label: 'where is payments?' },
      { from: 'registry', to: 'orders', label: '#1, #2 (cached)' },
      { from: 'orders', to: 'p2', label: 'call chosen instance', tone: 'green' },
    ],
    caption: 'The caller looks up the instances and load-balances itself: no extra hop.',
  },
  'server-side': {
    title: 'Server-side discovery',
    nodes: [orders, balancer, payments(1), payments(2), registry],
    arrows: [
      { from: 'orders', to: 'lb', label: 'payments.internal' },
      { from: 'lb', to: 'p1', label: 'picks an instance', tone: 'green' },
      { from: 'lb', to: 'registry', label: 'watches', later: true },
    ],
    caption: 'The caller hits one stable address; the balancer or proxy picks the instance.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  problem: {
    title: 'Instances churn',
    ends: ['now', 'later'],
    events: [
      { id: 'up', at: 0.05, label: 'register', detail: 'new IP', tone: 'green' },
      { id: 'check', at: 0.3, label: 'health-check', tone: 'blue' },
      { id: 'resolve', at: 0.52, label: 'resolve', detail: '“where is payments?”', tone: 'violet' },
      { id: 'deploy', at: 0.74, label: 'replaced', detail: 'deploy, new IP', tone: 'orange' },
      { id: 'gone', at: 0.95, label: 'deregister', tone: 'rose' },
    ],
    caption: 'Autoscaling, deploys and failures change the addresses constantly, so callers must ask, not hard-code.',
  },
})

const compare = compareVisual({
  registration: {
    title: 'Who registers it',
    sides: [{ name: 'Self', holds: 'app', tone: 'orange' }, { name: 'Third party', holds: 'k8s', tone: 'green' }],
    rows: [
      { id: 'how', label: 'How', values: ['App registers, heartbeats', 'The platform does it'] },
      { id: 'examples', label: 'Examples', values: ['Eureka, Consul agent', 'Kubernetes, ECS + Cloud Map'] },
      { id: 'coupling', label: 'App knows discovery', values: ['Yes: coupled', 'Nothing about it'], win: 1 },
    ],
    caption: 'On Kubernetes you just call payments.prod.svc.cluster.local, but know what happens underneath.',
  },
})

const board = boardVisual({
  'dns-and-default': {
    title: 'Who picks the instance',
    items: [
      { id: 'dns', name: 'DNS-based', detail: 'Any client; stale cached IPs, weak balancing', mark: 'BETWEEN', tone: 'orange', markTone: 'orange' },
      { id: 'platform', name: 'Server-side platform', detail: 'A Kubernetes Service or AWS LB', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
      { id: 'mesh', name: 'Mesh sidecar', detail: 'Smart client-side balancing, no app code', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
    ],
    caption: 'The difference between client-side and server-side is who picks the instance.',
  },
})

export const howDiscoveryWorks: TechnicalTopic = {
  kind: 'technical',
  id: 'how-discovery-works',
  title: 'How Service Discovery Works',
  summary: 'Finding a healthy instance when IPs keep changing: registration, and client-side vs server-side discovery.',
  steps: [
    {
      id: 'problem',
      heading: 'The problem',
      explanation:
        'In the cloud, instances come and go constantly: autoscaling adds them, deploys replace them, failures kill them, and each gets a new IP. Service discovery is how a caller finds a healthy instance of `payments` **right now**, with no hard-coded addresses.\n\nA discovery system must **register** each instance on start, **health-check** it, **deregister** instances that shut down or vanish, and **resolve** “where is payments?” quickly, from every caller, at high volume.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'registration',
      heading: 'Who registers the instance',
      explanation:
        '**Self-registration**: the instance registers itself on startup and sends heartbeats (Netflix Eureka client, Consul agent API). Simple, but couples the app to the registry.\n\n**Third-party registration**: the platform does it. Kubernetes updates Endpoints as pods become ready; ECS registers tasks in AWS Cloud Map or a load balancer target group. Preferred today, because the app knows nothing about discovery.\n\nOn Kubernetes you just call `http://payments.prod.svc.cluster.local`. Interviews still ask, because you need to know what happens underneath when it breaks.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'client-side',
      heading: 'Client-side discovery',
      explanation:
        'The caller queries the registry and **load-balances itself**: Eureka with Spring Cloud LoadBalancer, or gRPC client balancing. No extra network hop, and smart balancing (least-loaded, zone-aware) lives in the client.\n\nThe cost: every language needs a discovery library. The registry is a single point of failure, so clients usually cache it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'server-side',
      heading: 'Server-side discovery',
      explanation:
        'The caller hits **one stable address**, and a load balancer or proxy picks the instance: AWS ALB/NLB, a Kubernetes Service (kube-proxy), Envoy. Clients just use a hostname; the cost is an extra, usually small, hop, and the balancer must be made redundant (the platform does this).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dns-and-default',
      heading: 'DNS, and the modern default',
      explanation:
        '**DNS-based discovery** sits in between: the name resolves to instance IPs (Kubernetes headless services, AWS Cloud Map, Consul DNS). It works with any client, but DNS caching can keep stale IPs alive, and DNS gives little control over load balancing.\n\nThe **modern default** is server-side via the platform (a Kubernetes Service or an AWS load balancer), or a **service mesh sidecar**, which gives client-side smart balancing with no discovery code in your app.',
      callout: { kind: 'key-idea', text: 'The difference between client-side and server-side is who picks the instance.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'disc-jobs',
      prompt: 'Which is NOT one of the four jobs of a discovery system?',
      options: ['Encrypt traffic between services', 'Health-check', 'Resolve', 'Register'],
      answer: 'Encrypt traffic between services',
      explanation: 'Register, health-check, deregister and resolve.',
      stepId: 'problem',
    },
    {
      id: 'disc-third-party',
      prompt: 'Why is third-party registration preferred today?',
      options: [
        'It makes the registry unnecessary',
        'It removes the need for health checks',
        'The platform registers instances, so the app knows nothing about discovery',
        'It’s the only way to use DNS',
      ],
      answer: 'The platform registers instances, so the app knows nothing about discovery',
      explanation: 'Kubernetes updates Endpoints as pods become ready; ECS registers tasks for you.',
      stepId: 'registration',
    },
    {
      id: 'disc-who-picks',
      prompt: 'What is the core difference between client-side and server-side discovery?',
      options: ['Whether HTTPS is used', 'Who picks the instance', 'The programming language', 'Whether there is a registry'],
      answer: 'Who picks the instance',
      explanation: 'The caller picks in client-side; a balancer or proxy picks in server-side.',
      stepId: 'dns-and-default',
    },
    {
      id: 'disc-client-cost',
      prompt: 'What is a drawback of client-side discovery?',
      options: [
        'Clients can’t cache results',
        'It can’t do zone-aware balancing',
        'Each language needs a discovery library',
        'It always adds an extra network hop',
      ],
      answer: 'Each language needs a discovery library',
      explanation: 'In return there’s no extra hop and the client can balance smartly.',
      stepId: 'client-side',
    },
    {
      id: 'disc-server-example',
      prompt: 'Which is an example of server-side discovery?',
      options: ['A Kubernetes Service via kube-proxy', 'gRPC client balancing', 'A hard-coded IP list', 'Eureka with Spring Cloud LoadBalancer'],
      answer: 'A Kubernetes Service via kube-proxy',
      explanation: 'Also AWS ALB/NLB and Envoy: the caller uses one stable address.',
      stepId: 'server-side',
    },
    {
      id: 'disc-dns',
      prompt: 'What is the main risk of DNS-based discovery?',
      options: [
        'It can’t resolve more than one IP',
        'It only works in Java',
        'DNS caching can keep stale IPs alive',
        'It needs a sidecar',
      ],
      answer: 'DNS caching can keep stale IPs alive',
      explanation: 'It works with any client, but gives little control over load balancing.',
      stepId: 'dns-and-default',
    },
  ],
}
