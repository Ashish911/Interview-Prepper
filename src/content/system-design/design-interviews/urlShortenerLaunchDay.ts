import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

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

const bars = barsVisual({
  scenario: {
    title: 'Super Bowl ad',
    scale: 'log',
    bars: [
      { id: 'normal', name: 'Normal day', value: 4000, label: '4k/s', tone: 'green' },
      { id: 'launch', name: 'Launch peak', value: 200000, label: '200k/s', tone: 'rose' },
    ],
    caption: 'Maybe 50× normal, suddenly, with cold caches and autoscaling that boots in minutes.',
  },
})

const stack = stackVisual({
  capacity: {
    title: 'Provision ahead',
    layers: [
      { id: 'ids', name: 'ID allocator', note: 'Ranges: once per 1M IDs', tone: 'paper' },
      { id: 'db', name: 'Creation + DB', note: '20k writes/s, pre-warmed', tone: 'blue' },
      { id: 'redis', name: 'Redis', note: 'Pre-warmed', tone: 'green' },
      { id: 'redirect', name: 'Redirect service', note: '~20k misses/s, 2× pre-scaled', tone: 'violet' },
      { id: 'cdn', name: 'CDN', note: '200k req/s, one hot code', tone: 'orange' },
    ],
    caption: 'Provision for 2–3× the expected peak, and raise account limits weeks ahead.',
  },
})

const board = boardVisual({
  hardening: {
    title: 'The week before',
    items: [
      { id: 'load', name: 'Load test to failure', detail: '2–3× peak, several regions; then soak', tone: 'rose' },
      { id: 'prescale', name: 'Pre-scale, pre-warm', detail: 'High minimums; warm Redis and CDN', tone: 'blue' },
      { id: 'quotas', name: 'Raise quotas', detail: 'In writing', tone: 'orange' },
      { id: 'freeze', name: 'Code freeze', detail: '48 hours before', tone: 'violet' },
      { id: 'switches', name: 'Kill switches, shedding', tone: 'green' },
      { id: 'gameday', name: 'Game day + runbook', detail: 'Rehearse Redis loss, DB throttling, AZ', tone: 'green' },
    ],
    caption: 'Plus dashboards, a war room with named roles, a status page and a rollback plan.',
  },
  tips: {
    title: 'Before, during, after',
    items: [
      { id: 'before', name: 'Load-tested to failure', detail: 'So we know our ceiling', mark: 'BEFORE', tone: 'blue', markTone: 'blue' },
      { id: 'during', name: 'Protect the critical path', detail: 'Shed everything else', mark: 'DURING', tone: 'orange', markTone: 'orange' },
      { id: 'triggers', name: 'Every action has a trigger', detail: 'And an owner', mark: 'DURING', tone: 'orange', markTone: 'orange' },
      { id: 'after', name: 'Scale down, postmortem', mark: 'AFTER', tone: 'green', markTone: 'green' },
    ],
    caption: 'Most launch-day success is decided before launch day. Update the status page early and honestly.',
  },
})

const timeline = timelineVisual({
  runbook: {
    title: 'On the day',
    events: [
      { id: 'war', at: 0.04, label: 'T−60', detail: 'war room, warm caches', tone: 'blue' },
      { id: 'freeze', at: 0.24, label: 'T−5 freeze', tone: 'violet' },
      { id: 'launch', at: 0.4, label: 'launch', tone: 'rose' },
      { id: 'down', at: 0.8, label: 'scale down', detail: 'gradually', tone: 'green' },
      { id: 'pm', at: 0.97, label: 'postmortem', tone: 'paper' },
    ],
    ranges: [{ id: 'watch', from: 0.4, to: 0.8, label: 'act only on triggers', tone: 'orange' }],
    caption: 'Degrade in order: dashboards, analytics, then aliases and previews. Keep redirects and sign-up alive.',
  },
})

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
      illustration: { kind: 'visual', visual: bars },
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
      illustration: { kind: 'visual', visual: stack },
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
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'runbook',
      heading: 'On the day',
      explanation:
        'T−60 war room, dashboards, warm caches. T−5 freeze. Watch redirect success and p99 every minute; act only on agreed triggers. Afterwards scale down gradually and hold a postmortem even if all went well.\n\nRedirect p99 rising → more Redis replicas, longer CDN TTL, stale-if-error. Creation 5xx from DB throttling → queued mode, analytics off. Sign-up failures → queue emails, escalate to vendor. Everything slow → shed low-priority routes, check pools and NAT. Bots → WAF rules, CAPTCHA.\n\n**Degrade in order**: dashboards, then analytics, then custom aliases and previews. Keep redirects and sign-up alive at all costs.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'tips',
      heading: 'Interview tips',
      explanation:
        'Structure it as **before, during, after**, with concrete numbers. Edge caching, load tests and pre-scaling matter more than clever code. Update a status page early and honestly.\n\nPhrases that score: “provision ahead, don’t rely on reactive scaling”; “protect the critical path, shed everything else”; “every runbook action has a trigger and an owner”; “we load-tested to failure so we know our ceiling”.',
      callout: { kind: 'key-idea', text: 'Before, during, after: most launch-day success is decided before launch day.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-launch-autoscale',
      prompt: 'Autoscaling is on. Why isn’t that enough for launch day?',
      options: [
        'New instances take minutes to boot; the spike arrives in seconds',
        'It only scales databases',
        'Autoscaling doesn’t work on AWS',
        'It scales too much',
      ],
      answer: 'New instances take minutes to boot; the spike arrives in seconds',
      explanation: 'Provision ahead with high minimums for the event window.',
      stepId: 'scenario',
    },
    {
      id: 'di-launch-headroom',
      prompt: 'How much should you provision for a viral event?',
      options: ['100× the expected peak', 'Half the expected peak', '2–3× the expected peak', 'Exactly the expected peak'],
      answer: '2–3× the expected peak',
      explanation: 'Estimates for viral events are often wrong.',
      stepId: 'capacity',
    },
    {
      id: 'di-launch-quotas',
      prompt: 'Which is a “silent killer” to check weeks before launch?',
      options: ['Unit test names', 'Code comments', 'Cloud and vendor account quotas', 'The logo'],
      answer: 'Cloud and vendor account quotas',
      explanation: 'Lambda concurrency, API Gateway throttles, NAT bandwidth, email and SMS limits.',
      stepId: 'capacity',
    },
    {
      id: 'di-launch-edge',
      prompt: 'What absorbs 200k req/s of clicks on the advertised link?',
      options: ['A bigger database', 'Caching its 302 at the CDN', 'More redirect servers only', 'Client retries'],
      answer: 'Caching its 302 at the CDN',
      explanation: 'The biggest source then barely touches your servers.',
      stepId: 'edge-cache',
    },
    {
      id: 'di-launch-queue',
      prompt: 'Link creation is queued. How does a brand-new link redirect before it reaches the DB?',
      options: ['From a short-lived Redis entry written at creation', 'From the CDN', 'From the queue directly', 'It can’t until the DB write'],
      answer: 'From a short-lived Redis entry written at creation',
      explanation: 'The range allocator gives the code without touching the DB.',
      stepId: 'write-buffer',
    },
    {
      id: 'di-launch-shed',
      prompt: 'Traffic is 10× your highest estimate. What do you turn off first?',
      options: ['Redirects', 'Dashboards, then analytics, then custom aliases and previews', 'Sign-up', 'The CDN'],
      answer: 'Dashboards, then analytics, then custom aliases and previews',
      explanation: 'Keep redirects and sign-up alive at all costs.',
      stepId: 'runbook',
    },
    {
      id: 'di-launch-freeze',
      prompt: 'When does the code freeze start in the plan?',
      options: ['48 hours before launch', 'Never', 'A month before', 'An hour after launch'],
      answer: '48 hours before launch',
      explanation: 'No unrelated deploys near the event.',
      stepId: 'hardening',
    },
    {
      id: 'di-launch-postmortem',
      prompt: 'The launch went perfectly. Do you still hold a postmortem?',
      options: ['Only for outages', 'Yes', 'Only if a manager asks', 'No, nothing went wrong'],
      answer: 'Yes',
      explanation: 'You learn what nearly broke and what to keep doing.',
      stepId: 'runbook',
    },
  ],
}
