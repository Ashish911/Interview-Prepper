import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 24 — Famous outages.md, its Source Document (ADR-0001), which
 * cites the public postmortems. Nothing here may contradict it; new facts go
 * back into it. Figures are approximate, as the doc says.
 */

const callers: FlowNode = { id: 'callers', name: 'Callers', sub: 'retrying', tone: 'violet' }
const healthy = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'svc', name: 'Service', sub: 'was healthy', holds, tone })
const dep = (holds: string, tone: FlowNode['tone'] = 'rose'): FlowNode => ({ id: 'dep', name: 'Dependency', holds, tone })
const config: FlowNode = { id: 'config', name: 'Config push', tone: 'orange' }
const fleet = (n: number, holds: string, tone: FlowNode['tone']): FlowNode => ({ id: `f${n}`, name: n === 1 ? 'Canary' : `Wave ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'global-change': {
    title: 'Staged, not global',
    nodes: [config, fleet(1, 'crash', 'rose'), fleet(2, 'old', 'muted'), fleet(3, 'old', 'muted')],
    arrows: [
      { from: 'config', to: 'f1', label: 'canary first' },
      { from: 'f1', to: 'config', label: 'errors: halt', tone: 'rose' },
    ],
    caption: 'Cloudflare 2019 and 2025, CrowdStrike 2024: a change reached everything at once. Stage it.',
  },
  cascade: {
    title: 'The cascade',
    nodes: [callers, healthy('pools'), dep('slow')],
    arrows: [
      { from: 'svc', to: 'dep', label: 'calls wait' },
      { from: 'callers', to: 'svc', label: 'retries multiply load', tone: 'rose' },
      { from: 'svc', to: 'svc', label: 'thread pools fill' },
      { from: 'svc', to: 'callers', label: 'healthy service fails', tone: 'rose' },
    ],
    caption: 'Timeouts, circuit breakers, retry budgets and bulkheads break this chain.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  telling: {
    title: 'In 90 seconds',
    items: [
      { id: 'what', name: 'What happened', detail: 'The trigger', holds: '1', tone: 'blue' },
      { id: 'spread', name: 'Why it spread', holds: '2', tone: 'orange' },
      { id: 'slow', name: 'Why recovery was slow', holds: '3', tone: 'rose' },
      { id: 'lesson', name: 'The lesson', detail: 'And how you’d apply it', holds: '4', tone: 'green' },
    ],
    caption: 'Get the facts right or keep them general. Your own incident often lands better, if you can defend it.',
  },
  'more-changes': {
    title: 'Change-driven outages',
    items: [
      { id: 'fb', name: 'Facebook, Oct 2021', detail: 'Backbone cut; BGP withdrawn; ~6 h', mark: 'OOB ACCESS', tone: 'rose', markTone: 'green' },
      { id: 'knight', name: 'Knight Capital, 2012', detail: 'Reused flag woke dead code; ~$440M', mark: 'NO REUSE', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Audit dangerous commands, keep out-of-band access, verify deploys, delete dead code.',
  },
  'human-error': {
    title: 'Human error, data loss',
    items: [
      { id: 's3', name: 'S3, Feb 2017', detail: 'A typo removed far more servers', mark: 'MINIMUMS', tone: 'rose', markTone: 'green' },
      { id: 'gitlab', name: 'GitLab, Jan 2017', detail: 'Primary deleted; backups broken', mark: 'RESTORES', tone: 'rose', markTone: 'green' },
      { id: 'atlassian', name: 'Atlassian, Apr 2022', detail: '~400 sites deleted; up to 2 weeks', mark: 'SOFT DEL', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Refuse dangerous inputs, use cells, test restores, make prod unmistakable, dry-run scripts.',
  },
  patterns: {
    title: 'Recurring patterns',
    items: [
      { id: 'global', name: 'Global simultaneous change', mark: 'STAGE IT', tone: 'rose', markTone: 'green' },
      { id: 'input', name: 'Bad input to automation', mark: 'VALIDATE', tone: 'rose', markTone: 'green' },
      { id: 'shared', name: 'Hidden shared dependency', mark: 'CELLS', tone: 'rose', markTone: 'green' },
      { id: 'tools', name: 'Recovery needs the broken', mark: 'OOB', tone: 'rose', markTone: 'green' },
      { id: 'restores', name: 'Untested restores', mark: 'DRILL', tone: 'rose', markTone: 'green' },
    ],
    caption: 'Big outages come from changes, automation and coupling, not hardware.',
  },
})

const stack = stackVisual({
  postmortem: {
    title: 'A good postmortem',
    layers: [
      { id: 'summary', name: 'Summary + impact', note: 'Who, how long, how badly', tone: 'paper' },
      { id: 'timeline', name: 'Timeline', tone: 'blue' },
      { id: 'causes', name: 'Root + contributing', tone: 'orange' },
      { id: 'response', name: 'Response review', note: 'What went well and badly', tone: 'violet' },
      { id: 'actions', name: 'Actions', note: 'Owners and dates', tone: 'green', focus: true },
    ],
    caption: 'Blameless: it asks why the system allowed the mistake, and fixes the system.',
  },
})

export const famousOutages: TechnicalTopic = {
  kind: 'technical',
  id: 'famous-outages',
  title: 'Famous Outages',
  summary: 'Real outages as evidence for design principles: how to tell one in 90 seconds, and the patterns behind them.',
  steps: [
    {
      id: 'telling',
      heading: 'Telling an outage story',
      explanation:
        'Citing a real outage shows you design from experience. Some interviews ask directly. Tell it in about **90 seconds**: 1 **what happened** (the trigger), 2 **why it spread**, 3 **why recovery was slow**, 4 **the lesson** and how you’d apply it.\n\nGet the facts right or keep them general: say “roughly” rather than inventing detail. A well-told incident you handled yourself (symptom, diagnosis, fix, prevention) often lands better than a famous one, if you can defend it in detail.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'global-change',
      heading: 'Configuration and deployment',
      explanation:
        '**Cloudflare, Nov 2025**: a ClickHouse permissions change duplicated rows in the query generating the Bot Management feature file; it outgrew a size limit the proxy expected, and the proxy failed network-wide. Engineers first suspected a DDoS; full recovery took about 6 hours. → Validate generated config like user input; degrade instead of crashing.\n\n**CrowdStrike, Jul 2024**: a faulty content update crashed millions of Windows machines (Microsoft estimated ~8.5M), needing manual fixes. → Stage even “content” updates.\n\n**Cloudflare, Jul 2019**: a WAF regex backtracked catastrophically, pinning CPUs worldwide for ~30 minutes. → Staged rules, linear-time regex engines.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'more-changes',
      heading: 'More change-driven outages',
      explanation:
        '**Facebook, Oct 2021**: a maintenance command disconnected the backbone; DNS servers withdrew their BGP routes, and Facebook, Instagram and WhatsApp vanished for ~6 hours. Internal tools and even building access were hit. → Audit tools that catch dangerous commands; **out-of-band access**.\n\n**Knight Capital, Aug 2012**: a deploy missed one of eight servers; a **reused feature flag** woke old dead code that sent erroneous orders, losing ~$440M in ~45 minutes. → Verified deploys, never reuse flags, delete dead code, kill switches.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cascade',
      heading: 'Dependencies and cascades',
      explanation:
        '**AWS us-east-1, Oct 2025**: a latent race in DynamoDB’s DNS automation left the regional endpoint with an **empty DNS record** automation couldn’t repair; dependants, including parts of EC2 and load balancer health checks, failed in turn for ~15 hours. → Automation must refuse plans that remove all records.\n\n**Roblox, Oct 2021**: 73 hours, traced to Consul degrading under a new streaming feature plus a storage issue; monitoring depended on the same infrastructure. **S3, Feb 2017**: the AWS status dashboard itself depended on S3.\n\nThe pattern: a dependency slows, retries multiply load, pools fill, healthy services fail, and everything restarts at once.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'human-error',
      heading: 'Human error and data loss',
      explanation:
        '**S3, Feb 2017**: a playbook command meant to remove a few servers took far more, including index and placement subsystems that needed hours-long restarts. → Refuse dangerous inputs, enforce minimums, **cells** for smaller restarts.\n\n**GitLab, Jan 2017**: late at night, an engineer deleted the data directory on the **primary** instead of the replica; several backup methods weren’t working; restored from a ~6-hour-old staging snapshot. → **Test restores**; unmistakable prod terminals; two-person rule.\n\n**Atlassian, Apr 2022**: a script given the wrong IDs deleted ~400 customers’ sites; some took up to two weeks to restore. → Soft-delete, dry runs, tested per-tenant restore.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'patterns',
      heading: 'The recurring patterns',
      explanation:
        '**Global, simultaneous change** → staged rollouts of code, config **and data**, canaries with automatic halt. **Bad input to automation** → validate, cap blast radius, refuse “delete everything”. **Hidden shared dependency** → map dependencies; cells. **Recovery tooling depends on the broken system** → out-of-band access, independent status pages and monitoring. **Untested restores** → drills. **Dead code, reused flags** → remove them. **Misdiagnosis** → a “what changed recently?” step in every runbook. **Slow cold restart** → smaller cells, practised restarts.',
      callout: {
        kind: 'key-idea',
        text: 'Big outages come from changes, automation and coupling, not hardware. Reliability is about how you change systems.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'postmortem',
      heading: 'A good postmortem',
      explanation:
        'Summary and impact (who, how long, how badly), a timeline, root cause and contributing factors, what went well and badly in the response, and action items with **owners and dates**. It’s **blameless**: it asks why the system allowed the mistake, and fixes the system, not the person.',
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'di-out-shape',
      prompt: 'What are the four parts of a 90-second outage story?',
      options: [
        'What happened, why it spread, why recovery was slow, the lesson',
        'Who, when, cost, blame',
        'Trigger, fix, apology, refund',
        'Metrics, logs, traces, alerts',
      ],
      answer: 'What happened, why it spread, why recovery was slow, the lesson',
      explanation: 'Then tie the lesson to something you’d build.',
      stepId: 'telling',
    },
    {
      id: 'di-out-cloudflare',
      prompt: 'What lesson does Cloudflare’s November 2025 outage teach?',
      options: [
        'Validate generated config like user input, and stage rollouts of data files too',
        'Use more DDoS protection',
        'Avoid ClickHouse',
        'Never use feature files',
      ],
      answer: 'Validate generated config like user input, and stage rollouts of data files too',
      explanation: 'An oversized feature file crashed the proxy everywhere at once.',
      stepId: 'global-change',
    },
    {
      id: 'di-out-facebook',
      prompt: 'Why was Facebook’s October 2021 recovery slow?',
      options: [
        'Internal tools and even building access depended on the network that was down',
        'They had no backups',
        'A DDoS attack',
        'A database was deleted',
      ],
      answer: 'Internal tools and even building access depended on the network that was down',
      explanation: 'Keep out-of-band access that doesn’t depend on the broken system.',
      stepId: 'more-changes',
    },
    {
      id: 'di-out-knight',
      prompt: 'What turned Knight Capital’s missed deploy into a ~$440M loss?',
      options: ['A reused feature flag activated old dead code', 'A DNS failure', 'A deleted database', 'A slow regex'],
      answer: 'A reused feature flag activated old dead code',
      explanation: 'Never reuse flags; delete dead code; verify every deploy target.',
      stepId: 'more-changes',
    },
    {
      id: 'di-out-cascade',
      prompt: 'In the cascade pattern, why do healthy services fail?',
      options: [
        'Their thread and connection pools fill while waiting on the sick dependency, as retries multiply load',
        'They catch the same bug',
        'They share a CPU',
        'Their logs fill up',
      ],
      answer: 'Their thread and connection pools fill while waiting on the sick dependency, as retries multiply load',
      explanation: 'Timeouts, breakers, retry budgets and bulkheads break the chain.',
      stepId: 'cascade',
    },
    {
      id: 'di-out-status-page',
      prompt: 'Your status page runs on the same cloud as your product. Problem?',
      options: [
        'Yes: when the cloud fails, so does the page meant to report it',
        'No, it’s cheaper',
        'Only if it’s static',
        'Only on weekends',
      ],
      answer: 'Yes: when the cloud fails, so does the page meant to report it',
      explanation: 'AWS’s own status dashboard depended on S3 in 2017.',
      stepId: 'cascade',
    },
    {
      id: 'di-out-gitlab',
      prompt: 'What is the main lesson of GitLab’s January 2017 data loss?',
      options: ['Test restores regularly', 'Use more replicas', 'Avoid PostgreSQL', 'Work only in daytime'],
      answer: 'Test restores regularly',
      explanation: 'Several backup methods turned out not to be working.',
      stepId: 'human-error',
    },
    {
      id: 'di-out-meta',
      prompt: 'What causes most large outages, according to the patterns?',
      options: ['Changes, automation and coupling', 'Hardware failure', 'Hackers', 'Bad luck'],
      answer: 'Changes, automation and coupling',
      explanation: 'Redundancy already handles hardware failure.',
      stepId: 'patterns',
    },
  ],
}
