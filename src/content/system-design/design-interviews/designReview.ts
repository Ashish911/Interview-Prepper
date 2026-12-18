import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 29 — Design review.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const order: FlowNode = { id: 'order', name: 'Order API', tone: 'blue' }
const mysql: FlowNode = { id: 'mysql', name: 'MySQL', sub: 'shared', holds: 'SPOF', tone: 'orange' }
const payment: FlowNode = { id: 'payment', name: 'Payment', tone: 'blue' }
const inventory: FlowNode = { id: 'inventory', name: 'Inventory', tone: 'blue' }
const email: FlowNode = { id: 'email', name: 'Email', sub: 'SMTP', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'worked-example': {
    title: 'The design under review',
    nodes: [order, mysql, payment, inventory, email],
    arrows: [
      { from: 'order', to: 'mysql', label: 'save order' },
      { from: 'order', to: 'payment', label: 'REST, no idem key', tone: 'rose' },
      { from: 'order', to: 'inventory', label: 'REST, no compensation', tone: 'rose' },
      { from: 'order', to: 'email', label: 'sync SMTP', tone: 'rose' },
    ],
    caption: 'Double charges, half-done orders, lost events, and email slowness failing orders.',
  },
}

const flow = cacheFlowVisual(frames)

export const designReview: TechnicalTopic = {
  kind: 'technical',
  id: 'design-review',
  title: 'Design Review',
  summary: 'Reviewing an existing design: five passes, severity levels, a checklist, a worked example, and presenting your own.',
  steps: [
    {
      id: 'what',
      heading: 'What it tests',
      explanation:
        'You’re handed an existing design and asked “what would you change?” It tests **judgement more than invention**: spotting risks, prioritising them, and proportionate fixes without rewriting everything. Variants: a proposal before it’s built, a system with incidents, “a system you designed”, or a PR or schema.\n\nStrong candidates ask about goals, scale, SLOs and team size first; separate severity (“this loses data” vs “I’d name this differently”); acknowledge what’s good; propose the **smallest fix** for each risk; stay collaborative.',
    },
    {
      id: 'passes',
      heading: 'Five passes, four severities',
      explanation:
        '1 **Requirements fit**: does it meet the goals? Is anything over-engineered? 2 **Follow a request end to end**: every hop, store and state change on the main write and read paths. 3 **Break it**: slow, down, garbage, duplicated, out of order, 10× traffic. 4 **Operate it**: deploy, monitor, debug, secure, migrate, pay; who gets paged at 3 am? 5 **Prioritise** by impact × likelihood and present the top three or four.\n\n**Blocker**: correctness, data loss, security, or can’t meet the core requirement. **Major**: likely outage, scaling wall, costly rework. **Minor**: operability or cost. **Nit**: style.',
      callout: { kind: 'key-idea', text: 'Systematic passes stop you spending 20 minutes on naming while missing a data-loss bug.' },
    },
    {
      id: 'checklist',
      heading: 'The checklist',
      explanation:
        '**Data**: a source of truth per item; money, inventory and uniqueness protected; no dual writes without an outbox or cross-service transactions without a saga; indexes; a growth plan; restore-tested backups.\n\n**Communication**: timeouts everywhere; retries only on idempotent operations, with backoff and jitter; idempotency keys; breakers and fallbacks; queues with DLQs.\n\n**Scale**: single points of failure; capacity with headroom; hot keys; cache invalidation; rate limits and shedding.\n\n**Security**: authn at the edge, object-level authz, tenant isolation, secrets, encryption.\n\n**Operability**: SLOs, RED metrics, traces across async hops, safe deploys, rollback, cost.',
    },
    {
      id: 'worked-example',
      heading: 'Worked example',
      explanation:
        'An order service (5,000 orders/hour peak, 99.9%): save to MySQL, call Payment over REST, call Inventory over REST, publish `OrderPlaced`, send email by synchronous SMTP. All services share one MySQL. A nightly cron on one EC2 instance cancels unpaid orders.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'findings',
      heading: 'Findings, in priority order',
      explanation:
        '1 **Blocker**: no idempotency key on Payment; a timeout plus a retry double-charges → a key per checkout attempt, passed to the PSP. 2 **Blocker**: Payment then Inventory with no compensation → reserve, pay, confirm as a saga. 3 **Major**: DB commit then Kafka publish loses events on a crash → transactional outbox. 4 **Major**: sync SMTP fails orders → email from `OrderPlaced`. 5 **Major**: shared DB couples services and is a SPOF → separate ownership, Multi-AZ. 6 **Minor**: cron on one box → managed scheduler, alert on missed runs. 7 **Minor**: no timeouts or tracing.\n\n**What’s good**: a simple flow; Kafka already exists; MySQL is fine at ~1.4 orders/s, so no sharding.',
    },
    {
      id: 'own-design',
      heading: 'Presenting your own design',
      explanation:
        'A design doc: context and problem; goals and **non-goals**; requirements and estimates; the design; **alternatives considered**; failure modes and operations; security; rollout and migration; cost; open questions.\n\nIn an interview, ~5 minutes: **situation**, the key **decision** and rejected alternatives, the **trade-offs** you accepted, and the **result** with numbers and what you’d change now. Admitting a mistake scores better than claiming perfection; only describe what you can defend.\n\n**Common mistakes**: 20 unranked issues; critiquing style over risk; proposing a full rewrite; ignoring the team’s constraints.',
    },
  ],
  questions: [
    {
      id: 'di-review-tests',
      prompt: 'What does a design review interview mainly test?',
      options: [
        'Judgement: spotting and prioritising risks, with proportionate fixes',
        'Drawing speed',
        'Memorising cloud services',
        'Rewriting the system from scratch',
      ],
      answer: 'Judgement: spotting and prioritising risks, with proportionate fixes',
      explanation: 'Judgement more than invention.',
      stepId: 'what',
    },
    {
      id: 'di-review-first',
      prompt: 'What should you ask before judging a design?',
      options: ['Its goals, scale, SLOs and constraints', 'Which language it uses', 'Who wrote it', 'Nothing'],
      answer: 'Its goals, scale, SLOs and constraints',
      explanation: 'A design is only good or bad relative to its requirements.',
      stepId: 'what',
    },
    {
      id: 'di-review-blocker',
      prompt: 'Which finding is a Blocker?',
      options: [
        'Payment retries with no idempotency key',
        'Missing dashboards',
        'Oversized instances',
        'Inconsistent naming',
      ],
      answer: 'Payment retries with no idempotency key',
      explanation: 'It can double-charge customers.',
      stepId: 'passes',
    },
    {
      id: 'di-review-dual-write',
      prompt: 'The service commits to MySQL, then publishes to Kafka. What’s the risk and fix?',
      options: [
        'A crash in between loses the event; use a transactional outbox',
        'Kafka is slower; use REST',
        'MySQL can’t publish; switch DBs',
        'No risk',
      ],
      answer: 'A crash in between loses the event; use a transactional outbox',
      explanation: 'A classic dual write.',
      stepId: 'findings',
    },
    {
      id: 'di-review-shard',
      prompt: 'At ~1.4 orders a second, should the reviewer recommend sharding MySQL?',
      options: ['No: MySQL is fine at this scale', 'Yes, immediately', 'Yes, by order ID', 'Replace it with DynamoDB'],
      answer: 'No: MySQL is fine at this scale',
      explanation: 'Fixes should be proportionate.',
      stepId: 'findings',
    },
    {
      id: 'di-review-email',
      prompt: 'Why is synchronous SMTP on the order path a Major finding?',
      options: ['Email slowness would fail orders', 'Email is insecure', 'SMTP is deprecated', 'It’s a nit'],
      answer: 'Email slowness would fail orders',
      explanation: 'Send it asynchronously from OrderPlaced.',
      stepId: 'findings',
    },
    {
      id: 'di-review-present',
      prompt: 'What makes a strong “walk me through a system you designed” answer?',
      options: [
        'Situation, key decision and alternatives, trade-offs, results with numbers and what you’d change',
        'Claiming the design was perfect',
        'Listing every technology used',
        'Avoiding trade-offs',
      ],
      answer: 'Situation, key decision and alternatives, trade-offs, results with numbers and what you’d change',
      explanation: 'Admitting a mistake scores better than claiming perfection.',
      stepId: 'own-design',
    },
  ],
}
