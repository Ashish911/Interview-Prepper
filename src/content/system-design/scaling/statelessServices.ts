import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, section
 * "Stateless services" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

const user: FlowNode = { id: 'user', name: 'User', tone: 'violet' }
const lb: FlowNode = { id: 'lb', name: 'Load balancer', tone: 'orange' }
const app = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({
  id: `app${n}`,
  name: `App ${n}`,
  holds,
  tone,
})
const redis = (holds?: string): FlowNode => ({ id: 'redis', name: 'Redis', sub: 'Spring Session', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'any-instance': {
    title: 'Stateless app tier',
    nodes: [user, lb, app(1), app(2), redis('session')],
    arrows: [
      { from: 'user', to: 'lb', label: 'GET /cart' },
      { from: 'lb', to: 'app2', label: 'any instance' },
      { from: 'app2', to: 'redis', label: 'load session', tone: 'green' },
    ],
    caption: 'Any instance can serve any request, because the state lives outside them.',
  },
  'logged-out': {
    title: 'Session in memory',
    nodes: [user, lb, app(1, 'session'), app(2, 'none', 'rose')],
    arrows: [
      { from: 'lb', to: 'app1', label: 'request 1: logged in', tone: 'green' },
      { from: 'lb', to: 'app2', label: 'request 2: who are you?', tone: 'rose' },
    ],
    caption: 'The load balancer alternates, and App 2 has never seen this session.',
  },
  externalise: {
    title: 'Sessions in Redis',
    nodes: [user, lb, app(1), app(2), redis('session')],
    arrows: [
      { from: 'lb', to: 'app1', label: 'request 1' },
      { from: 'app1', to: 'redis', label: 'save session' },
      { from: 'lb', to: 'app2', label: 'request 2' },
      { from: 'app2', to: 'redis', label: 'same session', tone: 'green' },
    ],
    caption: 'Both instances read the same session, so it no longer matters which one answers.',
  },
  sticky: {
    title: 'Sticky sessions',
    nodes: [user, lb, app(1, 'session'), app(2)],
    arrows: [
      { from: 'lb', to: 'app1', label: 'always App 1' },
      { from: 'lb', to: 'app2', label: 'other users only', later: true },
    ],
    caption: 'Affinity hides the problem: load spreads unevenly, and the session dies with App 1.',
  },
  'jobs-and-sockets': {
    title: 'A cron job, ×3',
    nodes: [app(1), app(2), app(3), { id: 'inbox', name: 'Inbox', holds: '3 mails', tone: 'rose' }],
    arrows: [
      { from: 'app1', to: 'inbox', label: 'daily report' },
      { from: 'app2', to: 'inbox', label: 'again', tone: 'rose' },
      { from: 'app3', to: 'inbox', label: 'and again', tone: 'rose' },
    ],
    caption: 'Each instance runs its own scheduler. Use one scheduler or ShedLock; fan WebSocket messages out through pub/sub.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'hidden-state': {
    title: 'Hidden state',
    items: [
      { id: 'carts', name: 'Carts, wizard progress', detail: 'Vanish between requests → DB or Redis, keyed by user ID', mark: 'REDIS', tone: 'rose', markTone: 'green' },
      { id: 'files', name: 'Files on local disk', detail: 'Exist on one instance only → S3 with presigned URLs', mark: 'S3', tone: 'rose', markTone: 'green' },
      { id: 'caches', name: 'In-memory caches', detail: 'A stale copy per instance → shared Redis, or short TTLs', mark: 'SHARED', tone: 'orange', markTone: 'green' },
    ],
    caption: 'Each kind of state shows itself the moment a second instance appears. Move it out of the instance.',
  },
})

export const statelessServices: TechnicalTopic = {
  kind: 'technical',
  id: 'stateless-services',
  title: 'Stateless Services',
  summary: 'The state hiding in your app tier, where to move it, and why sticky sessions are a stopgap.',
  steps: [
    {
      id: 'any-instance',
      heading: 'Any instance, any request',
      explanation:
        'An app tier scales horizontally only if **any instance can serve any request**. That means no user state lives in an instance’s memory or on its local disk.\n\nState hides in more places than sessions, and each kind shows itself the moment you add a second instance.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'logged-out',
      heading: 'Logged out at random',
      explanation:
        'HTTP sessions (Spring `HttpSession`, Express sessions) live in one instance’s memory. Add a second instance and users get **logged out at random** as the load balancer alternates between them.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'externalise',
      heading: 'Move sessions out',
      explanation:
        'Two fixes. Use a **JWT** signed with a key the instances share, so there’s no server-side session at all. Or keep sessions in **Redis or ElastiCache** through Spring Session or connect-redis, so every instance reads the same one.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hidden-state',
      heading: 'Carts, files and caches',
      explanation:
        '**Carts and wizard progress**: items disappear between requests. Move them to a database or Redis, keyed by user ID.\n\n**Uploaded files on local disk** show up on one instance only. Put them in **S3**, with presigned URLs for direct upload.\n\n**In-memory caches**: each instance has its own stale copy, and hit rates drop. Use a shared cache (Redis), or accept per-node caches with short TTLs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'jobs-and-sockets',
      heading: 'Jobs and WebSockets',
      explanation:
        '**Scheduled jobs** (`@Scheduled`, cron) run N times, once per instance. Use a single scheduler (EventBridge Scheduler), or a distributed lock such as **ShedLock**.\n\n**WebSocket connections**: messages miss users connected to other nodes. Fan out through pub/sub (Redis pub/sub, API Gateway WebSockets).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sticky',
      heading: 'Sticky sessions are a stopgap',
      explanation:
        '**Sticky sessions** (load balancer affinity) send a user back to the same instance. They spread load unevenly, lose sessions when a node dies, and fight autoscaling.\n\nUse them only to buy time while you move the state out.',
      callout: { kind: 'watch-out', text: 'Sticky sessions hide the problem. They aren’t a scaling strategy.' },
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'stateless-logout',
      prompt: 'You add a second instance and users get logged out at random. Why?',
      options: [
        'Sessions live in each instance’s memory, so a request on the other instance finds no session',
        'The load balancer drops cookies',
        'JWTs expire faster with two instances',
        'The database can’t handle two connections',
      ],
      answer: 'Sessions live in each instance’s memory, so a request on the other instance finds no session',
      explanation: 'The load balancer alternates between instances, and only one of them knows the session.',
      stepId: 'logged-out',
    },
    {
      id: 'stateless-fixes',
      prompt: 'Which is a real fix for in-memory sessions?',
      options: [
        'Keep sessions in Redis through Spring Session, or switch to stateless JWTs',
        'Turn on sticky sessions',
        'Make the instances bigger',
        'Lower the session timeout',
      ],
      answer: 'Keep sessions in Redis through Spring Session, or switch to stateless JWTs',
      explanation: 'Sticky sessions only hide the problem; externalising the state removes it.',
      stepId: 'externalise',
    },
    {
      id: 'stateless-uploads',
      prompt: 'Uploaded files show up on one instance only. Where should they go?',
      options: ['S3, with presigned URLs for direct upload', 'A bigger local disk', 'Redis pub/sub', 'The load balancer'],
      answer: 'S3, with presigned URLs for direct upload',
      explanation: 'Shared object storage lets every instance, and the browser, reach the same file.',
      stepId: 'hidden-state',
    },
    {
      id: 'stateless-cache',
      prompt: 'Each instance keeps its own in-memory cache. What goes wrong as you add instances?',
      options: [
        'Each instance has its own stale copy, and hit rates drop',
        'The caches merge automatically and use too much memory',
        'Requests are refused until the caches agree',
        'Nothing: per-instance caches always stay in sync',
      ],
      answer: 'Each instance has its own stale copy, and hit rates drop',
      explanation: 'Use a shared cache such as Redis, or accept per-node caches with short TTLs.',
      stepId: 'hidden-state',
    },
    {
      id: 'stateless-cron',
      prompt: 'A `@Scheduled` job sends a daily report. After scaling to 4 instances, customers get it 4 times. What’s the fix?',
      options: [
        'Run it from a single scheduler like EventBridge Scheduler, or take a distributed lock like ShedLock',
        'Turn on sticky sessions',
        'Schedule it at a quieter time',
        'Give each instance a different cron expression',
      ],
      answer: 'Run it from a single scheduler like EventBridge Scheduler, or take a distributed lock like ShedLock',
      explanation: 'Every instance runs its own scheduler, so the job runs once per instance.',
      stepId: 'jobs-and-sockets',
    },
    {
      id: 'stateless-websocket',
      prompt: 'WebSocket messages miss users connected to other nodes. What fixes it?',
      options: [
        'Pub/sub fan-out, such as Redis pub/sub or API Gateway WebSockets',
        'A longer idle timeout',
        'Round-robin load balancing',
        'Storing messages on local disk',
      ],
      answer: 'Pub/sub fan-out, such as Redis pub/sub or API Gateway WebSockets',
      explanation: 'Each node publishes once, and every node delivers to the users connected to it.',
      stepId: 'jobs-and-sockets',
    },
    {
      id: 'stateless-sticky',
      prompt: 'Why are sticky sessions a stopgap rather than a fix?',
      options: [
        'They spread load unevenly, lose sessions when a node dies, and fight autoscaling',
        'They don’t work with HTTPS',
        'They are slower than round robin',
        'They require a JWT',
      ],
      answer: 'They spread load unevenly, lose sessions when a node dies, and fight autoscaling',
      explanation: 'The state still lives in one instance; affinity just keeps you away from the others.',
      stepId: 'sticky',
    },
  ],
}
