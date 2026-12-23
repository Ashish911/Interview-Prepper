import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Load Balancing/Load balancing
 * masterclass.md, sections "Health checks, draining and failure handling" and
 * "Interview playbook and self-check" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const lb: FlowNode = { id: 'lb', name: 'Load balancer', tone: 'orange' }
const app = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({
  id: `app${n}`,
  name: `App ${n}`,
  holds,
  tone,
})
const db = (holds?: string): FlowNode => ({ id: 'db', name: 'Database', sub: 'shared', holds, tone: 'rose' })

const frames: Record<string, FlowFrame> = {
  'deep-check': {
    title: 'Deep health check',
    nodes: [lb, app(1, 'failing', 'rose'), app(2, 'failing', 'rose'), db('blip')],
    arrows: [
      { from: 'lb', to: 'app1', label: 'GET /health' },
      { from: 'app1', to: 'db', label: 'check DB: fails', tone: 'rose' },
      { from: 'app2', to: 'db', label: 'check DB: fails', tone: 'rose' },
    ],
    caption: 'One database blip fails every instance’s check at once, so nothing is left to route to.',
  },
  'shallow-check': {
    title: 'Shallow readiness',
    nodes: [lb, app(1, 'ready'), app(2, 'ready'), db('blip')],
    arrows: [
      { from: 'lb', to: 'app1', label: 'readiness: OK', tone: 'green' },
      { from: 'lb', to: 'app2', label: 'readiness: OK', tone: 'green' },
      { from: 'app1', to: 'db', label: 'degraded', later: true },
    ],
    caption: 'Readiness checks only what the instance needs itself, so it keeps serving what it can.',
  },
  draining: {
    title: 'Connection draining',
    nodes: [lb, app(1, 'leaving', 'muted'), app(2, 'v2', 'green')],
    arrows: [
      { from: 'lb', to: 'app2', label: 'new requests', tone: 'green' },
      { from: 'app1', to: 'lb', label: 'finish in-flight', later: true },
    ],
    caption: 'The deregistration delay lets in-flight requests finish before the old target is removed.',
  },
  'deploy-strategies': {
    title: 'Canary by weight',
    nodes: [
      lb,
      { id: 'v1', name: 'Target group', sub: 'v1', holds: '90%', tone: 'blue' },
      { id: 'v2', name: 'Target group', sub: 'v2 canary', holds: '10%', tone: 'green' },
    ],
    arrows: [
      { from: 'lb', to: 'v1', label: 'weight 90' },
      { from: 'lb', to: 'v2', label: 'weight 10', tone: 'green' },
    ],
    caption: 'Shift the weights to roll forward, and shift them back to roll back.',
  },
  'idle-timeout': {
    title: 'Idle timeout mismatch',
    nodes: [{ id: 'client', name: 'Client', tone: 'violet' }, lb, app(1, 'closed', 'rose')],
    arrows: [
      { from: 'app1', to: 'lb', label: 'keep-alive expires', later: true },
      { from: 'lb', to: 'app1', label: 'reuse idle connection', tone: 'rose' },
      { from: 'lb', to: 'client', label: '502', tone: 'rose' },
    ],
    caption: 'The app closed the connection first, and the load balancer reused it anyway.',
  },
  'fail-open': {
    title: 'Nothing healthy',
    nodes: [
      { id: 'alb', name: 'ALB', tone: 'orange' },
      { id: 't1', name: 'Target 1', holds: 'sick', tone: 'rose' },
      { id: 't2', name: 'Target 2', holds: 'sick', tone: 'rose' },
      { id: 't3', name: 'Target 3', holds: 'sick', tone: 'rose' },
    ],
    arrows: [
      { from: 'alb', to: 't1', label: 'route anyway' },
      { from: 'alb', to: 't2', label: 'route anyway' },
      { from: 'alb', to: 't3', label: 'route anyway' },
    ],
    caption: 'When every target fails its check, ALB fails open: something is better than nothing.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'picture-of-health': {
    title: 'Target health',
    items: [
      { id: 't1', name: 'Target 1', detail: 'Passing checks', mark: 'IN', tone: 'green', markTone: 'green' },
      { id: 't2', name: 'Target 2', detail: 'Passing checks', mark: 'IN', tone: 'green', markTone: 'green' },
      { id: 't3', name: 'Target 3', detail: 'Failing checks: no new requests', mark: 'OUT', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'The balancer is only as good as this picture. Bad health checks cause most load-balancer incidents.',
  },
})

export const healthChecksAndDeploys: TechnicalTopic = {
  kind: 'technical',
  id: 'health-checks-and-deploys',
  title: 'Health Checks and Deploys',
  summary: 'Readiness vs liveness, shallow checks, draining, graceful shutdown, timeouts and retries.',
  steps: [
    {
      id: 'picture-of-health',
      heading: 'Its picture of health',
      explanation:
        'A load balancer is only as good as its picture of which targets are healthy. **Bad health checks cause most load-balancer incidents.**',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'liveness-readiness',
      heading: 'Liveness and readiness',
      explanation:
        '**Liveness** asks “is the process alive?” **Readiness** asks “can it serve traffic now?” The load balancer should use **readiness**.\n\nSpring Boot Actuator exposes both.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `# Liveness: is the process alive?
GET /actuator/health/liveness

# Readiness: can it serve traffic now? The load balancer checks this one.
GET /actuator/health/readiness`,
      },
    },
    {
      id: 'deep-check',
      heading: 'Deep checks take everything down',
      explanation:
        'If the health endpoint checks the **shared database** and the database blips, every instance fails at once, and the load balancer has nothing to route to, even though the app could still serve cached pages.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'shallow-check',
      heading: 'Keep checks shallow',
      explanation:
        'Check **local dependencies only**, and report degraded rather than dead. Alert on dependency health separately.\n\nTune the thresholds: the interval, timeout, and number of consecutive passes or failures set how fast failures are detected versus how often healthy targets get flagged by mistake.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fail-open',
      heading: 'Fail-open',
      explanation:
        'If **every** target in a target group is unhealthy, ALB routes to all of them anyway, on the reasoning that something is better than nothing.',
      callout: { kind: 'key-idea', text: 'When nothing is healthy, ALB fails open and sends traffic to every target.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'draining',
      heading: 'Draining and graceful shutdown',
      explanation:
        '**Connection draining** (the deregistration delay) lets in-flight requests finish before a target is removed. Match it to your longest normal request.\n\nIn the app, shut down **gracefully**: on SIGTERM, stop accepting new work and finish the requests already in flight.',
      illustration: {
        kind: 'code',
        language: 'conf',
        source: `# application.properties
# On SIGTERM: stop taking new requests, finish the ones in flight
server.shutdown=graceful`,
      },
    },
    {
      id: 'deploy-strategies',
      heading: 'Deploys use the balancer',
      explanation:
        '**Rolling**, **blue/green** and **canary** deploys all rely on the load balancer: shift weights between target groups, and roll back by shifting them back.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'idle-timeout',
      heading: 'Timeouts and retries',
      explanation:
        'Keep the app’s **keep-alive timeout longer than the load balancer’s idle timeout**. Otherwise the load balancer reuses a connection the app has already closed, and users see 502s.\n\nRetry only **idempotent** requests, with backoff and jitter, and use a **retry budget** so retries don’t multiply load during an outage.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'hc-readiness',
      prompt: 'Which health check should the load balancer use?',
      options: [
        'Readiness: can it serve traffic now?',
        'None: it should rely on error rates',
        'Liveness: is the process alive?',
        'A full check of every downstream dependency',
      ],
      answer: 'Readiness: can it serve traffic now?',
      explanation: 'A live process may still be warming up or unable to serve. Readiness answers the load balancer’s real question.',
      stepId: 'liveness-readiness',
    },
    {
      id: 'hc-deep',
      prompt: 'A database blip takes the whole site down, though the app could serve cached pages. Why?',
      options: [
        'The load balancer crashed',
        'The health check depended on the shared database, so every target failed at once',
        'The deregistration delay was too long',
        'Round robin sent everything to one instance',
      ],
      answer: 'The health check depended on the shared database, so every target failed at once',
      explanation: 'Keep readiness shallow, degrade gracefully, and alert on dependency health separately.',
      stepId: 'deep-check',
    },
    {
      id: 'hc-thresholds',
      prompt: 'What do health-check thresholds (interval, timeout, consecutive passes or failures) trade off?',
      options: [
        'How fast failures are detected versus how often healthy targets get flagged by mistake',
        'Consistency versus availability',
        'Cost versus latency',
        'TLS strength versus speed',
      ],
      answer: 'How fast failures are detected versus how often healthy targets get flagged by mistake',
      explanation: 'Tight thresholds react fast but flap; loose ones are stable but slow to notice.',
      stepId: 'shallow-check',
    },
    {
      id: 'hc-fail-open',
      prompt: 'Every target in an ALB target group is unhealthy. What does the ALB do?',
      options: [
        'Restarts the targets',
        'Sends traffic to another Region',
        'Routes to all of them anyway: it fails open',
        'Returns 503 to every request',
      ],
      answer: 'Routes to all of them anyway: it fails open',
      explanation: 'Something is better than nothing.',
      stepId: 'fail-open',
    },
    {
      id: 'hc-draining',
      prompt: 'What is the deregistration delay for, and how long should it be?',
      options: [
        'It delays new instances; match it to JVM warm-up',
        'It lets in-flight requests finish; match it to your longest normal request',
        'It spaces out health checks; match it to the interval',
        'It holds DNS answers; match it to the TTL',
      ],
      answer: 'It lets in-flight requests finish; match it to your longest normal request',
      explanation: 'That’s connection draining. Too short, and requests are cut off mid-flight.',
      stepId: 'draining',
    },
    {
      id: 'hc-graceful',
      prompt: 'Which Spring Boot setting makes the app finish in-flight requests on SIGTERM?',
      options: ['server.shutdown=immediate', 'management.health.enabled=false', 'spring.main.lazy-initialization=true', 'server.shutdown=graceful'],
      answer: 'server.shutdown=graceful',
      explanation: 'It stops accepting new work and lets the requests in flight complete.',
      stepId: 'draining',
    },
    {
      id: 'hc-502',
      prompt: 'Users see 502s for a few seconds on every deploy. Which is a likely cause?',
      options: [
        'TLS terminates at the load balancer',
        'Round robin is the default algorithm',
        'Health checks are too shallow',
        'Instances stop before in-flight requests finish',
      ],
      answer: 'Instances stop before in-flight requests finish',
      explanation: 'No graceful shutdown, or a deregistration delay that’s too short. A keep-alive mismatch is the other usual suspect.',
      stepId: 'draining',
    },
    {
      id: 'hc-keepalive',
      prompt: 'Which timeout relationship stops the load balancer reusing connections the app already closed?',
      options: [
        'The client timeout is shorter than both',
        'Both are set to zero',
        'The app’s keep-alive timeout is longer than the load balancer’s idle timeout',
        'The app’s keep-alive timeout is shorter than the load balancer’s idle timeout',
      ],
      answer: 'The app’s keep-alive timeout is longer than the load balancer’s idle timeout',
      explanation: 'Then the load balancer always closes an idle connection before the app does.',
      stepId: 'idle-timeout',
    },
    {
      id: 'hc-retry',
      prompt: 'Which requests should be retried automatically?',
      options: [
        'None, ever',
        'Every failed request, immediately',
        'POSTs, since they matter most',
        'Only idempotent ones, with backoff, jitter and a retry budget',
      ],
      answer: 'Only idempotent ones, with backoff, jitter and a retry budget',
      explanation: 'Retrying a non-idempotent POST can do the work twice, and unbudgeted retries multiply load during an outage.',
      stepId: 'idle-timeout',
    },
  ],
}
