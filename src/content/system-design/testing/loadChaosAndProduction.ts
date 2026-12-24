import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Testing/System Design Masterclass 16 —
 * Testing.md, sections "Performance, load and chaos testing", "Testing in
 * production" and "Interview playbook and cheat sheet" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const users: FlowNode = { id: 'users', name: 'Real traffic', tone: 'violet' }
const router: FlowNode = { id: 'router', name: 'Router', tone: 'orange' }
const old: FlowNode = { id: 'old', name: 'Old version', holds: 'live', tone: 'blue' }
const next = (holds: string): FlowNode => ({ id: 'next', name: 'New version', sub: 'stubbed effects', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  shadow: {
    title: 'Shadow traffic',
    nodes: [users, router, old, next('shadow')],
    arrows: [
      { from: 'users', to: 'router', label: 'request' },
      { from: 'router', to: 'old', label: 'serve', tone: 'green' },
      { from: 'router', to: 'next', label: 'copy, discard reply' },
      { from: 'next', to: 'old', label: 'compare responses', later: true },
    ],
    caption: 'The new version sees real requests, but users only ever get the old version’s answer.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  kinds: {
    title: 'Load shapes',
    ends: ['start', 'hours later'],
    events: [
      { id: 'load', at: 0.12, label: 'load', detail: 'ramp to peak, hold', tone: 'blue' },
      { id: 'stress', at: 0.32, label: 'stress', detail: 'until it breaks', tone: 'rose' },
      { id: 'spike', at: 0.52, label: 'spike', detail: '10% → 500%', tone: 'orange' },
      { id: 'capacity', at: 0.7, label: 'capacity', detail: 'req per instance', tone: 'violet' },
      { id: 'soak', at: 0.92, label: 'soak', detail: '8–24 h: leaks', tone: 'green' },
    ],
    caption: 'Every test needs a target, like “p99 under 300 ms at 2,000 RPS”. Tools: k6, Gatling, JMeter, Locust.',
  },
})

const board = boardVisual({
  'doing-well': {
    title: 'Load testing well',
    items: [
      { id: 'realistic', name: 'Realistic mix and data', detail: 'An empty DB proves nothing', tone: 'green' },
      { id: 'outside', name: 'Load from outside', detail: 'Watch the generator’s CPU too', tone: 'blue' },
      { id: 'percentiles', name: 'Percentiles + errors', detail: 'Plus server metrics for the bottleneck', tone: 'violet' },
      { id: 'ci', name: 'A small check in CI', tone: 'orange' },
      { id: 'omission', name: 'Coordinated omission', detail: 'Use open-model executors', mark: 'TRAP', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Tools that wait for slow replies under-report latency.',
  },
  chaos: {
    title: 'Chaos engineering',
    items: [
      { id: 'hypothesis', name: 'Form a hypothesis', detail: 'Lose an AZ replica: p99 < 1 s', holds: '1', tone: 'blue' },
      { id: 'inject', name: 'Inject the fault', detail: 'FIS, Chaos Mesh, Toxiproxy', holds: '2', tone: 'orange' },
      { id: 'observe', name: 'Observe', holds: '3', tone: 'violet' },
      { id: 'radius', name: 'Limit the blast radius', detail: 'Staging first, then game days', holds: '4', tone: 'green' },
    ],
    caption: 'Controlled failure, on purpose, so the real one isn’t the first.',
  },
})

const stack = stackVisual({
  guardrails: {
    title: 'Answer in layers',
    layers: [
      { id: 'ci', name: 'Unit + integration', note: 'In CI', tone: 'green' },
      { id: 'contracts', name: 'Contract tests', note: 'Between services', tone: 'blue' },
      { id: 'load', name: 'Load test', note: 'At the stated scale', tone: 'violet' },
      { id: 'prod', name: 'Canary + monitoring', note: 'Auto-rollback on SLOs', tone: 'orange' },
    ],
    caption: 'Tag test traffic, never touch real money, and roll back automatically on SLO breaches.',
  },
})

export const loadChaosAndProduction: TechnicalTopic = {
  kind: 'technical',
  id: 'load-chaos-and-production',
  title: 'Load, Chaos and Production Testing',
  summary: 'Load, stress, spike and soak tests done well, chaos engineering, testing safely in production, and the interview answer.',
  steps: [
    {
      id: 'kinds',
      heading: 'Kinds of performance test',
      explanation:
        'They need a clear target, like “p99 under 300 ms at 2,000 requests per second”, or results can’t be judged.\n\n**Load**: ramp to expected peak and hold; do we meet SLOs? **Stress**: keep increasing; where and how do we break? **Spike**: jump from 10% to 500%. **Soak**: moderate load for 8–24 h; leaks in memory or connections? **Capacity**: fixed resources; requests per instance?\n\nTools: **k6**, **Gatling**, JMeter, Locust, Distributed Load Testing on AWS.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'doing-well',
      heading: 'Doing it well',
      explanation:
        'Realistic traffic mixes and data volumes: a test against an empty database is meaningless. Generate load from outside the system and watch the generator’s own CPU. Measure **percentiles and error rates**, not averages, with server-side metrics to find the bottleneck (DB CPU, pool, GC, a downstream limit). Automate a small performance check in CI.',
      callout: {
        kind: 'watch-out',
        text: 'Coordinated omission: tools that wait for slow replies under-report latency. Use open-model executors.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'chaos',
      heading: 'Chaos engineering',
      explanation:
        'Form a hypothesis (“if one AZ’s replica fails, checkout p99 stays under 1 s”), inject the fault in a controlled way, observe, and **limit the blast radius**. Start in staging, graduate to production game days. Tools: AWS Fault Injection Service, Chaos Mesh, LitmusChaos, Gremlin, Toxiproxy for network faults in tests.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'shadow',
      heading: 'Testing in production',
      explanation:
        'Staging never exactly matches production, so mature teams add controlled, observable, reversible exposure **on top of** pre-production tests. **Canary**: 1–5% of traffic, auto-compared, rolled back on regression. **Feature flags**: dark, internal, 1%, everyone. **Shadow traffic**: copy real requests to the new version, discard its responses, compare; side effects must be stubbed. **Synthetic monitoring**: scripted journeys every minute from several regions. **A/B tests**: business effect.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'guardrails',
      heading: 'Guardrails and the interview answer',
      explanation:
        'Tag test traffic and accounts so analytics and billing exclude them. Never touch real customers’ money or data. Automatic rollback tied to SLO metrics. Observability good enough to tell canary from baseline.\n\nIn interviews, answer in layers: **unit and integration in CI**, **contract tests** between services, a **load test** against the stated scale, then **canary and monitoring** in production.',
      callout: { kind: 'key-idea', text: 'Unit + integration, contracts, load at the stated scale, then canary and monitoring.' },
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'perf-soak',
      prompt: 'Which test finds a memory or connection leak?',
      options: ['Capacity test', 'Unit test', 'Spike test', 'Soak test: moderate load for 8–24 hours'],
      answer: 'Soak test: moderate load for 8–24 hours',
      explanation: 'Leaks only show up over time.',
      stepId: 'kinds',
    },
    {
      id: 'perf-target',
      prompt: 'What must a performance test have before it starts?',
      options: ['An empty database', 'A clear target such as p99 under 300 ms at 2,000 rps', 'A production outage', 'Average latency only'],
      answer: 'A clear target such as p99 under 300 ms at 2,000 rps',
      explanation: 'Without one, results can’t be judged.',
      stepId: 'kinds',
    },
    {
      id: 'perf-avg',
      prompt: 'What should a load test report?',
      options: ['Percentiles and error rates, alongside server-side metrics', 'Requests sent only', 'Average latency only', 'CPU of the load generator only'],
      answer: 'Percentiles and error rates, alongside server-side metrics',
      explanation: 'Server metrics locate the bottleneck.',
      stepId: 'doing-well',
    },
    {
      id: 'perf-co',
      prompt: 'What is coordinated omission?',
      options: [
        'Skipping tests in CI',
        'A tool waiting for slow responses before sending more, so it under-reports latency',
        'Two tests sharing data',
        'Dropping errors from reports',
      ],
      answer: 'A tool waiting for slow responses before sending more, so it under-reports latency',
      explanation: 'k6 and Gatling have open-model executors that avoid it.',
      stepId: 'doing-well',
    },
    {
      id: 'perf-chaos',
      prompt: 'What does a chaos experiment start with?',
      options: ['Turning off production', 'A rollback', 'A load test', 'A hypothesis about how the system behaves under a fault'],
      answer: 'A hypothesis about how the system behaves under a fault',
      explanation: 'Then inject the fault, observe, and limit the blast radius.',
      stepId: 'chaos',
    },
    {
      id: 'perf-shadow',
      prompt: 'Shadow traffic is used to test a rewritten payments service. What must be stubbed?',
      options: ['The load balancer', 'Logging', 'Read queries', 'Side effects like charging cards or sending emails'],
      answer: 'Side effects like charging cards or sending emails',
      explanation: 'Otherwise every shadow request would charge the customer twice.',
      stepId: 'shadow',
    },
    {
      id: 'perf-tag',
      prompt: 'Why tag test traffic and test accounts in production?',
      options: ['To make them faster', 'To bypass rate limits', 'So they skip authentication', 'So analytics and billing exclude them'],
      answer: 'So analytics and billing exclude them',
      explanation: 'And never let tests touch real customers’ money or data.',
      stepId: 'guardrails',
    },
  ],
}
