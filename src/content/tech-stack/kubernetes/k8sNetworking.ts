import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 3, with Questions from its interview bank, Q14–20 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  'request-path': {
    title: 'A request’s path',
    nodes: [
      { id: 'lb', name: 'Cloud LB', tone: 'paper' },
      { id: 'gateway', name: 'Gateway', sub: 'host + path', tone: 'violet' },
      { id: 'service', name: 'Service', sub: 'stable VIP', tone: 'blue' },
      { id: 'pod', name: 'Pod', sub: 'ready only', tone: 'green' },
    ],
    arrows: [
      { from: 'lb', to: 'gateway', label: 'DNS resolves here' },
      { from: 'gateway', to: 'service', label: 'route matches' },
      { from: 'service', to: 'pod', label: 'kube-proxy or CNI picks a pod' },
    ],
    caption: 'Every pod gets its own IP and can reach every other without NAT. A Service gives changing pods one stable name.',
  },
})

const board = boardVisual({
  'service-types': {
    title: 'Service types',
    items: [
      { id: 'clusterip', name: 'ClusterIP', detail: 'Inside the cluster: the default', tone: 'blue' },
      { id: 'nodeport', name: 'NodePort', detail: 'Each node, port 30000–32767: rarely direct', tone: 'paper' },
      { id: 'lb', name: 'LoadBalancer', detail: 'A cloud LB: one service, or the Gateway', tone: 'orange' },
      { id: 'external', name: 'ExternalName', detail: 'A DNS alias to an outside name', tone: 'violet' },
      { id: 'headless', name: 'Headless', detail: 'clusterIP: None: each pod’s IP', tone: 'green' },
    ],
    caption: 'Only pods passing their readiness probe receive traffic; EndpointSlices track them.',
  },
})

const compare = compareVisual({
  'ingress-gateway': {
    title: 'Ingress or Gateway API',
    sides: [{ name: 'Ingress', holds: 'IN', tone: 'paper' }, { name: 'Gateway API', holds: 'GW', tone: 'green' }],
    rows: [
      { id: 'advanced', label: 'Advanced routing', values: ['Annotations', 'Built in'], win: 1 },
      { id: 'roles', label: 'Ownership', values: ['One resource', 'Gateway + HTTPRoutes'], win: 1 },
      { id: 'split', label: 'Traffic splitting', values: ['Controller-specific', 'Weights built in'], win: 1 },
      { id: 'status', label: 'Status', values: ['ingress-nginx retired', 'The successor'], win: 1 },
    ],
    caption: 'The platform team owns the Gateway; app teams own their HTTPRoutes.',
  },
})

export const k8sNetworking: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-networking',
  title: 'Services, Ingress and the Gateway API',
  summary: 'The networking rules, Service types, cluster DNS, Ingress against Gateway API, and tracing a request.',
  steps: [
    {
      id: 'request-path',
      heading: 'Three networking rules',
      explanation:
        'Every pod gets its own IP; every pod can reach every other without NAT; and a **Service** gives a changing set of pods one stable virtual IP and DNS name. External traffic enters through a load balancer and a Gateway or Ingress.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'service-types',
      heading: 'Service types',
      explanation:
        '`ClusterIP` is for service-to-service calls. `LoadBalancer` makes the cloud controller create a load balancer. A **headless** Service returns each pod’s IP, for StatefulSets and client-side balancing.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'service-yaml',
      heading: 'A Service and its DNS',
      explanation:
        'The selector picks the backends. **CoreDNS** names it `orders-api` in the same namespace, `orders-api.shop` from another, and `orders-api.shop.svc.cluster.local` in full: Kubernetes’ answer to Eureka.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: v1
kind: Service
metadata: { name: orders-api, namespace: shop }
spec:
  selector: { app: orders-api }      # every ready pod with this label
  ports: [{ port: 80, targetPort: 8080 }]`,
      },
    },
    {
      id: 'ingress-gateway',
      heading: 'Ingress and the Gateway API',
      explanation:
        '**Ingress** needs a controller and relies on its annotations for anything advanced; the community ingress-nginx controller was retired in 2026. The **Gateway API** is its role-oriented, portable successor, with header matching and weighted splitting built in.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'httproute',
      heading: 'A weighted canary',
      explanation:
        'An `HTTPRoute` attaches to a shared Gateway and sends 10% of `/orders` traffic to the canary. On AWS the Load Balancer Controller provisions ALBs; on GKE, the GKE Gateway controller provisions Google load balancers.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: orders, namespace: shop }
spec:
  parentRefs: [{ name: public-gateway, namespace: infra }]
  hostnames: ["api.example.com"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /orders } }]
      backendRefs:
        - { name: orders-api, port: 80, weight: 90 }
        - { name: orders-api-canary, port: 80, weight: 10 }`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-net-why-service',
      prompt: 'Why call a Service instead of a pod’s IP?',
      options: ['Pod IPs are private', 'Pod IPs change on every restart; a Service gives a stable IP and name', 'Pods have no IP', 'Services are faster'],
      answer: 'Pod IPs change on every restart; a Service gives a stable IP and name',
      explanation: 'Never hard-code a pod’s IP.',
      stepId: 'request-path',
    },
    {
      id: 'k8s-net-clusterip',
      prompt: 'Which Service type is reachable only inside the cluster?',
      options: ['LoadBalancer', 'ExternalName', 'NodePort', 'ClusterIP'],
      answer: 'ClusterIP',
      explanation: 'It is the default, for service-to-service calls.',
      stepId: 'service-types',
    },
    {
      id: 'k8s-net-headless',
      prompt: 'What does a headless Service (clusterIP: None) return from DNS?',
      options: ['One virtual IP', 'Each pod’s IP', 'Nothing', 'The node’s IP'],
      answer: 'Each pod’s IP',
      explanation: 'StatefulSets and client-side load balancing use it.',
      stepId: 'service-types',
    },
    {
      id: 'k8s-net-ready',
      prompt: 'Which pods behind a Service receive traffic?',
      options: ['Only those passing their readiness probe', 'Only those on the same node', 'All running pods', 'Only the newest'],
      answer: 'Only those passing their readiness probe',
      explanation: 'EndpointSlices track the ready backends.',
      stepId: 'service-types',
    },
    {
      id: 'k8s-net-dns',
      prompt: 'From namespace web, how do you call the orders-api Service in namespace shop?',
      options: ['shop/orders-api', 'orders-api.shop', 'localhost/orders-api', 'orders-api'],
      answer: 'orders-api.shop',
      explanation: 'Plain orders-api works only within the same namespace.',
      stepId: 'service-yaml',
    },
    {
      id: 'k8s-net-gateway',
      prompt: 'What does the Gateway API offer over Ingress?',
      options: ['No need for a controller', 'Role-oriented resources with header matching and weighted splits built in', 'TCP only', 'Faster pods'],
      answer: 'Role-oriented resources with header matching and weighted splits built in',
      explanation: 'Ingress relies on controller-specific annotations.',
      stepId: 'ingress-gateway',
    },
    {
      id: 'k8s-net-canary',
      prompt: 'How do you send 10% of traffic to a canary with the Gateway API?',
      options: ['Run 10% more pods', 'Weighted backendRefs on an HTTPRoute', 'A NodePort', 'An init container'],
      answer: 'Weighted backendRefs on an HTTPRoute',
      explanation: 'Weights of 90 and 10 split the traffic.',
      stepId: 'httproute',
    },
  ],
}
