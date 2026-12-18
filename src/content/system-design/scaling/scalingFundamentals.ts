import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Core vocabulary" and "Vertical vs horizontal scaling" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const users: FlowNode = { id: 'users', name: 'Users', tone: 'violet' }
const app = (n: number): FlowNode => ({ id: `app${n}`, name: `App ${n}`, sub: 'stateless', tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  bottleneck: {
    title: 'Find the bottleneck',
    nodes: [
      users,
      { id: 'app', name: 'App tier', sub: 'CPU 20%', tone: 'blue' },
      { id: 'db', name: 'Database', sub: 'CPU 95%', holds: 'hot', tone: 'rose' },
    ],
    arrows: [
      { from: 'users', to: 'app', label: 'requests' },
      { from: 'app', to: 'db', label: 'queries wait', tone: 'rose' },
    ],
    caption: 'The database saturates first. Adding app instances does nothing for it.',
  },
  'scale-up': {
    title: 'Vertical: scale up',
    nodes: [
      users,
      { id: 'app', name: 'One big box', sub: 'more vCPU, RAM', holds: '1 box', tone: 'blue' },
      { id: 'db', name: 'Database', tone: 'green' },
    ],
    arrows: [
      { from: 'users', to: 'app', label: 'all traffic' },
      { from: 'app', to: 'db', label: 'queries' },
    ],
    caption: 'No code changes, but one box is one point of failure, with a ceiling at the largest size.',
  },
  'scale-out': {
    title: 'Horizontal: scale out',
    nodes: [users, { id: 'lb', name: 'Load balancer', tone: 'orange' }, app(1), app(2), app(3)],
    arrows: [
      { from: 'users', to: 'lb', label: 'requests' },
      { from: 'lb', to: 'app1', label: 'request 1' },
      { from: 'lb', to: 'app2', label: 'request 2' },
      { from: 'lb', to: 'app3', label: 'request 3' },
    ],
    caption: 'Losing one instance removes a third of the capacity, not the service.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  scalable: {
    title: 'Two problems',
    sides: [{ name: 'Performance', holds: 'ms' }, { name: 'Scalability', holds: 'N×' }],
    rows: [
      { id: 'question', label: 'The question', values: ['How fast is one request?', 'Does it stay fast as requests multiply?'] },
      { id: 'measure', label: 'Measured by', values: ['Latency of a request', 'Capacity per resource added'] },
      { id: 'good', label: 'Good looks like', values: ['A quick code path', 'Capacity grows in proportion'] },
    ],
    caption: 'Scalable means more resources buy roughly proportional capacity, at acceptable latency and cost.',
  },
})

const bars = barsVisual({
  percentiles: {
    title: 'One endpoint’s latency',
    bars: [
      { id: 'avg', name: 'Average', value: 70, label: '70 ms', tone: 'muted' },
      { id: 'p50', name: 'p50', value: 40, label: '40 ms', tone: 'green' },
      { id: 'p95', name: 'p95', value: 120, label: '120 ms', tone: 'orange' },
      { id: 'p99', name: 'p99', value: 450, label: '450 ms', tone: 'rose' },
    ],
    caption: 'Illustrative numbers: the average looks fine while 1 in 100 requests is slow, and a page making 50 calls almost always hits one.',
  },
})

const board = boardVisual({
  'scaling-loop': {
    title: 'The scaling loop',
    items: [
      { id: 'measure', name: 'Measure', detail: 'Latency, traffic, errors, saturation', holds: '1', tone: 'blue' },
      { id: 'find', name: 'Find the bottleneck', detail: 'The one thing saturating first', holds: '2', tone: 'orange' },
      { id: 'fix', name: 'Fix that one', detail: 'Not everything at once', holds: '3', tone: 'green' },
      { id: 'again', name: 'Measure again', detail: 'The bottleneck has moved: go round', holds: '4', tone: 'violet', mark: 'REPEAT' },
    ],
    caption: 'Scaling is a loop, not a design you finish once. The four golden signals say where to look.',
  },
  'bigger-instance': {
    title: 'Bigger instance?',
    items: [
      { id: 'cpu', name: 'CPU or memory on one box', detail: 'And far from the largest size', mark: 'SCALE UP', markTone: 'green', tone: 'green' },
      { id: 'week', name: 'Need relief this week', detail: 'Vertical is the quick, simple move', mark: 'SCALE UP', markTone: 'green', tone: 'green' },
      { id: 'elsewhere', name: 'Bottleneck elsewhere', detail: 'A database, a lock, a downstream API', mark: 'NO', markTone: 'rose', tone: 'rose' },
      { id: 'spof', name: 'Single point of failure', detail: 'One bigger box is still one box', mark: 'NO', markTone: 'rose', tone: 'rose' },
      { id: 'spiky', name: 'Spiky load', detail: 'You’d pay for peak capacity all day', mark: 'NO', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Start vertical because it’s simple; go horizontal at the ceiling, for fault tolerance, or when cost turns.',
  },
})

export const scalingFundamentals: TechnicalTopic = {
  kind: 'technical',
  id: 'scaling-fundamentals',
  title: 'Scaling Fundamentals',
  summary: 'Throughput, percentiles and bottlenecks, and when to scale up or out.',
  steps: [
    {
      id: 'scalable',
      heading: 'What scalable means',
      explanation:
        'A system is **scalable** when adding resources raises its capacity roughly in proportion, while latency and cost per request stay acceptable.\n\n**Performance** and **scalability** are different problems. Performance is how fast one request is. Scalability is whether the system stays fast as requests multiply.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'percentiles',
      heading: 'Throughput and percentiles',
      explanation:
        '**Throughput** is work completed per second (RPS, QPS, messages per second), and capacity planning starts there.\n\n**Latency** is the time for one request, measured as percentiles: p50, p95, p99. Averages hide pain: with 50 backend calls per page, almost every user hits a backend’s p99.',
      callout: { kind: 'watch-out', text: 'Quote p99, not the average. The average hides the users who are suffering.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'bottleneck',
      heading: 'The bottleneck',
      explanation:
        'You can’t scale “the system”, only a specific bottleneck. **Load parameters** are what actually grows: requests per second, read/write ratio, active users, fan-out, data size.\n\nThe **bottleneck** is the first resource to saturate: CPU, memory, disk IOPS, network, connections, locks. Scaling anything else does nothing. Queueing latency climbs steeply past about **70–80% utilisation**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scaling-loop',
      heading: 'Scaling is a loop',
      explanation:
        'The method, always: **measure, find the bottleneck, fix that one bottleneck, measure again**. Scaling is a loop, not a design you finish once.\n\nThe four golden signals tell you where to look: **latency, traffic, errors, saturation**. **Elasticity**, adding and removing capacity automatically as load changes, is what separates scalable from cost-efficient.',
      callout: { kind: 'key-idea', text: 'Measure → find the bottleneck → fix that one → measure again.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scale-up',
      heading: 'Vertical: a bigger machine',
      explanation:
        '**Scale up** means a bigger EC2 or RDS instance: more vCPU, RAM, IOPS. It needs no code changes, and it suits databases before sharding, quick relief, and licence-bound software.\n\nThe costs: the ceiling is the largest instance type, one box is one point of failure, the cost curve gets steeper toward the largest sizes, and resizing usually means a restart or failover.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scale-out',
      heading: 'Horizontal: more machines',
      explanation:
        '**Scale out** means more instances behind a load balancer, or more shards. The app must be **stateless**, and data must be partitioned or replicated.\n\nIn return the ceiling is practically unlimited for stateless tiers, losing one node removes only 1/N of capacity, cost grows roughly linearly (plus coordination overhead), and you add nodes live with no downtime.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'bigger-instance',
      heading: '“Just get a bigger instance”?',
      explanation:
        'Start vertical because it’s simple, and move horizontal when you hit the ceiling, need fault tolerance, or the cost curve turns against you.\n\nA bigger instance is **right** when the bottleneck is clearly CPU or memory on one box, you’re far from the largest size, and you need relief this week. It’s **wrong** when the bottleneck is elsewhere (a database, a lock, a downstream API), you need to remove a single point of failure, or load is spiky and you’d pay for peak capacity all day.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'scal-perf-vs-scale',
      prompt: 'What separates performance from scalability?',
      options: [
        'Performance is how fast one request is; scalability is whether it stays fast as requests multiply',
        'They are two names for the same thing',
        'Performance is about the database; scalability is about the app tier',
        'Scalability is how fast one request is; performance is about cost',
      ],
      answer: 'Performance is how fast one request is; scalability is whether it stays fast as requests multiply',
      explanation: 'A fast system can still fall over as load grows. Scalability is about capacity rising roughly in proportion to resources.',
      stepId: 'scalable',
    },
    {
      id: 'scal-p99',
      prompt: 'A page makes 50 backend calls. Why watch each backend’s p99 rather than its average?',
      options: [
        'Almost every page load hits at least one backend’s p99, and the average hides that',
        'p99 is cheaper to compute than an average',
        'Averages only work for databases',
        'p99 measures throughput, not latency',
      ],
      answer: 'Almost every page load hits at least one backend’s p99, and the average hides that',
      explanation: 'With that much fan-out, the slow tail becomes the typical experience.',
      stepId: 'percentiles',
    },
    {
      id: 'scal-utilisation',
      prompt: 'Past roughly what utilisation does queueing latency start to climb steeply?',
      options: ['About 70–80%', 'About 30%', 'About 50%', 'Only at 100%'],
      answer: 'About 70–80%',
      explanation: 'That is why fleets are sized to run near 70%, not near 100%.',
      stepId: 'bottleneck',
    },
    {
      id: 'scal-bottleneck',
      prompt: 'App CPU is at 20% and RDS CPU is at 95%. What does adding app instances achieve?',
      options: [
        'Almost nothing: the database is the bottleneck',
        'It halves the database load',
        'It fixes the timeouts, because more instances means more capacity',
        'It moves the bottleneck to the load balancer',
      ],
      answer: 'Almost nothing: the database is the bottleneck',
      explanation: 'Scaling anything other than the first resource to saturate does nothing. Fix the database tier.',
      stepId: 'bottleneck',
    },
    {
      id: 'scal-method',
      prompt: 'What is the scaling method?',
      options: [
        'Measure, find the bottleneck, fix that one, measure again',
        'Design for 100x load on day one',
        'Add instances until latency drops',
        'Shard first, then cache, then measure',
      ],
      answer: 'Measure, find the bottleneck, fix that one, measure again',
      explanation: 'Scaling is a loop, not a design you finish once.',
      stepId: 'scaling-loop',
    },
    {
      id: 'scal-vertical-cons',
      prompt: 'Which is a real drawback of vertical scaling?',
      options: [
        'One box is a single point of failure, and the cost curve steepens toward the largest sizes',
        'It needs the app to be stateless',
        'It needs data to be sharded first',
        'It can only be done with zero downtime',
      ],
      answer: 'One box is a single point of failure, and the cost curve steepens toward the largest sizes',
      explanation: 'Vertical scaling needs no code changes. Statelessness and sharding are what horizontal scaling asks for.',
      stepId: 'scale-up',
    },
    {
      id: 'scal-horizontal-req',
      prompt: 'What must be true of an app tier before it can scale horizontally?',
      options: [
        'It must be stateless, so any instance can serve any request',
        'It must run on the largest instance type',
        'It must use sticky sessions',
        'It must have its own database per instance',
      ],
      answer: 'It must be stateless, so any instance can serve any request',
      explanation: 'User state in an instance’s memory or disk ties requests to that instance.',
      stepId: 'scale-out',
    },
    {
      id: 'scal-bigger-wrong',
      prompt: 'When is “just get a bigger instance” the wrong call?',
      options: [
        'Load is spiky, so you’d pay for peak capacity all day',
        'The bottleneck is clearly CPU on one box',
        'You’re far from the largest instance size',
        'You need relief this week',
      ],
      answer: 'Load is spiky, so you’d pay for peak capacity all day',
      explanation: 'The other three are exactly when scaling up is right.',
      stepId: 'bigger-instance',
    },
  ],
}
