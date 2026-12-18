import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 15 — Metrics pipeline.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const agents: FlowNode = { id: 'agents', name: 'Agents', tone: 'violet' }
const dist: FlowNode = { id: 'dist', name: 'Distrib', sub: 'by series', tone: 'orange' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'buffer', tone: 'paper' }
const ingester = (holds: string): FlowNode => ({ id: 'ing', name: 'Ingesters', sub: 'RF=3', holds, tone: 'blue' })
const s3 = (holds: string): FlowNode => ({ id: 's3', name: 'S3', sub: 'blocks', holds, tone: 'green' })
const query: FlowNode = { id: 'query', name: 'Query', sub: 'frontend', tone: 'orange' }
const dash: FlowNode = { id: 'dash', name: 'Dashboard', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  'write-path': {
    title: 'Write path',
    nodes: [agents, dist, kafka, ingester('head'), s3('2h')],
    arrows: [
      { from: 'agents', to: 'dist', label: 'batched, every 10 s' },
      { from: 'dist', to: 'kafka', label: 'by series hash' },
      { from: 'kafka', to: 'ing', label: 'append + WAL' },
      { from: 'ing', to: 's3', label: 'flush 2h block', later: true },
    ],
    caption: 'Recent samples live compressed in memory; immutable 2-hour blocks flush to object storage.',
  },
  'read-path': {
    title: 'Read path',
    nodes: [dash, query, ingester('recent'), s3('older')],
    arrows: [
      { from: 'dash', to: 'query', label: 'PromQL, 30 days' },
      { from: 'query', to: 'ing', label: 'last few hours' },
      { from: 'query', to: 's3', label: 'older days (cached)' },
      { from: 'query', to: 'dash', label: 'merged, deduped', tone: 'green' },
    ],
    caption: 'The frontend splits long ranges into days, caches results, and merges both tiers.',
  },
}

const flow = cacheFlowVisual(frames)

export const metricsPipeline: TechnicalTopic = {
  kind: 'technical',
  id: 'metrics-pipeline',
  title: 'Metrics Pipeline',
  summary: 'Write-heavy time-series: the name + labels model, cardinality limits, Gorilla compression, blocks and independent alerting.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Ingest (name, labels, timestamp, value) from agents and SDKs; query by labels over ranges with aggregation; dashboards and continuously evaluated alerts; full resolution for days, downsampled for years. Ingestion must **degrade gracefully** (monitoring that breaks in an incident is useless); recent queries under a second; alerts within a minute.\n\n50,000 sources × ~1,000 series = **50M active series**. Every 10 s = **5M samples/s**. ~1.5 bytes a sample after compression ≈ 650 GB a day.',
      callout: { kind: 'key-idea', text: 'The challenge is ingest throughput and cardinality, not raw bytes.' },
    },
    {
      id: 'model',
      heading: 'Data model and storage',
      explanation:
        'A series is a **metric name plus a set of labels**, holding append-only (timestamp, value) samples. Push (OTLP, remote-write, StatsD-style agents) or pull (scrape `/metrics`). Queries are PromQL-style.\n\nAn **inverted index** maps label pairs to series IDs. A **head block** keeps the last ~2 hours per series in memory, with a WAL. Immutable **2-hour blocks** flush to disk or S3 and are compacted. **Rollups** at 1 minute and 1 hour store min, max, sum and count.\n\n**Gorilla compression**: timestamps as delta-of-delta (regular intervals ≈ nothing), values as XOR with the previous value.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `http_requests_total{service="checkout", method="POST", status="500", region="ap-southeast-2"}
  1734480000  1203342
  1734480010  1203388

sum by (service) (rate(http_requests_total{status=~"5.."}[5m]))`,
      },
    },
    {
      id: 'write-path',
      heading: 'Write path',
      explanation:
        'Distributors validate, rate-limit and hash each series to pick its ingesters, replicated three times. Ingesters append to the in-memory head and WAL, and acknowledge. This is roughly how Cortex, Grafana Mimir, Thanos and VictoriaMetrics work.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-path',
      heading: 'Read path',
      explanation:
        'The query frontend splits long ranges into daily chunks, checks a results cache, asks ingesters for the last few hours and store gateways for older blocks, then merges and dedupes replicas. Alerting runs as a **separate**, HA evaluator.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cardinality',
      heading: 'Deep dive: cardinality',
      explanation:
        'Every unique label combination is a separate series held in memory. One developer adding `user_id` as a label can turn 1,000 series into **10 million** and take down ingestion.\n\nDefences: per-tenant series limits at the distributor, rejecting or dropping offending labels, cardinality dashboards, and guidance to put high-cardinality data in **logs or traces** instead.',
      callout: { kind: 'watch-out', text: 'Cardinality is the number-one killer of metrics systems.' },
    },
    {
      id: 'push-pull',
      heading: 'Push vs pull, rollups, alerting',
      explanation:
        '**Pull**: the server discovers targets; a failed scrape means the target is down; awkward for short-lived jobs and NAT. **Push**: targets just send, natural for serverless, but silence is ambiguous. Large systems combine them: local agents scrape and push centrally.\n\nRaw 10 s for ~15 days, 1-minute rollups ~90 days, hourly for years. **Percentiles can’t be rolled up from percentiles**: keep histograms or sketches (DDSketch, t-digest).\n\nAlerting: independent of dashboards, HA pairs, deduped notifications, and a **dead man’s switch** that pages if it stops arriving.',
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'Incident spike → Kafka buffer, per-tenant limits, shed low-priority metrics before alerting ones. Ingester crash → RF=3 and WAL replay. Noisy tenant → **shuffle sharding** over a subset of ingesters. Expensive queries → limits on series and range, result caching, recording rules. Late samples → accept within a small window.\n\nAvailability over consistency: a missing sample is fine, a stalled pipeline isn’t.\n\n**Common mistakes**: samples as rows in a relational DB; ignoring cardinality; averaging percentiles; alerting on the dashboard query path.',
    },
  ],
  questions: [
    {
      id: 'di-metrics-series',
      prompt: 'What identifies a time-series?',
      options: ['A metric name plus a set of labels', 'A host name', 'A timestamp', 'A dashboard'],
      answer: 'A metric name plus a set of labels',
      explanation: 'Each unique combination is its own series.',
      stepId: 'model',
    },
    {
      id: 'di-metrics-volume',
      prompt: '50M active series scraped every 10 s ingest roughly how many samples per second?',
      options: ['5M', '50M', '500k', '50k'],
      answer: '5M',
      explanation: '50M ÷ 10 s.',
      stepId: 'requirements',
    },
    {
      id: 'di-metrics-gorilla',
      prompt: 'Why do regular 10 s timestamps compress to almost nothing in Gorilla encoding?',
      options: ['Delta-of-delta is zero for regular intervals', 'They are dropped', 'They’re stored as text', 'They are hashed'],
      answer: 'Delta-of-delta is zero for regular intervals',
      explanation: 'Values are stored as XOR with the previous value.',
      stepId: 'model',
    },
    {
      id: 'di-metrics-request-id',
      prompt: 'A team adds request_id as a label. What happens?',
      options: [
        'Cardinality explodes into millions of series and can take ingestion down',
        'Queries get faster',
        'Nothing; labels are free',
        'The dashboard shows request IDs',
      ],
      answer: 'Cardinality explodes into millions of series and can take ingestion down',
      explanation: 'Enforce per-tenant series limits; such data belongs in logs or traces.',
      stepId: 'cardinality',
    },
    {
      id: 'di-metrics-p99',
      prompt: 'How do you answer “p99 latency over 30 days” correctly from rollups?',
      options: ['Keep histograms or sketches, since percentiles can’t be averaged', 'Average the hourly p99s', 'Take the max hourly p99', 'Use raw data for 30 days only'],
      answer: 'Keep histograms or sketches, since percentiles can’t be averaged',
      explanation: 'DDSketch or t-digest.',
      stepId: 'push-pull',
    },
    {
      id: 'di-metrics-deadman',
      prompt: 'How do you know alerting itself still works?',
      options: [
        'A dead man’s switch alert that always fires and pages if it stops arriving',
        'Check the dashboard daily',
        'Alerts can’t fail',
        'Run alerts through the dashboard path',
      ],
      answer: 'A dead man’s switch alert that always fires and pages if it stops arriving',
      explanation: 'Ideally plus an independent meta-monitoring stack.',
      stepId: 'push-pull',
    },
    {
      id: 'di-metrics-tenant',
      prompt: 'How do you isolate one noisy tenant?',
      options: ['Shuffle sharding across a subset of ingesters, with per-tenant limits', 'A bigger cluster', 'Delete their data', 'Disable alerting'],
      answer: 'Shuffle sharding across a subset of ingesters, with per-tenant limits',
      explanation: 'Their spike then only touches their own subset.',
      stepId: 'trade-offs',
    },
  ],
}
