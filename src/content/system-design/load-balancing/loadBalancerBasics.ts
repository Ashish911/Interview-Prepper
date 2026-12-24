import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Load Balancing/Load balancing
 * masterclass.md, sections "What a load balancer does" and "Architecture: the
 * request path" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', tone: 'violet' }
const lb: FlowNode = { id: 'lb', name: 'Load balancer', sub: 'one DNS name', tone: 'orange' }
const az = (letter: string, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({
  id: `az${letter}`,
  name: `App · AZ ${letter}`,
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  'front-door': {
    title: 'One front door',
    nodes: [client, lb, az('a'), az('b'), az('c')],
    arrows: [
      { from: 'client', to: 'lb', label: 'HTTPS' },
      { from: 'lb', to: 'aza', label: 'request 1' },
      { from: 'lb', to: 'azb', label: 'request 2' },
      { from: 'lb', to: 'azc', label: 'request 3' },
    ],
    caption: 'Clients see one name, while instances come and go behind it.',
  },
  health: {
    title: 'Health management',
    nodes: [client, lb, az('a'), az('b', 'failing', 'rose'), az('c')],
    arrows: [
      { from: 'lb', to: 'azb', label: 'health check fails', tone: 'rose', later: true },
      { from: 'lb', to: 'aza', label: 'traffic' },
      { from: 'lb', to: 'azc', label: 'traffic' },
    ],
    caption: 'An instance that fails its checks gets no traffic until it recovers.',
  },
  'request-path': {
    title: 'The request path',
    nodes: [
      client,
      { id: 'dns', name: 'DNS', tone: 'paper' },
      lb,
      { id: 'app', name: 'App', sub: 'stateless', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'shared state', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'dns', label: 'resolve name' },
      { from: 'client', to: 'lb', label: 'request' },
      { from: 'lb', to: 'app', label: 'healthy instance' },
      { from: 'app', to: 'db', label: 'read / write' },
    ],
    caption: 'Any stateless instance can serve the request. The database is the shared stateful tier.',
  },
  'az-loss': {
    title: 'Losing an AZ',
    nodes: [lb, az('a'), az('b', 'AZ down', 'muted'), az('c'), { id: 'db', name: 'Database', tone: 'green' }],
    arrows: [
      { from: 'lb', to: 'aza', label: 'traffic' },
      { from: 'lb', to: 'azc', label: 'traffic' },
    ],
    caption: 'The load balancer runs a node in each AZ, so a lost zone costs capacity, not the entry point.',
  },
  'offload-route': {
    title: 'Offload and route',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'alb', name: 'ALB', sub: 'WAF, OIDC', holds: 'TLS', tone: 'orange' },
      { id: 'api', name: 'API', tone: 'blue' },
      { id: 'images', name: 'Images', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'alb', label: 'HTTPS' },
      { from: 'alb', to: 'api', label: '/api' },
      { from: 'alb', to: 'images', label: '/images', tone: 'green' },
    ],
    caption: 'It ends TLS, compresses and speaks HTTP/2 for the app, then routes each path to its own service.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  'where-they-appear': {
    title: 'Balancers everywhere',
    layers: [
      { id: 'client', name: 'Client-side', note: 'DB drivers, gRPC clients', tone: 'paper' },
      { id: 'mesh', name: 'Mesh / internal LB', note: 'Between microservices', tone: 'green' },
      { id: 'public', name: 'Public LB', note: 'Between instances', tone: 'blue' },
      { id: 'edge', name: 'Edge / CDN', note: 'Between points of presence', tone: 'violet' },
      { id: 'dns', name: 'DNS', note: 'Between Regions', tone: 'orange' },
    ],
    caption: 'A request can be balanced five times on its way in, each layer choosing among the one below.',
  },
})

export const loadBalancerBasics: TechnicalTopic = {
  kind: 'technical',
  id: 'what-a-load-balancer-does',
  title: 'What a Load Balancer Does',
  summary: 'The five jobs of the front door, where balancers sit, and the request path.',
  steps: [
    {
      id: 'front-door',
      heading: 'The front door',
      explanation:
        'A **load balancer** is the single front door that spreads incoming requests across a pool of healthy servers. It’s what makes **horizontal scaling** and **zero-downtime deploys** possible.\n\nIt does **distribution**, so no single instance is overwhelmed, and gives **one stable entry point**: clients see one DNS name while instances come and go with autoscaling and deploys.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'health',
      heading: 'Health management',
      explanation:
        'It stops sending traffic to instances that **fail health checks**, and brings them back when they recover.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'offload-route',
      heading: 'Offloading and routing',
      explanation:
        '**Offloading work**: it terminates TLS, compresses responses, and handles HTTP/2 or gRPC so the app doesn’t have to.\n\n**Routing and security**: it sends `/api` to one service and `/images` to another, can authenticate users (OIDC, Cognito), and works with a WAF to block bad traffic.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'where-they-appear',
      heading: 'Balancers at every layer',
      explanation:
        'Load balancing happens at several layers of a typical system: **DNS** between Regions, the **edge or CDN** between points of presence, the **public load balancer** between instances, the **service mesh or internal load balancer** between microservices, and **client-side** balancing in database drivers and gRPC clients.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'request-path',
      heading: 'The request path',
      explanation:
        'A request resolves a DNS name, reaches the load balancer, and goes to **one healthy instance** in any availability zone. Because instances are stateless, any of them can serve any request.\n\nThe database is the shared stateful tier behind the app, which is why it’s scaled separately.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'az-loss',
      heading: 'Not a single point of failure',
      explanation:
        'The load balancer runs a node in each AZ, so losing a whole zone removes capacity but not the entry point.\n\nThe load balancer itself must not be a single point of failure. **Managed** load balancers run across several AZs. **Self-hosted** ones need an active/passive pair with a floating IP (keepalived/VRRP), or DNS across several nodes.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'lb-enables',
      prompt: 'What does a load balancer make possible?',
      options: [
        'Strongly consistent reads',
        'Schema migrations without locks',
        'Horizontal scaling and zero-downtime deploys',
        'Vertical scaling without restarts',
      ],
      answer: 'Horizontal scaling and zero-downtime deploys',
      explanation: 'One front door spreads traffic across a pool, so instances can be added, removed and replaced behind it.',
      stepId: 'front-door',
    },
    {
      id: 'lb-stable-entry',
      prompt: 'Why don’t clients notice when autoscaling adds or removes instances?',
      options: [
        'They only ever see the load balancer’s one DNS name',
        'Instances share one IP address',
        'Autoscaling pauses traffic while it runs',
        'Each client caches every instance IP',
      ],
      answer: 'They only ever see the load balancer’s one DNS name',
      explanation: 'One stable entry point is one of the load balancer’s five jobs.',
      stepId: 'front-door',
    },
    {
      id: 'lb-unhealthy',
      prompt: 'An instance starts failing its health checks. What does the load balancer do?',
      options: [
        'Removes it from the account',
        'Sends it only health checks and half its usual traffic',
        'Restarts it',
        'Stops sending it traffic, and brings it back when it recovers',
      ],
      answer: 'Stops sending it traffic, and brings it back when it recovers',
      explanation: 'Health management routes around failing targets; replacing them is another system’s job.',
      stepId: 'health',
    },
    {
      id: 'lb-offload',
      prompt: 'Which is an example of the load balancer offloading work from the app?',
      options: ['Storing user sessions', 'Terminating TLS', 'Running database migrations', 'Rendering HTML templates'],
      answer: 'Terminating TLS',
      explanation: 'It also compresses responses and handles HTTP/2 or gRPC so the app doesn’t have to.',
      stepId: 'offload-route',
    },
    {
      id: 'lb-client-side',
      prompt: 'Where does client-side load balancing typically happen?',
      options: [
        'In Route 53',
        'In the browser’s HTTP cache',
        'In the CDN’s edge locations',
        'In database drivers and gRPC clients',
      ],
      answer: 'In database drivers and gRPC clients',
      explanation: 'DNS balances between Regions and the CDN between points of presence; client-side balancing lives in the caller.',
      stepId: 'where-they-appear',
    },
    {
      id: 'lb-az-loss',
      prompt: 'A whole availability zone goes down behind a managed load balancer. What happens?',
      options: [
        'The site goes down until the AZ returns',
        'The load balancer moves to a new Region',
        'Clients must switch to a new DNS name',
        'Capacity drops, but the entry point stays up',
      ],
      answer: 'Capacity drops, but the entry point stays up',
      explanation: 'The load balancer runs a node in each AZ, so losing one zone doesn’t remove the front door.',
      stepId: 'az-loss',
    },
    {
      id: 'lb-self-hosted-spof',
      prompt: 'How does a self-hosted load balancer avoid being a single point of failure?',
      options: [
        'An active/passive pair with a floating IP (keepalived/VRRP), or DNS across several nodes',
        'A bigger instance',
        'Sticky sessions',
        'A deep health check',
      ],
      answer: 'An active/passive pair with a floating IP (keepalived/VRRP), or DNS across several nodes',
      explanation: 'Managed load balancers already run across several AZs.',
      stepId: 'az-loss',
    },
  ],
}
