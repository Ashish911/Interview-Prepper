import type { TechnicalTopic } from '../../../catalogue/types'
import { scalingArt } from '../../../visuals/scene/scalingMap'
import { statelessScene } from '../../../visuals/scene/scalingScenes'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, section
 * "Stateless services" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 *
 * Its Steps, interactive scene, tile glyphs and Questions follow docs/Design
 * ("Interview-Prepper Scaling").
 */

const scene = { kind: 'visual', visual: statelessScene } as const

export const statelessServices: TechnicalTopic = {
  kind: 'technical',
  id: 'stateless-services',
  title: 'Stateless Services',
  summary: 'The state hiding in your app tier, where to move it, and why sticky sessions are a stopgap.',
  art: scalingArt.stateless,
  steps: [
    {
      id: 'any-instance',
      heading: 'Any instance, any request',
      explanation:
        'An app tier scales horizontally only if **any instance can serve any request**. That means no user state lives in an instance’s memory or on its local disk.\n\nState hides in more places than sessions, and each kind shows itself the moment you add a second instance.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M4 13v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M17 5.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M29 21v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M42 13.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M54 29v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M67 21.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
    {
      id: 'logged-out',
      heading: 'Logged out at random',
      explanation:
        'HTTP sessions (Spring `HttpSession`, Express sessions) live in one instance’s memory. Add a second instance and users get **logged out at random** as the load balancer alternates between them.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M9 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M22 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M17 20l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'side', d: 'M47 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M60 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'line', d: 'M56.500 13a4 4 0 1 1 5 4.200v2.300' },
      ],
    },
    {
      id: 'externalise',
      heading: 'Move sessions out',
      explanation:
        'Two fixes. Use a **JWT** signed with a key the instances share, so there’s no server-side session at all. Or keep sessions in **Redis or ElastiCache** through Spring Session or connect-redis, so every instance reads the same one.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M5 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M18 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'line', d: 'M34 26h16M45 21l5.500 5l-5.500 5' },
        { tone: 'lit', d: 'M55 20v18a13 5.98 0 0 0 26 0v-18a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M55 19a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
      ],
    },
    {
      id: 'hidden-state',
      heading: 'Carts, files and caches',
      explanation:
        '**Carts and wizard progress**: items disappear between requests. Move them to a database or Redis, keyed by user ID.\n\n**Uploaded files on local disk** show up on one instance only. Put them in **S3**, with presigned URLs for direct upload.\n\n**In-memory caches**: each instance has its own stale copy, and hit rates drop. Use a shared cache (Redis), or accept per-node caches with short TTLs.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M9 24l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M23 24l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M37 24l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'line', d: 'M56 15h22l-4 25h-14Z' },
      ],
    },
    {
      id: 'jobs-and-sockets',
      heading: 'Jobs and WebSockets',
      explanation:
        '**Scheduled jobs** (`@Scheduled`, cron) run N times, once per instance. Use a single scheduler (EventBridge Scheduler), or a distributed lock such as **ShedLock**.\n\n**WebSocket connections**: messages miss users connected to other nodes. Fan out through pub/sub (Redis pub/sub, API Gateway WebSockets).',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M42 8a16 16 0 1 0 .1 0' },
        { tone: 'line-lit', d: 'M42 15v9.500l7 4' },
      ],
    },
    {
      id: 'sticky',
      heading: 'Sticky sessions are a stopgap',
      explanation:
        '**Sticky sessions** (load balancer affinity) send a user back to the same instance. They spread load unevenly, lose sessions when a node dies, and fight autoscaling.\n\nUse them only to buy time while you move the state out.',
      callout: { kind: 'watch-out', text: 'Sticky sessions hide the problem. They aren’t a scaling strategy.' },
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M11 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M24 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M11 20v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M24 12.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M11 12v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M24 4.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M47 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M60 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
  ],
  questions: [
    {
      id: 'stateless-logout',
      prompt: 'You add a second instance and users get logged out at random. Why?',
      options: [
        'The load balancer drops cookies',
        'Sessions live in each instance’s memory, so a request on the other instance finds no session',
        'The database can’t handle two connections',
        'JWTs expire faster with two instances',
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
        'Lower the session timeout',
        'Make the instances bigger',
        'Turn on sticky sessions',
      ],
      answer: 'Keep sessions in Redis through Spring Session, or switch to stateless JWTs',
      explanation: 'Sticky sessions only hide the problem; externalising the state removes it.',
      stepId: 'externalise',
    },
    {
      id: 'stateless-uploads',
      prompt: 'Uploaded files show up on one instance only. Where should they go?',
      options: [
        'Redis pub/sub',
        'S3, with presigned URLs for direct upload',
        'A bigger local disk',
        'The load balancer',
      ],
      answer: 'S3, with presigned URLs for direct upload',
      explanation: 'Shared object storage lets every instance, and the browser, reach the same file.',
      stepId: 'hidden-state',
      setup: { w: 'file' },
    },
    {
      id: 'stateless-cache',
      prompt: 'Each instance keeps its own in-memory cache. What goes wrong as you add instances?',
      options: [
        'Nothing: per-instance caches always stay in sync',
        'Each instance has its own stale copy, and hit rates drop',
        'The caches merge automatically and use too much memory',
        'Requests are refused until the caches agree',
      ],
      answer: 'Each instance has its own stale copy, and hit rates drop',
      explanation: 'Use a shared cache such as Redis, or accept per-node caches with short TTLs.',
      stepId: 'hidden-state',
      setup: { w: 'cache' },
    },
    {
      id: 'stateless-cron',
      prompt: 'A @Scheduled job sends a daily report. After scaling to 4 instances, customers get it 4 times. What’s the fix?',
      options: [
        'Schedule it at a quieter time',
        'Turn on sticky sessions',
        'Give each instance a different cron expression',
        'Run it from a single scheduler like EventBridge Scheduler, or take a distributed lock like ShedLock',
      ],
      answer: 'Run it from a single scheduler like EventBridge Scheduler, or take a distributed lock like ShedLock',
      explanation: 'Every instance runs its own scheduler, so the job runs once per instance.',
      stepId: 'jobs-and-sockets',
      setup: { n: 4 },
    },
    {
      id: 'stateless-websocket',
      prompt: 'WebSocket messages miss users connected to other nodes. What fixes it?',
      options: [
        'Storing messages on local disk',
        'A longer idle timeout',
        'Round-robin load balancing',
        'Pub/sub fan-out, such as Redis pub/sub or API Gateway WebSockets',
      ],
      answer: 'Pub/sub fan-out, such as Redis pub/sub or API Gateway WebSockets',
      explanation: 'Each node publishes once, and every node delivers to the users connected to it.',
      stepId: 'jobs-and-sockets',
      setup: { w: 'ws' },
    },
    {
      id: 'stateless-sticky',
      prompt: 'Why are sticky sessions a stopgap rather than a fix?',
      options: [
        'They spread load unevenly, lose sessions when a node dies, and fight autoscaling',
        'They are slower than round robin',
        'They don’t work with HTTPS',
        'They require a JWT',
      ],
      answer: 'They spread load unevenly, lose sessions when a node dies, and fight autoscaling',
      explanation: 'The state still lives in one instance; affinity just keeps you away from the others.',
      stepId: 'sticky',
    },
  ],
}
