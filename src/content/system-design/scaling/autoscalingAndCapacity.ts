import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Autoscaling and capacity planning" and "Interview playbook and self-check"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const board = boardVisual({
  'autoscaling-works': {
    title: 'Autoscaling needs',
    items: [
      { id: 'stateless', name: 'Stateless instances', detail: 'Any new instance can take any request', mark: 'NEEDED', tone: 'green', markTone: 'green' },
      { id: 'fast', name: 'Fast start-up', detail: 'Capacity arrives while the load is still there', mark: 'NEEDED', tone: 'green', markTone: 'green' },
      { id: 'tier', name: 'Bottleneck in this tier', detail: 'More app servers can’t fix a busy database', mark: 'NEEDED', tone: 'green', markTone: 'green' },
    ],
    caption: 'Capacity is added when a metric crosses a target and removed when load drops, if all three hold.',
  },
  policies: {
    title: 'Scaling policies',
    items: [
      { id: 'target', name: 'Target tracking', detail: 'Keep CPU at 50%, or 1,000 req per target', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
      { id: 'step', name: 'Step scaling', detail: 'Add N instances per threshold: spiky load', tone: 'blue' },
      { id: 'scheduled', name: 'Scheduled', detail: 'Known times, like 8 am weekdays', tone: 'blue' },
      { id: 'predictive', name: 'Predictive', detail: 'Forecast from history, ahead of warm-up', tone: 'violet' },
      { id: 'queue', name: 'Queue-based', detail: 'Depth ÷ per-worker throughput', tone: 'orange' },
    ],
    caption: 'Target tracking is the simplest and right for most web tiers; the rest cover spikes, schedules and queues.',
  },
  'how-would-you-scale': {
    title: '“How would you scale it?”',
    items: [
      { id: 'ask', name: 'Ask for the numbers', detail: 'DAU, RPS, read/write ratio, data size, latency', holds: '1', tone: 'blue' },
      { id: 'estimate', name: 'Estimate out loud', holds: '2', tone: 'blue' },
      { id: 'bottleneck', name: 'Find the bottleneck', detail: 'Usually the database', holds: '3', tone: 'orange' },
      { id: 'climb', name: 'Climb one rung', detail: 'With the trigger for each step', holds: '4', tone: 'green' },
      { id: 'tradeoffs', name: 'State the trade-offs', detail: 'Consistency, cost, operational load', holds: '5', tone: 'violet' },
    ],
    caption: 'Traps: sharding on day one, caching with no invalidation plan, averages instead of p99, connection limits.',
  },
})

const timeline = timelineVisual({
  'scaling-tips': {
    title: 'Out fast, in slowly',
    ends: ['load rises', 'later'],
    events: [
      { id: 'spike', at: 0.05, label: 'spike', tone: 'orange' },
      { id: 'out', at: 0.18, label: 'scale out', detail: 'quickly', tone: 'green' },
      { id: 'ready', at: 0.38, label: 'warm', detail: 'JIT done, pools full', tone: 'blue' },
      { id: 'drop', at: 0.58, label: 'load drops', tone: 'orange' },
      { id: 'in', at: 0.92, label: 'scale in', detail: 'after cooldown', tone: 'violet' },
    ],
    ranges: [
      { id: 'warm', from: 0.18, to: 0.38, label: 'warm-up', tone: 'blue' },
      { id: 'cool', from: 0.58, to: 0.92, label: 'cooldown', tone: 'violet' },
    ],
    caption: 'Cooldowns stop flapping. Keep a minimum across two AZs, and remember the database doesn’t scale with you.',
  },
})

const bars = barsVisual({
  'back-of-envelope': {
    title: 'Latency, log scale',
    scale: 'log',
    bars: [
      { id: 'memory', name: 'Memory read', value: 0.1, label: '~ns', tone: 'green' },
      { id: 'ssd', name: 'SSD read', value: 100, label: '100 µs', tone: 'blue' },
      { id: 'region', name: 'Same Region', value: 1000, label: '< 1 ms', tone: 'violet' },
      { id: 'ocean', name: 'MEL → US East', value: 200000, label: '200 ms', tone: 'rose' },
    ],
    caption: '1 million requests a day is about 12 per second on average; peaks run 2–5x that.',
  },
})

export const autoscalingAndCapacity: TechnicalTopic = {
  kind: 'technical',
  id: 'autoscaling-and-capacity-planning',
  title: 'Autoscaling and Capacity Planning',
  summary: 'Scaling policies, Little’s law, back-of-envelope numbers, and the interview answer.',
  steps: [
    {
      id: 'autoscaling-works',
      heading: 'When autoscaling works',
      explanation:
        'Autoscaling adds capacity when a metric crosses a target, and removes it when load drops.\n\nIt only works if instances are **stateless**, **start fast**, and the bottleneck is **the tier being scaled**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'policies',
      heading: 'Policy types',
      explanation:
        '**Target tracking** keeps a metric near a target (average CPU at 50%, or 1,000 requests per target); it’s the simplest, and right for most web tiers. **Step scaling** adds N instances per threshold, for spiky load. **Scheduled** scales at known times, like 8 am weekdays.\n\n**Predictive** forecasts from history, for cycles longer than warm-up. **Queue-based** scales workers on queue depth divided by per-worker throughput.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scaling-tips',
      heading: 'Out fast, in slowly',
      explanation:
        'Scale out fast and scale in slowly, with cooldowns, to avoid **flapping**. Allow for warm-up: JVMs need JIT, and connection pools need to fill.\n\nKeep minimum capacity across at least **two availability zones**.',
      callout: { kind: 'watch-out', text: 'The database doesn’t autoscale with the app tier.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'littles-law',
      heading: 'Little’s law',
      explanation:
        'The most useful formula for sizing links concurrency, throughput and latency: **L = λ × W**.\n\n**L** is the number of requests in flight, **λ** is the arrival rate, and **W** is the time each request spends in the system.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `L = λ × W

L  requests in flight
λ  arrival rate (requests per second)
W  time each request spends in the system (seconds)`,
      },
    },
    {
      id: 'sizing-example',
      heading: 'Sizing a fleet',
      explanation:
        '2,000 requests per second, each taking 150 ms, means **300 requests in flight**. If one Spring Boot instance handles about 50 concurrent requests comfortably, you need 6 instances at peak.\n\nRun **8 or 9**, to keep utilisation near 70% and to survive losing an availability zone.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `L = 2,000 req/s × 0.15 s = 300 in flight
300 ÷ 50 per instance    = 6 instances at peak
headroom for ~70% and losing an AZ → run 8 or 9`,
      },
    },
    {
      id: 'back-of-envelope',
      heading: 'Numbers worth knowing',
      explanation:
        '1 million requests a day averages about **12 per second**, and peak is often 2–5x that. A day has about **86,400 seconds**.\n\nReading memory takes nanoseconds, an SSD read about **100 µs**, a round trip within one Region **under 1 ms**, and a round trip from Melbourne to US East about **200 ms**.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'how-would-you-scale',
      heading: '“How would you scale this?”',
      explanation:
        '1 Ask for the numbers: daily active users, requests per second, read/write ratio, data size, latency target. 2 Estimate the load and say it out loud. 3 Find the first bottleneck, usually the database. 4 Climb the ladder one step at a time, with the trigger for each. 5 State the trade-offs: consistency, cost, operational complexity.\n\nTraps: sharding on day one, caching without an invalidation plan, autoscaling the app while the database is the bottleneck, quoting averages instead of p99, and forgetting connection limits.',
      callout: { kind: 'key-idea', text: 'Numbers first, then the bottleneck, then one step at a time.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'auto-preconditions',
      prompt: 'Which is a precondition for autoscaling to help?',
      options: [
        'The bottleneck is the tier being scaled',
        'Instances keep sessions in memory',
        'The database scales along with the app tier',
        'Instances take several minutes to start',
      ],
      answer: 'The bottleneck is the tier being scaled',
      explanation: 'It also needs stateless instances that start fast. The database doesn’t autoscale with the app.',
      stepId: 'autoscaling-works',
    },
    {
      id: 'auto-target',
      prompt: 'Which policy type is the simplest and fits most web tiers?',
      options: ['Target tracking', 'Step scaling', 'Predictive', 'Scheduled'],
      answer: 'Target tracking',
      explanation: 'It keeps a metric, such as average CPU at 50%, near a target.',
      stepId: 'policies',
    },
    {
      id: 'auto-queue',
      prompt: 'What should async workers scale on?',
      options: [
        'Queue depth divided by per-worker throughput',
        'Average CPU of the web tier',
        'The time of day',
        'Database connections in use',
      ],
      answer: 'Queue depth divided by per-worker throughput',
      explanation: 'That’s queue-based scaling: how much work is waiting, relative to how fast each worker drains it.',
      stepId: 'policies',
    },
    {
      id: 'auto-flapping',
      prompt: 'How do you stop a fleet flapping between sizes?',
      options: [
        'Scale out fast and scale in slowly, with cooldowns',
        'Scale in fast and scale out slowly',
        'Disable scale-in entirely',
        'Use a single availability zone',
      ],
      answer: 'Scale out fast and scale in slowly, with cooldowns',
      explanation: 'Cooldowns stop the fleet reacting to every blip.',
      stepId: 'scaling-tips',
    },
    {
      id: 'auto-littles',
      prompt: '5,000 requests per second at 200 ms each. How many requests are in flight?',
      options: ['1,000', '25,000', '250', '5,200'],
      answer: '1,000',
      explanation: 'Little’s law: L = λ × W = 5,000 × 0.2 = 1,000.',
      stepId: 'littles-law',
    },
    {
      id: 'auto-fleet',
      prompt: '1,000 requests are in flight at peak, and each instance handles 100 concurrently. What fleet do you run?',
      options: [
        'About 15 across three AZs: 10 is the bare minimum, plus headroom',
        'Exactly 10',
        '100',
        '5, since instances can go over their limit',
      ],
      answer: 'About 15 across three AZs: 10 is the bare minimum, plus headroom',
      explanation: 'Leave room for about 70% utilisation and for losing an availability zone.',
      stepId: 'sizing-example',
    },
    {
      id: 'auto-million',
      prompt: 'Roughly how many requests per second is 1 million requests a day, on average?',
      options: ['About 12', 'About 1,000', 'About 120', 'About 1.2'],
      answer: 'About 12',
      explanation: 'A day has about 86,400 seconds. Peak is often 2–5x the average.',
      stepId: 'back-of-envelope',
    },
    {
      id: 'auto-first',
      prompt: 'Asked “how would you scale this?”, what do you do first?',
      options: [
        'Ask for the numbers: users, requests per second, read/write ratio, data size, latency target',
        'Propose sharding',
        'Draw the multi-Region architecture',
        'Choose a database',
      ],
      answer: 'Ask for the numbers: users, requests per second, read/write ratio, data size, latency target',
      explanation: 'Then estimate the load, find the first bottleneck and climb one step at a time.',
      stepId: 'how-would-you-scale',
    },
  ],
}
