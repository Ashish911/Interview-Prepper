import type { TechnicalTopic } from '../../../catalogue/types'
import { bar, chip, drum, line, slab } from '../../../visuals/glyphs'
import { scalingScene } from '../../../visuals/ScalingScene'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Core vocabulary" and "Vertical vs horizontal scaling" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it. Its scene and tile glyphs
 * follow docs/Design's "Scaling visuals - 1 Scaling Fundamentals".
 */

const scene = { kind: 'visual', visual: scalingScene } as const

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
      illustration: scene,
      glyph: [...slab(22, 30), ...slab(58, 30), ...slab(58, 21), ...slab(58, 12)],
    },
    {
      id: 'percentiles',
      heading: 'Throughput and percentiles',
      explanation:
        '**Throughput** is work completed per second (RPS, QPS, messages per second), and capacity planning starts there.\n\n**Latency** is the time for one request, measured as percentiles: p50, p95, p99. Averages hide pain: with 50 backend calls per page, about 4 in 10 page loads hit a backend’s p99. At 300 calls it is 19 in 20.',
      callout: { kind: 'watch-out', text: 'Quote p99, not the average. The average hides the users who are suffering.' },
      illustration: scene,
      glyph: [bar(10, 6), bar(21, 8), bar(32, 10), bar(43, 14), bar(54, 22), bar(65, 34, true)],
    },
    {
      id: 'bottleneck',
      heading: 'The bottleneck',
      explanation:
        'You can’t scale “the system”, only a specific bottleneck. **Load parameters** are what actually grows: requests per second, read/write ratio, active users, fan-out, data size.\n\nThe **bottleneck** is the first resource to saturate: CPU, memory, disk IOPS, network, connections, locks. Scaling anything else does nothing. Queueing latency climbs steeply past about **70–80% utilisation**.',
      illustration: scene,
      glyph: [...chip(10, 24), ...chip(22, 24), ...chip(34, 24), ...drum(60)],
    },
    {
      id: 'scaling-loop',
      heading: 'Scaling is a loop',
      explanation:
        'The method, always: **measure, find the bottleneck, fix that one bottleneck, measure again**. Scaling is a loop, not a design you finish once.\n\nThe four golden signals tell you where to look: **latency, traffic, errors, saturation**. **Elasticity**, adding and removing capacity automatically as load changes, is what separates scalable from cost-efficient.',
      callout: { kind: 'key-idea', text: 'Measure, find the bottleneck, fix that one, measure again.' },
      illustration: scene,
      glyph: [
        line('M29.5 14.5A15 15 0 0 1 56.6 19'),
        line('M54.8 31A15 15 0 0 1 30.4 32.6', true),
        line('M50 19.5l7 .2l1.6 -6.8'),
        line('M37.4 32.2l-7.4 .2l-.8 7', true),
      ],
    },
    {
      id: 'scale-up',
      heading: 'Vertical: a bigger machine',
      explanation:
        '**Scale up** means a bigger EC2 or RDS instance: more vCPU, RAM, IOPS. It needs no code changes, and it suits databases before sharding, quick relief, and licence-bound software.\n\nThe costs: the ceiling is the largest instance type, one box is **one point of failure**, the cost curve gets steeper toward the largest sizes, and resizing usually means a restart or failover.',
      illustration: scene,
      glyph: [...slab(42, 33), ...slab(42, 25), ...slab(42, 17), ...slab(42, 9, true)],
    },
    {
      id: 'scale-out',
      heading: 'Horizontal: more machines',
      explanation:
        '**Scale out** means more instances behind a load balancer, or more shards. The app must be **stateless**, and data must be partitioned or replicated.\n\nIn return the ceiling is practically unlimited for stateless tiers, losing one node removes only 1/N of capacity, cost grows roughly linearly (plus coordination overhead), and you add nodes live with no downtime.',
      illustration: scene,
      glyph: [...slab(17, 13), ...slab(42, 21, true), ...slab(67, 29)],
    },
    {
      id: 'bigger-instance',
      heading: '“Just get a bigger instance”?',
      explanation:
        'Start vertical because it’s simple, and move horizontal when you hit the ceiling, need fault tolerance, or the cost curve turns against you.\n\nA bigger instance is **right** when the bottleneck is clearly CPU or memory on one box, you’re far from the largest size, and you need relief this week. It’s **wrong** when the bottleneck is elsewhere (a database, a lock, a downstream API), you need to remove a single point of failure, or load is spiky and you’d pay for peak capacity all day.',
      illustration: scene,
      glyph: [
        line('M42 42V28L22 14'),
        line('M20.5 21l.7 -7.6l7.6 .6'),
        line('M42 28L62 14', true),
        line('M63.5 21l-.7 -7.6l-7.6 .6', true),
      ],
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
        'About 4 in 10 page loads hit at least one backend’s p99, and the average hides that',
        'p99 is cheaper to compute than an average',
        'Averages only work for databases',
        'p99 measures throughput, not latency',
      ],
      answer: 'About 4 in 10 page loads hit at least one backend’s p99, and the average hides that',
      explanation: 'Each call has a 1 in 100 chance of being that slow, so 50 calls hit one about 40% of the time. With more fan-out the slow tail becomes the typical experience.',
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
