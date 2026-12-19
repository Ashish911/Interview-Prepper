import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Observability/System Design Masterclass
 * 9 — Observability.md, sections "Monitoring vs observability" and "Logs"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const sig = (id: string, name: string, holds: string, tone: FlowNode['tone']): FlowNode => ({ id, name, holds, tone })

const frames: Record<string, FlowFrame> = {
  incident: {
    title: 'An incident, signal by signal',
    nodes: [sig('metric', 'Metric', 'p99 4 s', 'rose'), sig('dash', 'Dashboard', 'payment', 'orange'), sig('trace', 'Trace', '3.6 s', 'blue'), sig('logs', 'Logs', 'scan', 'green')],
    arrows: [
      { from: 'metric', to: 'dash', label: 'alert: checkout p99' },
      { from: 'dash', to: 'trace', label: 'since the 14:05 deploy' },
      { from: 'trace', to: 'logs', label: 'fraud call, same trace ID' },
    ],
    caption: 'Metrics say something is wrong, traces say where, logs say exactly what. The trace ID joins them.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'monitoring-vs': {
    title: 'That, or why',
    sides: [{ name: 'Monitoring', holds: 'that', tone: 'orange' }, { name: 'Observability', holds: 'why', tone: 'green' }],
    rows: [
      { id: 'tells', label: 'Tells you', values: ['That something’s wrong', 'Why it’s wrong'] },
      { id: 'how', label: 'Works from', values: ['Checks chosen in advance', 'New questions of telemetry'] },
      { id: 'unknown', label: 'Unpredicted failures', values: ['Missed', 'Investigable'], win: 1 },
    ],
    caption: 'Monitoring fires an alert you planned; observability lets you explain one you didn’t.',
  },
})

const board = boardVisual({
  pillars: {
    title: 'Three pillars',
    items: [
      { id: 'metrics', name: 'Metrics', detail: 'Is it wrong, how much, since when?', mark: 'CHEAP', tone: 'green', markTone: 'green' },
      { id: 'logs', name: 'Logs', detail: 'What exactly happened in this request?', mark: 'COSTLY', tone: 'orange', markTone: 'orange' },
      { id: 'traces', name: 'Traces', detail: 'Where did the time go across services?', mark: 'SAMPLED', tone: 'violet', markTone: 'violet' },
      { id: 'more', name: 'Profiles, RUM', detail: 'Increasingly the fourth and fifth', tone: 'paper', dim: true },
    ],
    caption: 'Each answers a different question; together they let you go from alert to cause.',
  },
  levels: {
    title: 'Log levels',
    items: [
      { id: 'error', name: 'ERROR', detail: 'Something failed that shouldn’t have', tone: 'rose' },
      { id: 'warn', name: 'WARN', detail: 'Unexpected but handled: a fallback ran', tone: 'orange' },
      { id: 'info', name: 'INFO', detail: 'Significant business events only', tone: 'blue' },
      { id: 'debug', name: 'DEBUG / TRACE', detail: 'Off in prod; on per service or request', tone: 'paper' },
    ],
    caption: 'Levels used well make the important lines findable.',
  },
  hygiene: {
    title: 'Hygiene and cost',
    items: [
      { id: 'secrets', name: 'No secrets or PII', detail: 'Mask at the logger', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'once', name: 'Log errors once', detail: 'Where they’re handled', tone: 'blue' },
      { id: 'trace', name: 'Trace ID on every line', detail: 'MDC, AsyncLocalStorage', tone: 'violet' },
      { id: 'cost', name: 'Cut the bill', detail: 'Sample, tier retention, drop health checks', tone: 'green' },
    ],
    caption: 'Logs are usually the largest observability bill. Spring Boot 3.4+ logs JSON natively; Node uses pino.',
  },
})

export const observabilityAndLogs: TechnicalTopic = {
  kind: 'technical',
  id: 'observability-and-logs',
  title: 'Observability and Logs',
  summary: 'Monitoring vs observability, the three pillars working together, and structured logs done well.',
  steps: [
    {
      id: 'monitoring-vs',
      heading: 'That, or why',
      explanation:
        '**Monitoring** tells you *that* something is wrong: you decided in advance what to watch, and an alert fired. **Observability** lets you work out *why*, even for failures nobody predicted, by asking new questions of the telemetry your system already emits.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'pillars',
      heading: 'The three pillars',
      explanation:
        '**Metrics**: numbers aggregated over time; is something wrong, how much, since when? Cheap. **Logs**: timestamped records of events; what exactly happened in this request? Expensive at volume. **Traces**: one request’s path across services with timings per hop; where did the time go? Usually sampled.\n\nProfiles and real user monitoring are increasingly treated as fourth and fifth signals.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'incident',
      heading: 'Together in an incident',
      explanation:
        '1 A **metric** alert fires: checkout p99 is 4 s against a 1 s target. 2 A dashboard narrows it: only `payment`, only since the 14:05 deploy. 3 A **trace** shows 3.6 s in one call to the fraud service. 4 The fraud service’s **logs** for that trace ID show a new query doing a full table scan.\n\nThe glue is **correlation**: the same trace ID on every log line, and exemplars linking metric spikes to example traces.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Metrics: that. Traces: where. Logs: what exactly.' },
    },
    {
      id: 'structured',
      heading: 'Structured beats free text',
      explanation:
        'Log **structured JSON**, with the trace ID and business identifiers on every line, shipped to a central store. Then you can query `event=payment_failed AND provider=stripe` and group by tenant, instead of writing regular expressions at 3 am.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{"ts":"2026-12-17T03:05:12.481Z","level":"ERROR","service":"checkout","env":"prod",
 "traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"00f067aa0ba902b7",
 "event":"payment_failed","orderId":42,"tenantId":"acme","provider":"stripe",
 "durationMs":2004,"error":"TimeoutException","msg":"Payment provider timed out"}`,
      },
    },
    {
      id: 'levels',
      heading: 'Levels used well',
      explanation:
        '**ERROR**: needs attention; something failed that shouldn’t have. **WARN**: unexpected but handled (a retry succeeded, a fallback ran). **INFO**: significant business events, not every function call. **DEBUG / TRACE**: off in production by default; switch on per service or per request when investigating.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'hygiene',
      heading: 'Hygiene and cost',
      explanation:
        'Never log secrets, tokens, passwords, full card numbers or unnecessary personal data; mask them at the logger. Log each error **once**, where it’s handled. Put the trace ID in the logging context (MDC in Java, AsyncLocalStorage in Node) so every line gets it.\n\nLogs are usually the **largest observability bill**: sample noisy success logs, tier retention (hot 7–30 days, then S3), drop health-check logs. Spring Boot 3.4+ logs structured JSON natively; in Node, use pino.',
      callout: { kind: 'watch-out', text: 'Log each error once, where it’s handled, not at every layer.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'obs-vs',
      prompt: 'How does observability differ from monitoring?',
      options: [
        'It lets you work out why, even for failures nobody predicted',
        'It’s just more dashboards',
        'It only uses logs',
        'It replaces alerts',
      ],
      answer: 'It lets you work out why, even for failures nobody predicted',
      explanation: 'Monitoring tells you that something you chose to watch went wrong.',
      stepId: 'monitoring-vs',
    },
    {
      id: 'obs-where',
      prompt: 'Which signal answers “where did the time go across services?”',
      options: ['Traces', 'Metrics', 'Logs', 'Profiles'],
      answer: 'Traces',
      explanation: 'A trace shows each hop as a timed span.',
      stepId: 'pillars',
    },
    {
      id: 'obs-cheap',
      prompt: 'Which pillar is the cheapest, with a fixed cost per series?',
      options: ['Metrics', 'Logs', 'Traces', 'They cost the same'],
      answer: 'Metrics',
      explanation: 'Logs grow with traffic; traces are usually sampled.',
      stepId: 'pillars',
    },
    {
      id: 'obs-glue',
      prompt: 'What ties metrics, traces and logs together in an incident?',
      options: ['Correlation: the same trace ID everywhere, plus exemplars', 'Timestamps alone', 'Host names', 'Log levels'],
      answer: 'Correlation: the same trace ID everywhere, plus exemplars',
      explanation: 'Without it, a request’s story is lost across 40 services.',
      stepId: 'incident',
    },
    {
      id: 'obs-structured',
      prompt: 'Why log structured JSON instead of free text?',
      options: [
        'You can query fields like event and provider and group by tenant',
        'It’s smaller',
        'It’s encrypted',
        'Free text can’t include timestamps',
      ],
      answer: 'You can query fields like event and provider and group by tenant',
      explanation: 'No regular expressions at 3 am.',
      stepId: 'structured',
    },
    {
      id: 'obs-warn',
      prompt: 'A retry succeeded after one failure. Which log level?',
      options: ['WARN', 'ERROR', 'INFO', 'DEBUG'],
      answer: 'WARN',
      explanation: 'Unexpected but handled.',
      stepId: 'levels',
    },
    {
      id: 'obs-once',
      prompt: 'Where should an error be logged?',
      options: ['Once, where it’s handled, with the stack trace', 'At every layer it passes through', 'Only in the browser', 'Nowhere; metrics are enough'],
      answer: 'Once, where it’s handled, with the stack trace',
      explanation: 'Logging at every layer multiplies noise and cost.',
      stepId: 'hygiene',
    },
    {
      id: 'obs-bill',
      prompt: 'Which signal is usually the largest observability bill?',
      options: ['Logs', 'Metrics', 'Traces', 'Dashboards'],
      answer: 'Logs',
      explanation: 'Sample noisy success logs, tier retention, and drop health-check logs.',
      stepId: 'hygiene',
    },
  ],
}
