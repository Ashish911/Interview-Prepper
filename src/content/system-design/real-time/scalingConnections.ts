import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Real Time/System Design Masterclass 5 —
 * Real-time updates.md, section "Scaling connections" (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const sender: FlowNode = { id: 'sender', name: 'Sender', tone: 'violet' }
const gw = (n: number, holds?: string): FlowNode => ({ id: `gw${n}`, name: `Gateway ${n}`, sub: 'holds sockets', holds, tone: 'orange' })
const recipient: FlowNode = { id: 'recipient', name: 'User 42', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  backplane: {
    title: 'Pub/sub backplane',
    nodes: [sender, gw(1), { id: 'bus', name: 'Backplane', sub: 'Redis Pub/Sub', tone: 'blue' }, gw(2, 'user 42'), recipient],
    arrows: [
      { from: 'sender', to: 'gw1', label: 'message for 42' },
      { from: 'gw1', to: 'bus', label: 'publish user:42' },
      { from: 'bus', to: 'gw2', label: 'subscriber of user:42' },
      { from: 'gw2', to: 'recipient', label: 'push', tone: 'green' },
    ],
    caption: 'The sender and recipient sit on different gateways; the backplane bridges them.',
  },
  registry: {
    title: 'Connection registry',
    nodes: [{ id: 'backend', name: 'Backend', tone: 'blue' }, { id: 'redis', name: 'Registry', sub: 'Redis', holds: '42→gw2', tone: 'paper' }, gw(2, 'user 42'), recipient],
    arrows: [
      { from: 'backend', to: 'redis', label: 'where is user 42?' },
      { from: 'backend', to: 'gw2', label: 'send directly' },
      { from: 'gw2', to: 'recipient', label: 'push', tone: 'green' },
    ],
    caption: 'Look up the user’s gateway and send straight to it: lower fan-out cost, more bookkeeping.',
  },
  'reconnect-storm': {
    title: 'Reconnect storm',
    nodes: [{ id: 'clients', name: '300k clients', tone: 'violet' }, gw(1, 'restart'), gw(2, 'flooded')],
    arrows: [
      { from: 'clients', to: 'gw2', label: 'all reconnect at once', tone: 'rose' },
      { from: 'clients', to: 'gw2', label: 'backoff + jitter instead', later: true, tone: 'green' },
    ],
    caption: 'Drain gradually, and have clients reconnect with exponential backoff and random jitter.',
  },
  'gateway-tier': {
    title: 'Thin connection tier',
    nodes: [
      { id: 'clients', name: 'Clients', tone: 'violet' },
      { id: 'gateway', name: 'Gateway', holds: 'sockets', tone: 'blue' },
      { id: 'pubsub', name: 'Pub/sub', tone: 'orange' },
      { id: 'backend', name: 'Backend', holds: 'logic', tone: 'green' },
    ],
    arrows: [
      { from: 'clients', to: 'gateway', label: 'WebSocket' },
      { from: 'backend', to: 'pubsub', label: 'publish' },
      { from: 'pubsub', to: 'gateway', label: 'deliver', tone: 'orange' },
    ],
    caption: 'Event-loop servers hold idle sockets cheaply; memory per connection and file descriptors run out first.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  'connect-auth': {
    title: 'Connect, stay alive',
    events: [
      { id: 'upgrade', at: 0.04, label: 'upgrade', tone: 'blue' },
      { id: 'jwt', at: 0.2, label: 'JWT, 1st msg', detail: 'no upgrade headers', tone: 'violet' },
      { id: 'register', at: 0.38, label: 'register', detail: 'userId → gatewayId', tone: 'orange' },
      { id: 'hb1', at: 0.6, label: 'heartbeat', tone: 'green' },
      { id: 'hb2', at: 0.8, label: 'heartbeat', tone: 'green' },
      { id: 'hb3', at: 0.98, label: 'heartbeat', tone: 'green' },
    ],
    ranges: [{ id: 'gap', from: 0.6, to: 0.8, label: '20–30 s', tone: 'green' }],
    caption: 'Browsers can’t set headers on the upgrade. Heartbeats beat idle-timeout proxies and find dead clients.',
  },
})

const board = boardVisual({
  'load-balancing': {
    title: 'Balancing sockets',
    items: [
      { id: 'alb', name: 'ALB', detail: 'WebSockets: raise the idle timeout', tone: 'orange' },
      { id: 'nlb', name: 'NLB', detail: 'Very large connection counts', tone: 'blue' },
      { id: 'sticky', name: 'Sticky sessions', detail: 'Only for long-polling fallbacks', tone: 'paper' },
      { id: 'count', name: 'By connection count', detail: 'Not requests: old servers pile up', mark: 'KEY', tone: 'green', markTone: 'green' },
    ],
    caption: 'The server up longest accumulates the most connections unless you balance on count.',
  },
})

export const scalingConnections: TechnicalTopic = {
  kind: 'technical',
  id: 'scaling-connections',
  title: 'Scaling Connections',
  summary: 'A thin gateway tier, a pub/sub backplane to route messages, load balancing and reconnect storms.',
  steps: [
    {
      id: 'gateway-tier',
      heading: 'A thin connection tier',
      explanation:
        'Split a thin **connection tier** that only holds sockets from a **backend** that does business logic, joined by a pub/sub layer.\n\nUse an event-loop server that holds idle connections cheaply: Node.js, Go, Netty or Spring WebFlux. A well-tuned server holds tens to hundreds of thousands of mostly idle connections; **memory per connection and file-descriptor limits** run out first.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'connect-auth',
      heading: 'Connect and stay alive',
      explanation:
        'On connect, authenticate: a JWT in the first message or a query token, since **browsers can’t set headers on WebSocket upgrades**. Then register `userId → gatewayId` in Redis.\n\nSend **heartbeats every 20–30 s** so idle-timeout proxies don’t kill connections and dead clients are detected.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'backplane',
      heading: 'Routing: the backplane',
      explanation:
        'The most common approach: every gateway subscribes to channels (`user:42`, `room:abc`) in Redis Pub/Sub, NATS or Kafka. A backend publishes to the channel, and whichever gateway holds the subscriber delivers it. Socket.IO’s Redis adapter and Spring’s STOMP broker relay work this way.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'registry',
      heading: 'Routing: a registry',
      explanation:
        'Or look up `user:42 → gateway-7` in Redis and send directly to that gateway over an internal API. Lower fan-out cost, but more bookkeeping.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'load-balancing',
      heading: 'Load balancing sockets',
      explanation:
        'The load balancer must support WebSocket upgrades and long idle timeouts: AWS ALB supports WebSockets (raise its idle timeout), and an NLB works for very large connection counts. Sticky sessions are only needed for long polling or Socket.IO’s polling fallback.\n\n**Balance by connection count**, not request count: the server up longest accumulates the most connections.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'reconnect-storm',
      heading: 'Deploys and reconnect storms',
      explanation:
        'Restarting a gateway drops every socket on it, and all those clients reconnect at once. **Drain gradually** (stop accepting, close connections over a few minutes), and have clients reconnect with **exponential backoff plus random jitter**.\n\nManaged options: API Gateway WebSocket APIs, AppSync subscriptions, Pusher, Ably, Firebase, Supabase Realtime. Fast to market; watch per-message cost at scale.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'watch-out', text: 'A gateway restart sends every one of its clients back at once.' },
    },
  ],
  questions: [
    {
      id: 'rtc-runs-out',
      prompt: 'On a well-tuned gateway holding many idle connections, what runs out first?',
      options: ['Disk space', 'Database connections', 'CPU', 'Memory per connection and file descriptors'],
      answer: 'Memory per connection and file descriptors',
      explanation: 'Use an event-loop server that holds idle connections cheaply.',
      stepId: 'gateway-tier',
    },
    {
      id: 'rtc-auth',
      prompt: 'Why authenticate a browser WebSocket with a JWT in the first message or a query token?',
      options: [
        'Browsers can’t set headers on WebSocket upgrades',
        'Cookies are banned on WebSockets',
        'JWTs are too large for headers',
        'It’s faster',
      ],
      answer: 'Browsers can’t set headers on WebSocket upgrades',
      explanation: 'Then register userId → gatewayId in Redis.',
      stepId: 'connect-auth',
    },
    {
      id: 'rtc-heartbeat',
      prompt: 'Why send heartbeats every 20–30 seconds?',
      options: [
        'To measure CPU load',
        'So idle-timeout proxies don’t kill connections, and dead clients are detected',
        'To refresh JWTs',
        'To balance load',
      ],
      answer: 'So idle-timeout proxies don’t kill connections, and dead clients are detected',
      explanation: 'An idle socket looks dead to a proxy otherwise.',
      stepId: 'connect-auth',
    },
    {
      id: 'rtc-backplane',
      prompt: 'A message for user 42 is produced on gateway 1, but user 42 is connected to gateway 2. What delivers it?',
      options: [
        'A pub/sub backplane: gateway 2 is subscribed to user:42',
        'The user polls gateway 1',
        'The load balancer forwards it',
        'Gateway 1 opens a socket to the user',
      ],
      answer: 'A pub/sub backplane: gateway 2 is subscribed to user:42',
      explanation: 'Redis Pub/Sub, NATS or Kafka. A connection registry is the alternative.',
      stepId: 'backplane',
    },
    {
      id: 'rtc-registry',
      prompt: 'What’s the trade-off of a connection registry over a backplane?',
      options: ['Lower fan-out cost, more bookkeeping', 'Higher fan-out cost, less bookkeeping', 'It needs sticky sessions', 'No trade-off'],
      answer: 'Lower fan-out cost, more bookkeeping',
      explanation: 'You look up the user’s gateway and send directly to it.',
      stepId: 'registry',
    },
    {
      id: 'rtc-balance',
      prompt: 'How should a load balancer spread WebSocket connections?',
      options: ['By request count', 'By client IP hash', 'By connection count', 'Round robin per message'],
      answer: 'By connection count',
      explanation: 'The server up longest accumulates the most connections otherwise.',
      stepId: 'load-balancing',
    },
    {
      id: 'rtc-storm',
      prompt: 'A deploy makes 300k clients reconnect at once. How do you prevent it?',
      options: [
        'Turn on sticky sessions',
        'Raise the heartbeat interval',
        'Deploy faster',
        'Drain gateways gradually, and reconnect clients with exponential backoff plus jitter',
      ],
      answer: 'Drain gateways gradually, and reconnect clients with exponential backoff plus jitter',
      explanation: 'Jitter spreads the reconnects out over time.',
      stepId: 'reconnect-storm',
    },
  ],
}
