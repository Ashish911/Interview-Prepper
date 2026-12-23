import type { TechnicalTopic } from '../../../catalogue/types'
import { scalingArt } from '../../../visuals/scene/scalingMap'
import { autoscalingScene } from '../../../visuals/scene/scalingScenes'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Autoscaling and capacity planning" and "Interview playbook and self-check"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 *
 * Its Steps, interactive scene, tile glyphs and Questions follow docs/Design
 * ("Interview-Prepper Scaling").
 */

const scene = { kind: 'visual', visual: autoscalingScene } as const

export const autoscalingAndCapacity: TechnicalTopic = {
  kind: 'technical',
  id: 'autoscaling-and-capacity-planning',
  title: 'Autoscaling and Capacity Planning',
  summary: 'Scaling policies, Little’s law, back-of-envelope numbers, and the interview answer.',
  art: scalingArt.autoscaling,
  steps: [
    {
      id: 'autoscaling-works',
      heading: 'When autoscaling works',
      explanation:
        'Autoscaling adds capacity when a metric crosses a target, and removes it when load drops.\n\nIt only works if instances are **stateless**, **start fast**, and the bottleneck is **the tier being scaled**.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M4 13v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M17 5.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M29 21v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M42 13.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'dashed', d: 'M67 19.5l13 7.5v6l-13 7.5l-13 -7.5v-6ZM54 27l13 7.5l13 -7.5M67 34.5v6' },
      ],
    },
    {
      id: 'policies',
      heading: 'Policy types',
      explanation:
        '**Target tracking** keeps a metric near a target (average CPU at 50%, or 1,000 requests per target); it’s the simplest, and right for most web tiers. **Step scaling** adds N instances per threshold, for spiky load. **Scheduled** scales at known times, like 8 am weekdays.\n\n**Predictive** forecasts from history, for cycles longer than warm-up. **Queue-based** scales workers on queue depth divided by per-worker throughput.',
      illustration: scene,
      glyph: [
        { tone: 'line', d: 'M8 38h16v-9h16v-10h14v-8h22' },
        { tone: 'line-lit', d: 'M8 42C30 42 36 16 76 15' },
      ],
    },
    {
      id: 'scaling-tips',
      heading: 'Out fast, in slowly',
      explanation:
        'Scale out fast and scale in slowly, with cooldowns, to avoid **flapping**. Allow for warm-up: JVMs need JIT, and connection pools need to fill.\n\nKeep minimum capacity across at least **two availability zones**.',
      callout: { kind: 'watch-out', text: 'The database doesn’t autoscale with the app tier.' },
      illustration: scene,
      glyph: [
        { tone: 'line-lit', d: 'M12 38h8V10h28' },
        { tone: 'line', d: 'M48 10v9h10v9h10v10h8' },
      ],
    },
    {
      id: 'littles-law',
      heading: 'Little’s law',
      explanation:
        'The most useful formula for sizing links concurrency, throughput and latency: **L = λ × W**.\n\n**L** is the number of requests in flight, **λ** is the arrival rate, and **W** is the time each request spends in the system.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M16 10l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M16 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M16 34l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M30 10l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M30 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M30 34l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M44 10l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M44 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M44 34l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M58 10l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M58 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M58 34l5 -3l5 3v5.500l-5 3l-5 -3Z' },
      ],
    },
    {
      id: 'sizing-example',
      heading: 'Sizing a fleet',
      explanation:
        '2,000 requests per second, each taking 150 ms, means **300 requests in flight**. If one Spring Boot instance handles about 50 concurrent requests comfortably, you need 6 instances at peak.\n\nRun **9, three in each of three zones**. That keeps utilisation near 70%, and losing a zone still leaves the 6 you need. With 8, losing a zone can leave you with 5.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M3 12v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M16 4.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M29 12v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M42 4.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'lit', d: 'M55 12v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M68 4.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M3 29v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M16 21.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M29 29v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M42 21.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'side', d: 'M55 29v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M68 21.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
    {
      id: 'back-of-envelope',
      heading: 'Numbers worth knowing',
      explanation:
        '1 million requests a day averages about **12 per second**, and peak is often 2–5x that. A day has about **86,400 seconds**.\n\nReading memory takes nanoseconds, an SSD read about **100 µs**, a round trip within one Region **under 1 ms**, and a round trip from Melbourne to US East about **200 ms**.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M16 42v-7h9v7Z' },
        { tone: 'side', d: 'M32 42v-17h9v17Z' },
        { tone: 'side', d: 'M48 42v-23h9v23Z' },
        { tone: 'lit', d: 'M64 42v-37h9v37Z' },
      ],
    },
    {
      id: 'how-would-you-scale',
      heading: '“How would you scale this?”',
      explanation:
        '1. Ask for the numbers: daily active users, requests per second, read/write ratio, data size, latency target.\n2. Estimate the load and say it out loud.\n3. Find the first bottleneck, usually the database.\n4. Climb the ladder one step at a time, with the trigger for each.\n5. State the trade-offs: consistency, cost, operational complexity.\n\n**Traps**: sharding on day one, caching without an invalidation plan, autoscaling the app while the database is the bottleneck, quoting averages instead of p99, and forgetting connection limits.',
      callout: { kind: 'key-idea', text: 'Numbers first, then the bottleneck, then one step at a time.' },
      illustration: scene,
      glyph: [
        { tone: 'line-lit', d: 'M12 12l4 4l7 -8M12 26l4 4l7 -8' },
        { tone: 'line', d: 'M34 12h40M34 26h30M34 39h36' },
      ],
    },
  ],
  questions: [
    {
      id: 'auto-preconditions',
      prompt: 'Which is a precondition for autoscaling to help?',
      options: [
        'The database scales along with the app tier',
        'Instances take several minutes to start',
        'The bottleneck is the tier being scaled',
        'Instances keep sessions in memory',
      ],
      answer: 'The bottleneck is the tier being scaled',
      explanation: 'It also needs stateless instances that start fast. The database doesn’t autoscale with the app.',
      stepId: 'autoscaling-works',
      setup: { tier: false },
    },
    {
      id: 'auto-target',
      prompt: 'Which policy type is the simplest and fits most web tiers?',
      options: [
        'Predictive',
        'Scheduled',
        'Step scaling',
        'Target tracking',
      ],
      answer: 'Target tracking',
      explanation: 'It keeps a metric, such as average CPU at 50%, near a target.',
      stepId: 'policies',
    },
    {
      id: 'auto-queue',
      prompt: 'What should async workers scale on?',
      options: [
        'Average CPU of the web tier',
        'Database connections in use',
        'The time of day',
        'Queue depth divided by per-worker throughput',
      ],
      answer: 'Queue depth divided by per-worker throughput',
      explanation: 'That’s queue-based scaling: how much work is waiting, relative to how fast each worker drains it.',
      stepId: 'policies',
      setup: { m: 'queue', t: 13 },
    },
    {
      id: 'auto-flapping',
      prompt: 'How do you stop a fleet flapping between sizes?',
      options: [
        'Disable scale-in entirely',
        'Scale in fast and scale out slowly',
        'Scale out fast and scale in slowly, with cooldowns',
        'Use a single availability zone',
      ],
      answer: 'Scale out fast and scale in slowly, with cooldowns',
      explanation: 'Cooldowns stop the fleet reacting to every blip.',
      stepId: 'scaling-tips',
      setup: { cool: false },
    },
    {
      id: 'auto-littles',
      prompt: '5,000 requests per second at 200 ms each. How many requests are in flight?',
      options: [
        '5,200',
        '1,000',
        '250',
        '25,000',
      ],
      answer: '1,000',
      explanation: 'Little’s law: L = λ × W = 5,000 × 0.2 = 1,000.',
      stepId: 'littles-law',
      setup: { lam: 5000, w: 200 },
    },
    {
      id: 'auto-fleet',
      prompt: '1,000 requests are in flight at peak, and each instance handles 100 concurrently. What fleet do you run?',
      options: [
        '5, since instances can go over their limit',
        'About 15 across three AZs: 10 is the bare minimum, plus headroom',
        '100',
        'Exactly 10',
      ],
      answer: 'About 15 across three AZs: 10 is the bare minimum, plus headroom',
      explanation: 'Leave room for about 70% utilisation and for losing an availability zone.',
      stepId: 'sizing-example',
    },
    {
      id: 'auto-million',
      prompt: 'Roughly how many requests per second is 1 million requests a day, on average?',
      options: [
        'About 1.2',
        'About 1,000',
        'About 12',
        'About 120',
      ],
      answer: 'About 12',
      explanation: 'A day has about 86,400 seconds. Peak is often 2–5x the average.',
      stepId: 'back-of-envelope',
    },
    {
      id: 'auto-first',
      prompt: 'Asked “how would you scale this?”, what do you do first?',
      options: [
        'Ask for the numbers: users, requests per second, read/write ratio, data size, latency target',
        'Draw the multi-Region architecture',
        'Propose sharding',
        'Choose a database',
      ],
      answer: 'Ask for the numbers: users, requests per second, read/write ratio, data size, latency target',
      explanation: 'Then estimate the load, find the first bottleneck and climb one step at a time.',
      stepId: 'how-would-you-scale',
    },
  ],
}
