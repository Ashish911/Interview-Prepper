import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Cap Theorem/CAP theorem masterclass.md,
 * sections "Worked design examples" and "Interview playbook", and self-check
 * question 5 (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const user: FlowNode = { id: 'user', name: 'Shopper', tone: 'violet' }
const counter = (n: number, holds: string): FlowNode => ({ id: `c${n}`, name: `Counter ${n}`, holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  'hot-counter': {
    title: 'One hot row',
    nodes: [
      { id: 'app', name: 'App', tone: 'violet' },
      { id: 'row', name: 'posts row', sub: 'one leader', holds: 'locked', tone: 'rose' },
    ],
    arrows: [
      { from: 'app', to: 'row', label: 'likes + 1', tone: 'rose' },
      { from: 'app', to: 'row', label: 'likes + 1 (waits)', tone: 'rose' },
      { from: 'app', to: 'row', label: 'likes + 1 (queued)', later: true, tone: 'rose' },
    ],
    caption: '50k increments a minute fight for one row lock. Throughput is capped by a single row.',
  },
  'sharded-counter': {
    title: 'Sharded counter',
    nodes: [
      { id: 'app', name: 'App', tone: 'violet' },
      counter(0, '+3'),
      counter(1, '+5'),
      counter(2, '+2'),
      { id: 'cache', name: 'Total', sub: 'cached', holds: '10,482', tone: 'green' },
    ],
    arrows: [
      { from: 'app', to: 'c1', label: 'increment' },
      { from: 'app', to: 'c2', label: 'increment' },
      { from: 'c0', to: 'cache', label: 'summed later', later: true },
    ],
    caption: 'Increments spread across sub-counters and are added up asynchronously.',
  },
  checkout: {
    title: 'Browse AP, commit CP',
    nodes: [
      user,
      { id: 'catalogue', name: 'Catalogue', sub: 'eventual reads', holds: '3 left', tone: 'paper' },
      { id: 'reserve', name: 'Reservations', sub: 'strong', holds: '2 left', tone: 'green' },
    ],
    arrows: [
      { from: 'user', to: 'catalogue', label: 'browse: fast, may be stale' },
      { from: 'user', to: 'reserve', label: 'reserve: conditional write', tone: 'green' },
    ],
    caption: 'Showing “3 left” when it’s really 2 is fine. Overselling the last seat isn’t.',
  },
}

const flow = cacheFlowVisual(frames)

export const designingWithCap: TechnicalTopic = {
  kind: 'technical',
  id: 'designing-with-cap',
  title: 'Designing with CAP',
  summary: 'Choosing CP or AP per piece of data, resolving conflicts, and the interview script.',
  steps: [
    {
      id: 'per-data',
      heading: 'Decide per piece of data',
      explanation:
        'The skill is deciding **per piece of data**, not per system. For each piece, ask: **“if two replicas disagree for a few seconds, what’s the worst thing that happens to a user or to the business?”**',
    },
    {
      id: 'money-identity',
      heading: 'Money and identity: CP',
      explanation:
        '**Bank balance or payment debit**: a double-spend can’t be undone, so refusing is safer. Use a single-leader or consensus store, conditional writes (`balance >= amount`), idempotency keys, and a **503 with retry** on the minority side.\n\n**Username uniqueness**: two users with one handle breaks invariants everywhere. Use a unique constraint on a single leader, or a conditional put (`attribute_not_exists`).',
    },
    {
      id: 'carts-feeds',
      heading: 'Carts and feeds: AP',
      explanation:
        '**Shopping cart**: losing an “add to cart” loses a sale, and a duplicate is cheap to fix at checkout. Accept writes everywhere and **merge on reconnect**: a union of items, or a CRDT such as an OR-set. This is the case the Amazon Dynamo paper was built around.\n\n**Social feed**: a post two seconds late is invisible to users. Fan out on write to per-user timelines, with read-your-writes for the author.',
    },
    {
      id: 'hot-counter',
      heading: 'Counters: AP',
      explanation:
        'A like counter takes 50k increments a minute on one post. `UPDATE posts SET likes = likes + 1` falls over: every increment fights for the same **row lock** on one leader. Throughput is capped by a single row, and replicas lag.\n\nNobody can tell 10,482 from 10,487, so being available and fast matters more.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sharded-counter',
      heading: 'The AP redesign',
      explanation:
        'Shard the counter into N sub-counters, or per-node increments (a **G-counter CRDT**) summed asynchronously, or buffer increments through Kafka or SQS. Then **cache the displayed total**.\n\nYou give up an exact real-time count, which nobody needs.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'checkout',
      heading: 'Both in one flow',
      explanation:
        '**Seat booking or last-item inventory**: eventually consistent catalogue reads for browsing, then a **strongly consistent reservation** (a conditional write or a short-lived lock) at checkout.\n\nThe pattern: **money, identity and scarce resources go CP**. **Engagement, browsing and analytics go AP**. Most products have both, often in the same request flow.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ap-not-free',
      heading: 'AP isn’t free',
      explanation:
        'When you choose availability, you inherit **conflict resolution**. **Last-writer-wins** is simple but silently drops writes. **Version vectors** hand siblings to the app to merge. **CRDTs** merge automatically and can’t conflict.\n\nPick one on purpose.',
      callout: { kind: 'watch-out', text: 'Choosing AP without saying how conflicts get resolved costs points.' },
    },
    {
      id: 'interview-script',
      heading: 'A four-step script',
      explanation:
        '1 **Name the data that matters**: balances, catalogue, view counts. 2 **Say what a partition means here**: us-east loses ap-southeast-2, and both sides still get traffic. 3 **Choose per kind of data, with the reason**: balances CP with 503 and retry; catalogue AP, re-checking price at checkout. 4 **Cover the healthy case (PACELC)**: catalogue reads from local replicas, balance reads from the leader.',
    },
    {
      id: 'model-answer',
      heading: 'The 30-second answer',
      explanation:
        '“The network can partition, so partition tolerance isn’t optional. During a partition, each operation chooses between consistency, where some requests get refused, and availability, where every node answers but some answers may be stale. Without a partition you can have both, but you still trade latency for consistency: that’s PACELC. I choose per kind of data: CP for money and uniqueness, AP for feeds and counters.”\n\nBe ready for split brain and fencing tokens, R + W > N, Raft elections, and partition testing (AWS Fault Injection Service, Toxiproxy, Jepsen).',
    },
  ],
  questions: [
    {
      id: 'design-question',
      prompt: 'What question decides CP or AP for a piece of data?',
      options: [
        'If two replicas disagree for a few seconds, what’s the worst that happens to a user or the business?',
        'Which database is the team most familiar with?',
        'Is the data stored in SQL or NoSQL?',
        'How large is the data?',
      ],
      answer: 'If two replicas disagree for a few seconds, what’s the worst that happens to a user or the business?',
      explanation: 'The answer differs per piece of data, so the choice is per piece of data too.',
      stepId: 'per-data',
    },
    {
      id: 'design-balance',
      prompt: 'During a partition, what should the minority side do with a payment debit?',
      options: [
        'Refuse it with a 503 and retry: a double-spend can’t be undone',
        'Accept it and reconcile later',
        'Accept it with last-writer-wins',
        'Queue it in the browser',
      ],
      answer: 'Refuse it with a 503 and retry: a double-spend can’t be undone',
      explanation: 'Money goes CP. A failed payment is better than a double debit.',
      stepId: 'money-identity',
    },
    {
      id: 'design-username',
      prompt: 'How do you guarantee username uniqueness?',
      options: [
        'A unique constraint on a single leader, or a conditional put (attribute_not_exists)',
        'Eventually consistent reads with a uniqueness check',
        'A G-counter CRDT',
        'Last-writer-wins',
      ],
      answer: 'A unique constraint on a single leader, or a conditional put (attribute_not_exists)',
      explanation: 'Identity goes CP: two users with one handle breaks invariants everywhere else.',
      stepId: 'money-identity',
    },
    {
      id: 'design-cart',
      prompt: 'How does an AP shopping cart handle writes made on both sides of a partition?',
      options: [
        'It merges them on reconnect, as a union of items or an OR-set CRDT',
        'It refuses writes on the minority side',
        'It keeps only the last write',
        'It asks the user to pick one cart',
      ],
      answer: 'It merges them on reconnect, as a union of items or an OR-set CRDT',
      explanation: 'A lost add-to-cart loses a sale; a duplicate is cheap to fix at checkout.',
      stepId: 'carts-feeds',
    },
    {
      id: 'design-hot-row',
      prompt: '50k likes a minute go to `UPDATE posts SET likes = likes + 1`. Why does it fall over?',
      options: [
        'Every increment fights for the same row lock on one leader',
        'Integers overflow at 50k',
        'Replicas reject updates',
        'The query lacks an index',
      ],
      answer: 'Every increment fights for the same row lock on one leader',
      explanation: 'It’s a hot key: throughput is capped by a single row.',
      stepId: 'hot-counter',
    },
    {
      id: 'design-counter-fix',
      prompt: 'What is the AP redesign for that like counter?',
      options: [
        'Shard it into sub-counters (or stream increments) summed asynchronously, and cache the total',
        'Use a serializable transaction',
        'Move the row to a bigger instance',
        'Read the count at QUORUM',
      ],
      answer: 'Shard it into sub-counters (or stream increments) summed asynchronously, and cache the total',
      explanation: 'You give up an exact real-time count, which nobody needs.',
      stepId: 'sharded-counter',
    },
    {
      id: 'design-seat',
      prompt: 'How do you design seat booking?',
      options: [
        'Eventually consistent browsing, then a strongly consistent reservation at checkout',
        'Strongly consistent everywhere',
        'Eventually consistent everywhere',
        'Last-writer-wins on the seat row',
      ],
      answer: 'Eventually consistent browsing, then a strongly consistent reservation at checkout',
      explanation: 'Showing “3 left” when it’s 2 is fine; overselling the last seat isn’t.',
      stepId: 'checkout',
    },
    {
      id: 'design-lww',
      prompt: 'What’s the danger of last-writer-wins conflict resolution?',
      options: ['It silently drops writes', 'It can’t be implemented', 'It needs the app to merge siblings', 'It blocks during partitions'],
      answer: 'It silently drops writes',
      explanation: 'Version vectors hand siblings to the app; CRDTs merge automatically and can’t conflict.',
      stepId: 'ap-not-free',
    },
    {
      id: 'design-step-four',
      prompt: 'In the four-step script, what does the last step cover?',
      options: [
        'The healthy-network case: where reads go when nothing is broken (PACELC)',
        'Which database vendor to buy',
        'The exact partition probability',
        'The CA option',
      ],
      answer: 'The healthy-network case: where reads go when nothing is broken (PACELC)',
      explanation: 'Partitions are rare; the everyday trade-off is latency against consistency.',
      stepId: 'interview-script',
    },
  ],
}
