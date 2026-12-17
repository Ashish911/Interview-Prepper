import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Observability/System Design Masterclass
 * 9 — Observability.md, sections "SLIs, SLOs and alerting", "Tooling and
 * pipeline architecture" and "Interview playbook and cheat sheet" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const frames: Record<string, FlowFrame> = {
  pipeline: {
    title: 'One collector pipeline',
    nodes: [
      { id: 'svcs', name: 'Services', sub: 'OTel SDK / agent', tone: 'blue' },
      { id: 'collector', name: 'OTel Collector', sub: 'batch, redact, sample', tone: 'orange' },
      { id: 'metrics', name: 'Metrics', sub: 'Prometheus', tone: 'green' },
      { id: 'traces', name: 'Traces', sub: 'Tempo / X-Ray', tone: 'green' },
      { id: 'logs', name: 'Logs', sub: 'Loki / CloudWatch', tone: 'green' },
    ],
    arrows: [
      { from: 'svcs', to: 'collector', label: 'OTLP' },
      { from: 'collector', to: 'metrics', label: 'metrics' },
      { from: 'collector', to: 'traces', label: 'tail-sampled traces' },
      { from: 'collector', to: 'logs', label: 'filtered logs' },
    ],
    caption: 'Swapping a backend changes Collector config, not application code.',
  },
}

const flow = cacheFlowVisual(frames)

export const slosAndAlerting: TechnicalTopic = {
  kind: 'technical',
  id: 'slos-and-alerting',
  title: 'SLOs, Alerting and the Pipeline',
  summary: 'SLIs, SLOs and error budgets, burn-rate alerts, postmortems, and an OpenTelemetry pipeline.',
  steps: [
    {
      id: 'definitions',
      heading: 'SLI, SLO, SLA',
      explanation:
        '**SLI**: a measured ratio of good events, like the share of checkout requests that succeed in under 1 s. **SLO**: the target for it over a window, like 99.9% over 28 days. **SLA**: a contract with penalties; set it looser than the internal SLO.\n\nGood SLIs: availability and latency for APIs; **freshness** (age of the oldest item) for queues and pipelines; durability for storage; end-to-end delivery latency for real-time.',
    },
    {
      id: 'error-budget',
      heading: 'The error budget',
      explanation:
        'The **error budget** is 100% − SLO. At 99.9% over 30 days you may “spend” about **43 minutes** of bad service. Budget remaining → ship features. Budget burned → prioritise reliability work.',
      callout: { kind: 'key-idea', text: 'The error budget turns reliability into a shared, numeric decision.' },
    },
    {
      id: 'symptoms',
      heading: 'Page on symptoms',
      explanation:
        '**Page on symptoms, not causes.** “Checkout error rate breaching the SLO” pages someone. “CPU at 85%” goes on a dashboard or into a ticket, because high CPU with happy users isn’t an emergency.\n\nEvery page must be **actionable**, linking a runbook and a dashboard. Kill noisy alerts: alert fatigue makes people ignore the one that matters.',
    },
    {
      id: 'burn-rate',
      heading: 'Burn-rate alerts',
      explanation:
        'Alert when the budget is being spent too fast. A common multi-window setup: **page** if you’d burn 2% of the monthly budget in 1 hour (a **14.4× burn rate**) *and* the last 5 minutes confirm it; **open a ticket** if you’d burn 10% in 3 days.\n\n**Synthetic checks** probe key journeys from outside, catching DNS, certificate and CDN failures internal metrics never see.',
    },
    {
      id: 'postmortem',
      heading: 'Blameless postmortems',
      explanation:
        'After an incident: timeline, impact, root and contributing causes, what went well, and action items with owners. Each postmortem should improve **detection** (a missing alert) or **diagnosis** (a missing span or log field).',
    },
    {
      id: 'pipeline',
      heading: 'The pipeline',
      explanation:
        'Instrument with **OpenTelemetry**, run an **OTel Collector** as the single pipeline (sidecar, per-node agent or central gateway), and choose backends separately. The Collector batches, filters, **redacts PII**, tail-samples traces and adds metadata such as cluster, region and version.\n\nCommon stacks: AWS native (CloudWatch, X-Ray via ADOT), Grafana LGTM (Mimir, Loki, Tempo), Elastic, or SaaS (Datadog, Honeycomb).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dashboards-cost',
      heading: 'Dashboards and cost',
      explanation:
        'One overview dashboard per service, top down: SLO status, then RED, then dependencies, then resources (USE). **Annotate deploys** on every graph: “what changed?” is the first question in most incidents.\n\nControl cost with tail sampling, log filtering at the Collector, capped cardinality and retention tiers. For async and serverless, propagate trace context through message attributes and emit queue lag and DLQ depth.\n\nEnd every design answer with this: SLOs, RED per service, trace propagation, and what pages someone.',
    },
  ],
  questions: [
    {
      id: 'slo-sla',
      prompt: 'How should an SLA relate to the internal SLO?',
      options: ['The SLA is looser than the SLO', 'The SLA is stricter', 'They must be equal', 'There’s no relationship'],
      answer: 'The SLA is looser than the SLO',
      explanation: 'The SLA carries penalties, so leave room before you breach it.',
      stepId: 'definitions',
    },
    {
      id: 'slo-queue-sli',
      prompt: 'Which SLI suits a queue or pipeline?',
      options: ['Freshness: the age of the oldest unprocessed item', 'Request latency', 'CPU usage', 'Connection count'],
      answer: 'Freshness: the age of the oldest unprocessed item',
      explanation: 'Plus correctness.',
      stepId: 'definitions',
    },
    {
      id: 'slo-budget',
      prompt: 'A 99.9% SLO over 30 days leaves roughly how much error budget?',
      options: ['About 43 minutes', 'About 4 minutes', 'About 8 hours', 'About 1 day'],
      answer: 'About 43 minutes',
      explanation: 'Error budget = 100% − SLO.',
      stepId: 'error-budget',
    },
    {
      id: 'slo-cpu',
      prompt: 'Why not page someone for CPU at 85%?',
      options: [
        'It’s a cause, not a symptom: high CPU with happy users isn’t an emergency',
        'CPU can’t be measured accurately',
        'It’s always fine',
        'Pages are only for databases',
      ],
      answer: 'It’s a cause, not a symptom: high CPU with happy users isn’t an emergency',
      explanation: 'Page on SLO-breaching symptoms; put causes on dashboards.',
      stepId: 'symptoms',
    },
    {
      id: 'slo-burn',
      prompt: 'What burn rate is “2% of the monthly budget in 1 hour”?',
      options: ['14.4×', '2×', '1×', '100×'],
      answer: '14.4×',
      explanation: 'That pages, if the last 5 minutes confirm it.',
      stepId: 'burn-rate',
    },
    {
      id: 'slo-synthetic',
      prompt: 'What do synthetic checks catch that internal metrics miss?',
      options: ['DNS, certificate and CDN failures', 'High CPU', 'Slow queries', 'Memory leaks'],
      answer: 'DNS, certificate and CDN failures',
      explanation: 'They probe key user journeys from outside.',
      stepId: 'burn-rate',
    },
    {
      id: 'slo-postmortem',
      prompt: 'What should every postmortem improve?',
      options: ['Detection or diagnosis', 'Blame assignment', 'The SLA', 'Nothing; it’s a record'],
      answer: 'Detection or diagnosis',
      explanation: 'A missing alert, span or log field.',
      stepId: 'postmortem',
    },
    {
      id: 'slo-collector',
      prompt: 'Why run an OTel Collector as the single pipeline?',
      options: [
        'Swapping a backend changes Collector config, not application code',
        'It stores all data forever',
        'It replaces dashboards',
        'It’s required for logs',
      ],
      answer: 'Swapping a backend changes Collector config, not application code',
      explanation: 'It also batches, redacts PII and tail-samples.',
      stepId: 'pipeline',
    },
    {
      id: 'slo-deploys',
      prompt: 'Why annotate deploys on every graph?',
      options: ['“What changed?” is the first question in most incidents', 'It’s required by Grafana', 'To count deploys', 'To slow deploys down'],
      answer: '“What changed?” is the first question in most incidents',
      explanation: 'A latency jump lined up with a deploy points straight at the cause.',
      stepId: 'dashboards-cost',
    },
  ],
}
