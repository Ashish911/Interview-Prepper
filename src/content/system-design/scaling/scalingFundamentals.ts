import type { TechnicalTopic } from '../../../catalogue/types'
import { scalingArt } from '../../../visuals/scene/scalingMap'
import { scalingScene } from '../../../visuals/ScalingScene'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Core vocabulary" and "Vertical vs horizontal scaling" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it. Its scene and tile glyphs
 * follow docs/Design's "Scaling visuals - 1 Scaling Fundamentals".
 *
 * Its Steps, interactive scene, tile glyphs and Questions follow docs/Design
 * ("Interview-Prepper Scaling").
 */

const scene = { kind: 'visual', visual: scalingScene } as const

export const scalingFundamentals: TechnicalTopic = {
  kind: 'technical',
  id: 'scaling-fundamentals',
  title: 'Scaling Fundamentals',
  summary: 'Throughput, percentiles and bottlenecks, and when to scale up or out.',
  art: scalingArt.fundamentals,
  steps: [
    {
      id: 'scalable',
      heading: 'What scalable means',
      explanation:
        'A system is **scalable** when adding resources raises its capacity roughly in proportion, while latency and cost per request stay acceptable.\n\n**Performance** and **scalability** are different problems. Performance is how fast one request is. Scalability is whether the system stays fast as requests multiply.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M9 30v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M22 22.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M45 30v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M58 22.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M45 21v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M58 13.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M45 12v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M58 4.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
    {
      id: 'percentiles',
      heading: 'Throughput and percentiles',
      explanation:
        '**Throughput** is work completed per second (RPS, QPS, messages per second), and capacity planning starts there.\n\n**Latency** is the time for one request, measured as percentiles: p50, p95, p99. Averages hide pain: with 50 backend calls per page, about 4 in 10 page loads hit a backend’s p99. At 300 calls it is 19 in 20.',
      callout: { kind: 'watch-out', text: 'Quote p99, not the average. The average hides the users who are suffering.' },
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M10 40v-6h7v6Z' },
        { tone: 'side', d: 'M21 40v-8h7v8Z' },
        { tone: 'side', d: 'M32 40v-10h7v10Z' },
        { tone: 'side', d: 'M43 40v-14h7v14Z' },
        { tone: 'side', d: 'M54 40v-22h7v22Z' },
        { tone: 'lit', d: 'M65 40v-34h7v34Z' },
      ],
    },
    {
      id: 'bottleneck',
      heading: 'The bottleneck',
      explanation:
        'You can’t scale “the system”, only a specific bottleneck. **Load parameters** are what actually grows: requests per second, read/write ratio, active users, fan-out, data size.\n\nThe **bottleneck** is the first resource to saturate: CPU, memory, disk IOPS, network, connections, locks. Scaling anything else does nothing. Queueing latency climbs steeply past about 70–80% utilisation.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M6 24l4 -2.4l4 2.4v4.6l-4 2.4l-4 -2.4Z' },
        { tone: 'lit', d: 'M18 24l4 -2.4l4 2.4v4.6l-4 2.4l-4 -2.4Z' },
        { tone: 'lit', d: 'M30 24l4 -2.4l4 2.4v4.6l-4 2.4l-4 -2.4Z' },
        { tone: 'lit', d: 'M47 14v18a13 6 0 0 0 26 0v-18a13 6 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M47 13a13 6 0 1 0 26 0a13 6 0 1 0 -26 0Z' },
      ],
    },
    {
      id: 'scaling-loop',
      heading: 'Scaling is a loop',
      explanation:
        'The method, always: **measure, find the bottleneck, fix that one bottleneck, measure again**. Scaling is a loop, not a design you finish once.\n\nThe four golden signals tell you where to look: **latency, traffic, errors, saturation**. **Elasticity**, adding and removing capacity automatically as load changes, is what separates scalable from cost-efficient.',
      callout: { kind: 'key-idea', text: 'Measure, find the bottleneck, fix that one, measure again.' },
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M29.5 14.5A15 15 0 0 1 56.6 19' },
        { tone: 'line-lit', d: 'M54.8 31A15 15 0 0 1 30.4 32.6' },
        { tone: 'line', d: 'M50 19.5l7 .2l1.6 -6.8' },
        { tone: 'line-lit', d: 'M37.4 32.2l-7.4 .2l-.8 7' },
      ],
    },
    {
      id: 'scale-up',
      heading: 'Vertical: a bigger machine',
      explanation:
        '**Scale up** means a bigger EC2 or RDS instance: more vCPU, RAM, IOPS. It needs no code changes, and it suits databases before sharding, quick relief, and licence-bound software.\n\nThe costs: the ceiling is the largest instance type, one box is **one point of failure**, the cost curve gets steeper toward the largest sizes, and resizing usually means a restart or failover.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M29 33v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M42 25.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M29 25v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M42 17.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M29 17v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M42 9.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M29 9v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M42 1.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
    {
      id: 'scale-out',
      heading: 'Horizontal: more machines',
      explanation:
        '**Scale out** means more instances behind a load balancer, or more shards. The app must be **stateless**, and data must be partitioned or replicated.\n\nIn return the ceiling is practically unlimited for stateless tiers, losing one node removes only 1/N of capacity, cost grows roughly linearly (plus coordination overhead), and you add nodes live with no downtime.',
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
      id: 'bigger-instance',
      heading: '“Just get a bigger instance”?',
      explanation:
        'Start vertical because it’s simple, and move horizontal when you hit the ceiling, need fault tolerance, or the cost curve turns against you.\n\nA bigger instance is **right** when the bottleneck is clearly CPU or memory on one box, you’re far from the largest size, and you need relief this week. It’s **wrong** when the bottleneck is elsewhere (a database, a lock, a downstream API), you need to remove a single point of failure, or load is spiky and you’d pay for peak capacity all day.',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M42 42V28L22 14' },
        { tone: 'line', d: 'M20.500 21l.7 -7.600l7.600 .6' },
        { tone: 'line-lit', d: 'M42 28L62 14' },
        { tone: 'line-lit', d: 'M63.500 21l-.7 -7.600l-7.600 .6' },
      ],
    },
  ],
  questions: [
    {
      id: 'scal-perf-vs-scale',
      prompt: 'What separates performance from scalability?',
      options: [
        'Scalability is how fast one request is; performance is about cost',
        'Performance is about the database; scalability is about the app tier',
        'They are two names for the same thing',
        'Performance is how fast one request is; scalability is whether it stays fast as requests multiply',
      ],
      answer: 'Performance is how fast one request is; scalability is whether it stays fast as requests multiply',
      explanation: 'A fast system can still fall over as load grows. Scalability is about capacity rising roughly in proportion to resources.',
      stepId: 'scalable',
    },
    {
      id: 'scal-p99',
      prompt: 'A page makes 50 backend calls. Why watch each backend’s p99 rather than its average?',
      options: [
        'p99 measures throughput, not latency',
        'p99 is cheaper to compute than an average',
        'About 4 in 10 page loads hit at least one backend’s p99, and the average hides that',
        'Averages only work for databases',
      ],
      answer: 'About 4 in 10 page loads hit at least one backend’s p99, and the average hides that',
      explanation: '1 − 0.99^50 is about 39%. With that much fan-out the slow tail is a normal part of using the page, not a rare one.',
      stepId: 'percentiles',
    },
    {
      id: 'scal-utilisation',
      prompt: 'Past roughly what utilisation does queueing latency start to climb steeply?',
      options: [
        'About 30%',
        'About 70–80%',
        'About 50%',
        'Only at 100%',
      ],
      answer: 'About 70–80%',
      explanation: 'That is why fleets are sized to run near 70%, not near 100%.',
      stepId: 'bottleneck',
    },
    {
      id: 'scal-bottleneck',
      prompt: 'App CPU is at 20% and RDS CPU is at 95%. What does adding app instances achieve?',
      options: [
        'It halves the database load',
        'It moves the bottleneck to the load balancer',
        'Almost nothing: the database is the bottleneck',
        'It fixes the timeouts, because more instances means more capacity',
      ],
      answer: 'Almost nothing: the database is the bottleneck',
      explanation: 'Scaling anything other than the first resource to saturate does nothing. Fix the database tier.',
      stepId: 'bottleneck',
    },
    {
      id: 'scal-method',
      prompt: 'What is the scaling method?',
      options: [
        'Add instances until latency drops',
        'Shard first, then cache, then measure',
        'Design for 100x load on day one',
        'Measure, find the bottleneck, fix that one, measure again',
      ],
      answer: 'Measure, find the bottleneck, fix that one, measure again',
      explanation: 'Scaling is a loop, not a design you finish once.',
      stepId: 'scaling-loop',
    },
    {
      id: 'scal-vertical-cons',
      prompt: 'Which is a real drawback of vertical scaling?',
      options: [
        'It needs data to be sharded first',
        'It can only be done with zero downtime',
        'It needs the app to be stateless',
        'One box is a single point of failure, and the cost curve steepens toward the largest sizes',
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
        'It must use sticky sessions',
        'It must run on the largest instance type',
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
        'You need relief this week',
        'Load is spiky, so you’d pay for peak capacity all day',
        'You’re far from the largest instance size',
        'The bottleneck is clearly CPU on one box',
      ],
      answer: 'Load is spiky, so you’d pay for peak capacity all day',
      explanation: 'The other three are exactly when scaling up is right.',
      stepId: 'bigger-instance',
    },
  ],
}
