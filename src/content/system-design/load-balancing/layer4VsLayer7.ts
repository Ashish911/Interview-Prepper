import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Load Balancing/Load balancing
 * masterclass.md, sections "Layer 4 vs layer 7" and "Load balancing on AWS"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', tone: 'violet' }
const alb: FlowNode = { id: 'alb', name: 'ALB', sub: 'layer 7', tone: 'orange' }
const nlb = (holds?: string): FlowNode => ({ id: 'nlb', name: 'NLB', sub: 'layer 4', holds, tone: 'orange' })

const frames: Record<string, FlowFrame> = {
  l4: {
    title: 'Layer 4: by connection',
    nodes: [client, nlb(), { id: 't1', name: 'Target 1', tone: 'blue' }, { id: 't2', name: 'Target 2', tone: 'blue' }],
    arrows: [
      { from: 'client', to: 'nlb', label: 'TCP connection' },
      { from: 'nlb', to: 't1', label: 'whole connection' },
    ],
    caption: 'It never reads the request. The connection goes to one target, chosen by a hash of the 5-tuple.',
  },
  'l7-routing': {
    title: 'Layer 7: path routing',
    nodes: [
      client,
      alb,
      { id: 'api', name: 'API service', tone: 'blue' },
      { id: 'img', name: 'Images', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'alb', label: 'GET /api/orders' },
      { from: 'alb', to: 'api', label: '/api/* rule' },
      { from: 'client', to: 'alb', label: 'GET /images/1.png' },
      { from: 'alb', to: 'img', label: '/images/* rule' },
    ],
    caption: 'It reads the HTTP request, so it can route each path to a different service.',
  },
  'fixed-ips': {
    title: 'Fixed IPs + L7 routing',
    nodes: [client, nlb('EIPs'), alb, { id: 'app', name: 'Services', tone: 'blue' }],
    arrows: [
      { from: 'client', to: 'nlb', label: 'allow-listed IP' },
      { from: 'nlb', to: 'alb', label: 'ALB target group' },
      { from: 'alb', to: 'app', label: 'path routing' },
    ],
    caption: 'The NLB gives static Elastic IPs; the ALB behind it keeps the layer 7 routing.',
  },
  'typical-setup': {
    title: 'Typical AWS setup',
    nodes: [
      { id: 'r53', name: 'Route 53', sub: 'alias', tone: 'paper' },
      { id: 'cf', name: 'CloudFront', sub: '+ WAF', tone: 'orange' },
      { id: 'alb', name: 'ALB', sub: '3 AZs', tone: 'orange' },
      { id: 'ecs', name: 'ECS', sub: 'services', tone: 'blue' },
      { id: 'rds', name: 'RDS', sub: 'via RDS Proxy', tone: 'green' },
    ],
    arrows: [
      { from: 'r53', to: 'cf', label: 'resolve' },
      { from: 'cf', to: 'alb', label: 'origin' },
      { from: 'alb', to: 'ecs', label: 'target group' },
      { from: 'ecs', to: 'rds', label: 'pooled connections' },
    ],
    caption: 'DNS, then the edge with a WAF, then a public ALB across three AZs, then the services.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'l4-vs-l7': {
    title: 'Connection or request',
    sides: [{ name: 'Layer 4', holds: 'L4', tone: 'blue' }, { name: 'Layer 7', holds: 'L7', tone: 'violet' }],
    rows: [
      { id: 'sees', label: 'Sees', values: ['Connections', 'HTTP requests'] },
      { id: 'routes', label: 'Routes on', values: ['IP address and port', 'Path, host, headers'] },
      { id: 'speed', label: 'Raw speed', values: ['Fastest', 'Reads every request'], win: 0 },
      { id: 'use', label: 'Use it for', values: ['Non-HTTP, static IPs', 'Web apps and APIs'] },
    ],
    caption: 'L4 sees connections. L7 sees requests, so it can route on what they say.',
  },
  global: {
    title: 'Across Regions',
    sides: [{ name: 'Route 53', holds: 'DNS', tone: 'orange' }, { name: 'Accelerator', holds: 'IP', tone: 'green' }],
    rows: [
      { id: 'entry', label: 'Clients get', values: ['A Region’s address', 'Two static anycast IPs'] },
      { id: 'picks', label: 'Picks by', values: ['Latency, geo, weight', 'Nearest edge'] },
      { id: 'path', label: 'Then travels', values: ['The public internet', 'The AWS backbone'], win: 1 },
      { id: 'failover', label: 'Failover', values: ['As slow as DNS TTLs', 'No wait on DNS'], win: 1 },
    ],
    caption: 'Clients cache DNS answers for the TTL, so DNS failover is never instant.',
  },
})

const board = boardVisual({
  'aws-choice': {
    title: 'Choosing on AWS',
    items: [
      { id: 'alb', name: 'ALB', detail: 'HTTP(S), HTTP/2, gRPC, WebSockets', mark: 'L7', tone: 'violet', markTone: 'violet' },
      { id: 'nlb', name: 'NLB', detail: 'TCP, UDP, TLS; PrivateLink; static IP per AZ', mark: 'L4', tone: 'blue', markTone: 'blue' },
      { id: 'gwlb', name: 'GWLB', detail: 'Only for third-party firewalls, inspection', mark: 'L3', tone: 'orange', markTone: 'orange' },
      { id: 'classic', name: 'Classic', detail: 'Legacy only', mark: 'LEGACY', tone: 'paper', dim: true },
    ],
    caption: 'Self-hosted: NGINX, HAProxy, Envoy or Traefik at L7; HAProxy, Envoy TCP mode or LVS at L4.',
  },
})

export const layer4VsLayer7: TechnicalTopic = {
  kind: 'technical',
  id: 'layer-4-vs-layer-7',
  title: 'Layer 4 vs Layer 7',
  summary: 'Routing by connection or by request, and which AWS load balancer fits which job.',
  steps: [
    {
      id: 'l4-vs-l7',
      heading: 'Connection or request',
      explanation:
        'A **layer 4** load balancer routes by IP address and port, without reading the request. A **layer 7** load balancer reads the HTTP request and routes on its content.\n\nUse **L7 for web apps and APIs**, and **L4 for raw speed, non-HTTP protocols or static IPs**.',
      callout: { kind: 'key-idea', text: 'L4 sees connections. L7 sees requests.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'l4',
      heading: 'Layer 4: transport',
      explanation:
        'It sees source and destination IP and port, TCP or UDP, and routes each connection by a **hash of the 5-tuple**. TLS passes through, or terminates at the load balancer.\n\nVery low overhead and millions of connections. Any TCP or UDP protocol: databases, MQTT, game servers, gRPC as opaque TCP. It offers **static IPs** and **preserves the client IP**. On AWS: the **Network Load Balancer** (NLB).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'l7-routing',
      heading: 'Layer 7: application',
      explanation:
        'It sees the URL path, host, headers, cookies, method and query string, so it can route by **path** (`/api/*`), **host** (`admin.example.com`), **header**, or **weight** for a canary. It terminates TLS and inspects the request.\n\nIt adds redirects, fixed responses, authentication, WAF and sticky cookies, at more processing per request. On AWS: the **Application Load Balancer** (ALB).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'aws-choice',
      heading: 'Choosing on AWS',
      explanation:
        '**ALB**: HTTP, HTTPS, HTTP/2, gRPC and WebSockets in front of EC2, ECS, EKS or Lambda. **NLB**: TCP, UDP and TLS at very high throughput, PrivateLink services, a static or Elastic IP per AZ. **GWLB**: only to send traffic through third-party firewalls and inspection appliances. **Classic**: legacy only.\n\nSelf-hosted: NGINX, HAProxy, Envoy or Traefik at L7; HAProxy or Envoy in TCP mode, or LVS, at L4.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'global',
      heading: 'Across Regions',
      explanation:
        '**Route 53 routing policies** choose a Region by latency, geography, weight or failover. Clients cache answers for the TTL, so failover is only as fast as that.\n\n**Global Accelerator** gives two **static anycast IPs**. Traffic joins the AWS backbone at the nearest edge, and failover doesn’t wait for DNS TTLs.',
      callout: { kind: 'watch-out', text: 'DNS failover isn’t instant: TTLs and client caching slow it down.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'fixed-ips',
      heading: 'Fixed IPs and path routing',
      explanation:
        'A client insists on allow-listing fixed IPs for your HTTPS API, but you need path-based routing.\n\nPut an **NLB with Elastic IPs in front of an ALB** (an ALB-type target group), or Global Accelerator’s static anycast IPs in front of the ALB. The ALB keeps the L7 routing.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'typical-setup',
      heading: 'A typical production setup',
      explanation:
        'Route 53 alias, then **CloudFront with WAF**, then a public **ALB across three AZs**, then ECS services or an Auto Scaling group.\n\nAn internal ALB or service discovery sits between microservices, and **RDS Proxy** pools database connections.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'l4l7-sees',
      prompt: 'What can a layer 4 load balancer route on?',
      options: [
        'IP addresses and ports',
        'Cookies and headers',
        'The URL path',
        'The HTTP method',
      ],
      answer: 'IP addresses and ports',
      explanation: 'L4 never reads the request. Paths, headers, cookies and methods are layer 7.',
      stepId: 'l4-vs-l7',
    },
    {
      id: 'l4l7-path',
      prompt: 'You need `/api/*` on one service and `/images/*` on another. Which load balancer?',
      options: ['ALB (layer 7)', 'NLB (layer 4)', 'Route 53 weighted records', 'GWLB'],
      answer: 'ALB (layer 7)',
      explanation: 'Path-based routing needs the load balancer to read the HTTP request.',
      stepId: 'l7-routing',
    },
    {
      id: 'l4l7-mqtt',
      prompt: 'Which load balancer fits an MQTT broker or a UDP game server?',
      options: ['Classic Load Balancer', 'CloudFront', 'NLB (layer 4)', 'ALB (layer 7)'],
      answer: 'NLB (layer 4)',
      explanation: 'L4 handles any TCP or UDP protocol with very low overhead.',
      stepId: 'l4',
    },
    {
      id: 'l4l7-gwlb',
      prompt: 'When do you use a Gateway Load Balancer?',
      options: [
        'For multi-Region failover',
        'For path-based routing',
        'For WebSockets',
        'To send traffic through third-party firewall or inspection appliances',
      ],
      answer: 'To send traffic through third-party firewall or inspection appliances',
      explanation: 'It’s transparent and works through route tables, so apps never address it directly.',
      stepId: 'aws-choice',
    },
    {
      id: 'l4l7-dns-failover',
      prompt: 'Why is Route 53 failover not instant?',
      options: [
        'It needs a manual approval',
        'Route 53 only checks health once an hour',
        'Clients cache DNS answers for the TTL',
        'DNS can’t route by health',
      ],
      answer: 'Clients cache DNS answers for the TTL',
      explanation: 'Global Accelerator avoids this: its anycast IPs don’t change, so failover doesn’t wait for TTLs.',
      stepId: 'global',
    },
    {
      id: 'l4l7-ga',
      prompt: 'What does Global Accelerator give you?',
      options: [
        'Two static anycast IPs, with traffic on the AWS backbone from the nearest edge',
        'A cache at every edge location',
        'Path-based routing between Regions',
        'A layer 7 WAF',
      ],
      answer: 'Two static anycast IPs, with traffic on the AWS backbone from the nearest edge',
      explanation: 'It’s a layer 4, anycast entry point with fast failover.',
      stepId: 'global',
    },
    {
      id: 'l4l7-fixed',
      prompt: 'A client needs fixed IPs to allow-list, and you need path-based routing. What do you build?',
      options: [
        'An NLB with Elastic IPs in front of an ALB',
        'Route 53 latency records',
        'A Classic Load Balancer',
        'An ALB with Elastic IPs',
      ],
      answer: 'An NLB with Elastic IPs in front of an ALB',
      explanation: 'The NLB provides the static IPs and the ALB keeps the L7 routing. Global Accelerator in front of the ALB also works.',
      stepId: 'fixed-ips',
    },
    {
      id: 'l4l7-classic',
      prompt: 'Should a new application use the Classic Load Balancer?',
      options: [
        'Only for static IPs',
        'Yes, for gRPC',
        'No: it’s legacy only',
        'Yes: it handles both layer 4 and 7',
      ],
      answer: 'No: it’s legacy only',
      explanation: 'It isn’t recommended for new applications. Choose an ALB or NLB.',
      stepId: 'aws-choice',
    },
  ],
}
