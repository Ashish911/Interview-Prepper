import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 4 — URL shortener launch day.md, its Source Document (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const users: FlowNode = { id: 'users', name: 'Millions', tone: 'violet' }
const cdn: FlowNode = { id: 'cdn', name: 'CDN + WAF', holds: '302', tone: 'orange' }
const gw: FlowNode = { id: 'gw', name: 'Gateway', sub: 'shedding', tone: 'orange' }
const create: FlowNode = { id: 'create', name: 'Create', tone: 'blue' }
const queue = (holds: string): FlowNode => ({ id: 'queue', name: 'SQS', sub: 'buffer', holds, tone: 'paper' })
const db: FlowNode = { id: 'db', name: 'Links DB', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'edge-cache': {
    title: 'The hot link at the edge',
    nodes: [users, cdn, gw, { id: 'redirect', name: 'Redirect', sub: 'pre-scaled', tone: 'blue' }],
    arrows: [
      { from: 'users', to: 'cdn', label: '200k req/s, one code' },
      { from: 'cdn', to: 'users', label: 'cached 302', tone: 'green' },
      { from: 'cdn', to: 'gw', label: 'long tail only' },
      { from: 'gw', to: 'redirect', label: '~20k req/s' },
    ],
    caption: 'Cache the advertised link’s 302 at the CDN, and the biggest source barely reaches you.',
  },
  'write-buffer': {
    title: 'Buffer writes',
    nodes: [users, create, queue('backlog'), { id: 'writers', name: 'Writers', sub: 'steady', tone: 'blue' }, db],
    arrows: [
      { from: 'users', to: 'create', label: 'create link' },
      { from: 'create', to: 'users', label: '202 + code now', tone: 'green' },
      { from: 'create', to: 'queue', label: 'enqueue' },
      { from: 'writers', to: 'db', label: 'steady rate', later: true },
    ],
    caption: 'Codes come from the range allocator, so creation returns at once; the DB fills at its pace.',
  },
}

const flow = cacheFlowVisual(frames)

export const urlShortenerLaunchDay: TechnicalTopic = {
  kind: 'technical',
  id: 'url-shortener-launch-day',
  title: 'URL Shortener Launch Day',
  summary: 'An operational-judgement question: surviving a sudden 50× spike with capacity planning, protection and a runbook.',
  steps: [
    {
      id: 'scenario',
      heading: 'Why launch day is different',
      explanation:
        'Your shortener launches tomorrow with a Super Bowl ad: maybe **50×** normal for a few hours, with no warm-up. The spike is sudden and its size unknown; **caches are cold**; **autoscaling lags** (minutes to boot, seconds to spike); everything is new; and failure is very public.\n\nClarify: peak (say 200k redirects/s and 20k creations/s for 2 hours), mostly reads or writes, what matters most (redirects of the advertised link, then sign-up, then creation), and time and budget (one week).',
    },
    {
      id: 'capacity',
      heading: 'Capacity plan',
      explanation:
        'Find the first thing that breaks and **provision ahead** rather than trusting autoscaling. CDN: 200k req/s, mostly one code, cached at the edge. Redirect service: ~20k req/s of misses, pre-scaled to 2× from measured per-instance capacity. Redis: pre-warmed. Creation and DB: 20k writes/s; DynamoDB provisioned or pre-warmed (Postgres would need sharding or a queue). ID allocator: range allocation, once per 1M IDs.\n\n**Provision for 2–3× the expected peak**: viral estimates are often wrong.',
      callout: {
        kind: 'watch-out',
        text: 'Account limits are silent killers: Lambda concurrency, API Gateway throttles, NAT bandwidth, email and SMS quotas. Raise them weeks ahead.',
      },
    },
    {
      id: 'edge-cache',
      heading: 'Protect: the edge',
      explanation:
        'Cache the advertised link’s 302 at the CDN with a TTL of a minute or more. Optionally let the CDN serve a stale copy if origin struggles (`stale-if-error`). Static marketing pages go fully to the CDN or S3.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'write-buffer',
      heading: 'Protect: buffer and prioritise',
      explanation:
        'If the DB can’t absorb writes, generate the code synchronously, return it, and persist through a queue. Reads of a brand-new link then check a short-lived Redis entry written at creation.\n\n**Prioritise**: redirects > sign-up > link creation > analytics > dashboards. Analytics can lag hours; nobody notices.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hardening',
      heading: 'The week before',
      explanation:
        '**Load test to failure** (k6 or Gatling): 95% redirects of a few hot codes, 5% creations, several regions, 2–3× peak. Fix the first bottleneck, test again. **Soak** 3–4 hours. **Pre-scale** and set high autoscaling minimums. **Pre-warm** Redis and the CDN. **Raise quotas** in writing. **Code freeze** 48 hours before. **Kill switches** for non-essentials. **Load-shedding** config. Launch **dashboards and alerts**. A **game day** rehearsing Redis loss, DB throttling and an AZ failure. A **runbook and war room** with named roles and a status page. A **rollback plan**.',
    },
    {
      id: 'runbook',
      heading: 'On the day',
      explanation:
        'T−60 war room, dashboards, warm caches. T−5 freeze. Watch redirect success and p99 every minute; act only on agreed triggers. Afterwards scale down gradually and hold a postmortem even if all went well.\n\nRedirect p99 rising → more Redis replicas, longer CDN TTL, stale-if-error. Creation 5xx from DB throttling → queued mode, analytics off. Sign-up failures → queue emails, escalate to vendor. Everything slow → shed low-priority routes, check pools and NAT. Bots → WAF rules, CAPTCHA.\n\n**Degrade in order**: dashboards, then analytics, then custom aliases and previews. Keep redirects and sign-up alive at all costs.',
    },
    {
      id: 'tips',
      heading: 'Interview tips',
      explanation:
        'Structure it as **before, during, after**, with concrete numbers. Edge caching, load tests and pre-scaling matter more than clever code. Update a status page early and honestly.\n\nPhrases that score: “provision ahead, don’t rely on reactive scaling”; “protect the critical path, shed everything else”; “every runbook action has a trigger and an owner”; “we load-tested to failure so we know our ceiling”.',
      callout: { kind: 'key-idea', text: 'Before, during, after: most launch-day success is decided before launch day.' },
    },
  ],
  questions: [
    {
      id: 'di-launch-autoscale',
      prompt: 'Autoscaling is on. Why isn’t that enough for launch day?',
      options: [
        'New instances take minutes to boot; the spike arrives in seconds',
        'Autoscaling doesn’t work on AWS',
        'It scales too much',
        'It only scales databases',
      ],
      answer: 'New instances take minutes to boot; the spike arrives in seconds',
      explanation: 'Provision ahead with high minimums for the event window.',
      stepId: 'scenario',
    },
    {
      id: 'di-launch-headroom',
      prompt: 'How much should you provision for a viral event?',
      options: ['2–3× the expected peak', 'Exactly the expected peak', 'Half the expected peak', '100× the expected peak'],
      answer: '2–3× the expected peak',
      explanation: 'Estimates for viral events are often wrong.',
      stepId: 'capacity',
    },
    {
      id: 'di-launch-quotas',
      prompt: 'Which is a “silent killer” to check weeks before launch?',
      options: ['Cloud and vendor account quotas', 'Code comments', 'The logo', 'Unit test names'],
      answer: 'Cloud and vendor account quotas',
      explanation: 'Lambda concurrency, API Gateway throttles, NAT bandwidth, email and SMS limits.',
      stepId: 'capacity',
    },
    {
      id: 'di-launch-edge',
      prompt: 'What absorbs 200k req/s of clicks on the advertised link?',
      options: ['Caching its 302 at the CDN', 'More redirect servers only', 'A bigger database', 'Client retries'],
      answer: 'Caching its 302 at the CDN',
      explanation: 'The biggest source then barely touches your servers.',
      stepId: 'edge-cache',
    },
    {
      id: 'di-launch-queue',
      prompt: 'Link creation is queued. How does a brand-new link redirect before it reaches the DB?',
      options: ['From a short-lived Redis entry written at creation', 'It can’t until the DB write', 'From the CDN', 'From the queue directly'],
      answer: 'From a short-lived Redis entry written at creation',
      explanation: 'The range allocator gives the code without touching the DB.',
      stepId: 'write-buffer',
    },
    {
      id: 'di-launch-shed',
      prompt: 'Traffic is 10× your highest estimate. What do you turn off first?',
      options: ['Dashboards, then analytics, then custom aliases and previews', 'Redirects', 'Sign-up', 'The CDN'],
      answer: 'Dashboards, then analytics, then custom aliases and previews',
      explanation: 'Keep redirects and sign-up alive at all costs.',
      stepId: 'runbook',
    },
    {
      id: 'di-launch-freeze',
      prompt: 'When does the code freeze start in the plan?',
      options: ['48 hours before launch', 'An hour after launch', 'Never', 'A month before'],
      answer: '48 hours before launch',
      explanation: 'No unrelated deploys near the event.',
      stepId: 'hardening',
    },
    {
      id: 'di-launch-postmortem',
      prompt: 'The launch went perfectly. Do you still hold a postmortem?',
      options: ['Yes', 'No, nothing went wrong', 'Only if a manager asks', 'Only for outages'],
      answer: 'Yes',
      explanation: 'You learn what nearly broke and what to keep doing.',
      stepId: 'runbook',
    },
  ],
}
