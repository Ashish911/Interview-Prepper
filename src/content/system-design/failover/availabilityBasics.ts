import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Failover/System Design Masterclass 6 —
 * Failover and redundancy.md, section "Availability vocabulary" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'User', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  series: {
    title: 'In series: multiply',
    nodes: [user, { id: 'app', name: 'App', holds: '99.9%', tone: 'blue' }, { id: 'db', name: 'Database', holds: '99.9%', tone: 'green' }],
    arrows: [
      { from: 'user', to: 'app', label: 'needs both up' },
      { from: 'app', to: 'db', label: 'together ≈ 99.8%', tone: 'rose' },
    ],
    caption: 'Components in series multiply: 0.999 × 0.999 ≈ 99.8%, worse than either alone.',
  },
  parallel: {
    title: 'In parallel: combine',
    nodes: [user, { id: 'lb', name: 'Load balancer', tone: 'orange' }, { id: 'a', name: 'Instance A', holds: '99%', tone: 'blue' }, { id: 'b', name: 'Instance B', holds: '99%', tone: 'blue' }],
    arrows: [
      { from: 'user', to: 'lb', label: 'request' },
      { from: 'lb', to: 'a', label: 'either will do' },
      { from: 'lb', to: 'b', label: 'together = 99.99%', tone: 'green' },
    ],
    caption: 'Two independent 99% copies: 1 − 0.01² = 99.99%, as long as they fail independently.',
  },
  'redundancy-failover': {
    title: 'Redundancy + failover',
    nodes: [
      { id: 'users', name: 'Users', tone: 'violet' },
      { id: 'primary', name: 'Primary', holds: 'failed', tone: 'rose' },
      { id: 'spare', name: 'Spare', holds: 'serving', tone: 'green' },
    ],
    arrows: [
      { from: 'users', to: 'primary', label: 'was here', later: true, tone: 'rose' },
      { from: 'users', to: 'spare', label: 'switched over', tone: 'green' },
    ],
    caption: 'Spare copies of everything that can fail, plus switching to them, turn failures into non-events.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  nines: {
    title: 'Downtime a year',
    scale: 'log',
    bars: [
      { id: '99', name: '99%', value: 5256, label: '3.65 days', tone: 'rose' },
      { id: '999', name: '99.9%', value: 528, label: '8.8 h', tone: 'orange' },
      { id: '9995', name: '99.95%', value: 264, label: '4.4 h', tone: 'blue' },
      { id: '9999', name: '99.99%', value: 53, label: '53 min', tone: 'green' },
      { id: '99999', name: '99.999%', value: 5.3, label: '5.3 min', tone: 'violet' },
    ],
    caption: 'Each extra nine costs about ten times more effort. Pick what the business needs.',
  },
})

const board = boardVisual({
  mttr: {
    title: 'MTBF / (MTBF + MTTR)',
    items: [
      { id: 'spof', name: 'Find the SPOFs', detail: 'Any part whose failure stops it all', holds: '1', tone: 'rose' },
      { id: 'mtbf', name: 'Raise MTBF', detail: 'Fail less often: usually costly', tone: 'orange' },
      { id: 'mttr', name: 'Cut MTTR', detail: 'Fast detection, automatic failover', mark: 'CHEAPER', tone: 'green', markTone: 'green' },
    ],
    caption: 'Availability is time between failures over that plus time to recover.',
  },
})

const timeline = timelineVisual({
  'rpo-rto': {
    title: 'RPO and RTO',
    events: [
      { id: 'backup', at: 0.1, label: 'last safe copy', tone: 'blue' },
      { id: 'disaster', at: 0.45, label: 'failure', tone: 'rose' },
      { id: 'recovered', at: 0.9, label: 'back up', tone: 'green' },
    ],
    ranges: [
      { id: 'rpo', from: 0.1, to: 0.45, label: 'RPO: data lost', tone: 'orange' },
      { id: 'rto', from: 0.45, to: 0.9, label: 'RTO: time down', tone: 'rose' },
    ],
    caption: 'HA handles small, frequent failures automatically; DR handles rare, large ones, maybe with a human.',
  },
})

export const availabilityBasics: TechnicalTopic = {
  kind: 'technical',
  id: 'availability-and-nines',
  title: 'Availability and Nines',
  summary: 'Nines and downtime, why availability compounds, and SPOF, MTTR, RPO and RTO.',
  steps: [
    {
      id: 'redundancy-failover',
      heading: 'Redundancy and failover',
      explanation:
        '**Redundancy** means having spare copies of everything that can fail. **Failover** is switching to a spare when the primary fails. Together they turn component failures, which are guaranteed, into non-events for users.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'nines',
      heading: 'Availability in nines',
      explanation:
        '**99%**: about 3.65 days down a year (internal tools). **99.9%**: about 8.8 hours a year, 43.8 minutes a month (many SaaS products). **99.95%**: about 4.4 hours a year. **99.99%**: about 53 minutes a year, 4.4 minutes a month (payments, core platforms). **99.999%**: about 5.3 minutes a year.\n\nEach extra nine costs roughly an **order of magnitude** more effort. Choose the target the business needs.',
      callout: { kind: 'key-idea', text: 'Every extra nine costs about ten times more. Pick what the business needs.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'series',
      heading: 'Series multiplies',
      explanation:
        'Availability compounds. Components in **series** multiply: an app at 99.9% calling a database at 99.9% gives about **99.8%**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'parallel',
      heading: 'Parallel combines',
      explanation:
        'Redundant components in **parallel** combine: two independent 99% instances give **1 − 0.01² = 99.99%**.\n\nThat formula is why redundancy works, and why it only works when failures are **independent**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'mttr',
      heading: 'SPOF, MTBF and MTTR',
      explanation:
        'A **SPOF** (single point of failure) is any component whose failure takes down the system; finding them is step one.\n\nAvailability ≈ **MTBF / (MTBF + MTTR)**: mean time between failures over that plus mean time to recovery. Cutting MTTR, with fast detection and automatic failover, is usually cheaper than raising MTBF.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rpo-rto',
      heading: 'RPO and RTO',
      explanation:
        '**RPO** (Recovery Point Objective): how much data you can lose, measured in time. RPO 0 means no committed write may be lost. **RTO** (Recovery Time Objective): how long recovery may take.\n\nA **fault domain** is a set of things that fail together: a host, rack, AZ, region, cloud provider, or deployment. **High availability** handles small, frequent failures automatically within a region; **disaster recovery** handles rare, large ones and may involve a human decision.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'av-999',
      prompt: 'About how much downtime a year does 99.9% availability allow?',
      options: ['About 3.65 days', 'About 8.8 hours', 'About 53 minutes', 'About 5 minutes'],
      answer: 'About 8.8 hours',
      explanation: 'About 43.8 minutes a month. 99.99% allows about 53 minutes a year.',
      stepId: 'nines',
    },
    {
      id: 'av-cost',
      prompt: 'Roughly what does each extra nine cost?',
      options: ['About an order of magnitude more effort', 'Double', 'Nothing, with the cloud', 'About 10% more'],
      answer: 'About an order of magnitude more effort',
      explanation: 'So choose the target the business actually needs.',
      stepId: 'nines',
    },
    {
      id: 'av-series',
      prompt: 'An app at 99.9% depends on a database at 99.9%. What’s the combined availability?',
      options: ['99.99%', '99.95%', '99.9%', 'About 99.8%'],
      answer: 'About 99.8%',
      explanation: 'Components in series multiply.',
      stepId: 'series',
    },
    {
      id: 'av-parallel',
      prompt: 'Two independent instances at 99% each, either able to serve. Combined availability?',
      options: ['99.99%', '98%', '99%', '99.5%'],
      answer: '99.99%',
      explanation: '1 − 0.01² = 0.9999.',
      stepId: 'parallel',
    },
    {
      id: 'av-independent',
      prompt: 'What must be true for parallel redundancy to work?',
      options: ['The copies must fail independently', 'The copies must be in one AZ', 'They must share a database', 'They must be identical sizes'],
      answer: 'The copies must fail independently',
      explanation: 'Two replicas on the same host, rack or AZ fail together.',
      stepId: 'parallel',
    },
    {
      id: 'av-mttr',
      prompt: 'Which is usually the cheaper way to raise availability?',
      options: ['Cut MTTR with fast detection and automatic failover', 'Raise MTBF with better hardware', 'Add more nines to the SLA', 'Reduce traffic'],
      answer: 'Cut MTTR with fast detection and automatic failover',
      explanation: 'Availability ≈ MTBF / (MTBF + MTTR).',
      stepId: 'mttr',
    },
    {
      id: 'av-rpo',
      prompt: 'What does RPO 0 mean?',
      options: ['No backups are needed', 'Zero downtime', 'No committed write may be lost', 'Recovery takes zero time'],
      answer: 'No committed write may be lost',
      explanation: 'RPO is how much data you can lose; RTO is how long recovery may take.',
      stepId: 'rpo-rto',
    },
    {
      id: 'av-ha-dr',
      prompt: 'How does high availability differ from disaster recovery?',
      options: [
        'DR is always automatic',
        'HA handles small, frequent failures automatically in a region; DR handles rare, large ones like losing a region',
        'HA is for databases, DR for apps',
        'They’re the same',
      ],
      answer: 'HA handles small, frequent failures automatically in a region; DR handles rare, large ones like losing a region',
      explanation: 'DR may involve a human decision.',
      stepId: 'rpo-rto',
    },
  ],
}
