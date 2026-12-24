import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Batch & Stream Processing/System Design
 * Masterclass 12 — Batch and stream processing.md, sections "Architectures
 * and guarantees", "Tools" and "Interview playbook and cheat sheet"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const sources: FlowNode = { id: 'sources', name: 'Apps', tone: 'violet' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'retention', tone: 'orange' }
const flink: FlowNode = { id: 'flink', name: 'Flink', sub: 'stream job', tone: 'blue' }
const lake: FlowNode = { id: 'lake', name: 'Lake', sub: 'Iceberg', tone: 'green' }
const realtime: FlowNode = { id: 'rt', name: 'Live', sub: 'Druid', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  kappa: {
    title: 'Kappa with a lakehouse',
    nodes: [sources, kafka, flink, realtime, lake],
    arrows: [
      { from: 'sources', to: 'kafka', label: 'events' },
      { from: 'kafka', to: 'flink', label: 'stream' },
      { from: 'flink', to: 'rt', label: 'live aggregates', tone: 'green' },
      { from: 'kafka', to: 'lake', label: 'archive', later: true },
    ],
    caption: 'One streaming path for fresh results; the lake keeps history for batch analysis.',
  },
  reprocess: {
    title: 'Reprocess by replay',
    nodes: [kafka, { id: 'v1', name: 'Job v1', tone: 'muted' }, { id: 'v2', name: 'Job v2', sub: 'new logic', tone: 'blue' }, realtime],
    arrows: [
      { from: 'kafka', to: 'v2', label: 'replay from start' },
      { from: 'v1', to: 'rt', label: 'still serving' },
      { from: 'v2', to: 'rt', label: 'switch over', tone: 'green', later: true },
    ],
    caption: 'To reprocess, replay the log through a new job version, then switch over.',
  },
  lambda: {
    title: 'Lambda architecture',
    nodes: [
      { id: 'events', name: 'Events', tone: 'violet' },
      { id: 'batch', name: 'Batch', sub: 'accurate', tone: 'blue' },
      { id: 'speed', name: 'Speed', sub: 'fast', tone: 'orange' },
      { id: 'serve', name: 'Serving', holds: 'merge', tone: 'green' },
    ],
    arrows: [
      { from: 'events', to: 'batch', label: 'all data' },
      { from: 'events', to: 'speed', label: 'recent' },
      { from: 'batch', to: 'serve', label: 'slow, exact', later: true },
      { from: 'speed', to: 'serve', label: 'fast, rough', tone: 'orange' },
    ],
    caption: 'Robust, but you write and maintain the logic twice.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  guarantees: {
    title: 'Processing guarantees',
    items: [
      { id: 'most', name: 'At-most-once', detail: 'Under-countable metrics only', mark: 'LOSES', tone: 'rose', markTone: 'rose' },
      { id: 'least', name: 'At-least-once', detail: 'Idempotent sinks: upsert by key', mark: 'DOUBLES', tone: 'orange', markTone: 'orange' },
      { id: 'exactly', name: 'Exactly-once', detail: 'Flink checkpoints, exactly_once_v2', mark: 'INSIDE', tone: 'green', markTone: 'green' },
      { id: 'reconcile', name: 'Daily reconciliation', detail: 'Recompute money from source', mark: 'ALWAYS', tone: 'violet', markTone: 'violet' },
    ],
    caption: 'Exactly-once covers state inside the system; external side effects still need idempotency.',
  },
  tools: {
    title: 'Tools',
    items: [
      { id: 'spark', name: 'Spark, dbt', detail: 'Large ETL; tested SQL in the warehouse', tone: 'blue' },
      { id: 'airflow', name: 'Airflow, Dagster', detail: 'Orchestration', tone: 'violet' },
      { id: 'flink', name: 'Flink', detail: 'True stateful streaming, fraud rules', tone: 'orange' },
      { id: 'kstreams', name: 'Kafka Streams', detail: 'Streaming inside your Java app', tone: 'green' },
      { id: 'kinesis', name: 'Kinesis, Firehose', detail: 'Simple per-event work; delivery', tone: 'orange' },
      { id: 'olap', name: 'Druid, Pinot', detail: 'Sub-second dashboards', tone: 'paper' },
    ],
    caption: 'A scheduled SQL query beats a Flink cluster if hourly data is fine.',
  },
  playbook: {
    title: 'Interview playbook',
    items: [
      { id: 'fresh', name: 'Freshness first', detail: 'Dashboards: 5 min; fraud: 200 ms', holds: '1', tone: 'blue' },
      { id: 'pick', name: 'Pick per output', detail: 'Batch, micro-batch or stream', holds: '2', tone: 'violet' },
      { id: 'late', name: 'Late data', holds: '3', tone: 'orange' },
      { id: 'sinks', name: 'Idempotent sinks', holds: '4', tone: 'green' },
      { id: 'reconcile', name: 'Reconciliation', holds: '5', tone: 'green' },
    ],
    caption: 'The last three are what most candidates miss.',
  },
})

export const pipelineArchitectures: TechnicalTopic = {
  kind: 'technical',
  id: 'pipeline-architectures',
  title: 'Architectures, Guarantees and Tools',
  summary: 'Lambda vs Kappa, processing guarantees, reconciliation, the tools, and the interview answer.',
  steps: [
    {
      id: 'lambda',
      heading: 'Lambda architecture',
      explanation:
        'Run a **batch layer** (accurate, slow) and a **speed layer** (fast, approximate) side by side, and merge the results when queried. It’s robust, but you write and maintain the logic **twice**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'kappa',
      heading: 'Kappa architecture',
      explanation:
        'Everything is a stream. Most new systems lean this way: one streaming path, with a **lakehouse** for historical analysis.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'reprocess',
      heading: 'Reprocessing in Kappa',
      explanation:
        'To reprocess, **replay the log** from the start through a new version of the job, then switch over. One code path, but it needs long retention and a capable stream engine.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'guarantees',
      heading: 'Processing guarantees',
      explanation:
        '**At-most-once**: may lose events; fine only for metrics you can afford to under-count. **At-least-once**: may double-count after a failure; make sinks idempotent (upserts by key). **Exactly-once (effectively)**: Flink checkpoints with transactional or idempotent sinks, or Kafka Streams with `processing.guarantee=exactly_once_v2`. It covers state and output inside the system; external side effects still need idempotency.\n\n**Reconciliation**: for money-related data, run a daily batch that recomputes totals from source and compares them with the streaming results. Alert on any difference.',
      callout: { kind: 'key-idea', text: 'Even with exactly-once, reconcile money against source every day.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tools',
      heading: 'Tools',
      explanation:
        '**Spark** (EMR, Glue, Databricks): large ETL. **dbt**: tested SQL in the warehouse. **Airflow**, Dagster, Step Functions: orchestration. **Flink**: true stateful streaming, fraud rules. **Kafka Streams / ksqlDB**: streaming inside your Java app, no cluster. **Kinesis + Lambda**: simple per-event work. **Firehose**: managed delivery to S3, Redshift, OpenSearch. **Beam** (Dataflow): one API for both. **Druid, Pinot**: sub-second dashboards on fresh events.',
      callout: { kind: 'key-idea', text: 'A scheduled SQL query beats a Flink cluster if hourly data is fine.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'playbook',
      heading: 'Interview playbook',
      explanation:
        'State the **freshness requirement** first (“dashboards can lag 5 minutes, fraud must decide in 200 ms”), then pick batch, micro-batch or streaming for each output. Mention **late data**, **idempotent sinks** and **reconciliation**, and you’ll cover what most candidates miss.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'pipe-lambda',
      prompt: 'What is the main drawback of the Lambda architecture?',
      options: ['It requires exactly-once', 'You write and maintain the logic twice', 'It has no real-time path', 'It can’t reprocess history'],
      answer: 'You write and maintain the logic twice',
      explanation: 'Once for the batch layer and once for the speed layer.',
      stepId: 'lambda',
    },
    {
      id: 'pipe-kappa',
      prompt: 'How does a Kappa architecture reprocess history?',
      options: [
        'Run a separate batch layer',
        'It can’t',
        'Restore from a database backup',
        'Replay the log through a new job version, then switch over',
      ],
      answer: 'Replay the log through a new job version, then switch over',
      explanation: 'It needs long retention and a capable stream engine.',
      stepId: 'reprocess',
    },
    {
      id: 'pipe-alo',
      prompt: 'With at-least-once processing, how do you avoid double counting in the output?',
      options: ['Switch to at-most-once', 'Disable checkpoints', 'Make sinks idempotent, such as upserts by key', 'Add more partitions'],
      answer: 'Make sinks idempotent, such as upserts by key',
      explanation: 'A replayed event then overwrites instead of adding again.',
      stepId: 'guarantees',
    },
    {
      id: 'pipe-eo',
      prompt: 'What does “exactly-once” in Flink or Kafka Streams not cover?',
      options: [
        'Output to a transactional sink',
        'Input offsets',
        'External side effects, such as sending an email',
        'Internal state',
      ],
      answer: 'External side effects, such as sending an email',
      explanation: 'Those still need idempotency.',
      stepId: 'guarantees',
    },
    {
      id: 'pipe-reconcile',
      prompt: 'What extra safeguard does the masterclass recommend for money-related streaming data?',
      options: [
        'A daily batch that recomputes totals from source and alerts on differences',
        'Longer windows',
        'At-most-once delivery',
        'Running two stream jobs',
      ],
      answer: 'A daily batch that recomputes totals from source and alerts on differences',
      explanation: 'Reconciliation catches what guarantees miss.',
      stepId: 'guarantees',
    },
    {
      id: 'pipe-simplest',
      prompt: 'Hourly data is fine for a report. What should you reach for?',
      options: ['A Lambda architecture', 'Kafka Streams', 'A scheduled SQL query in the warehouse', 'A Flink cluster'],
      answer: 'A scheduled SQL query in the warehouse',
      explanation: 'Pick the simplest tool that meets the freshness requirement.',
      stepId: 'tools',
    },
    {
      id: 'pipe-first',
      prompt: 'What should you state first when designing a data pipeline in an interview?',
      options: ['The tool you prefer', 'The number of Kafka partitions', 'The freshness requirement for each output', 'The file format'],
      answer: 'The freshness requirement for each output',
      explanation: 'Then pick batch, micro-batch or streaming per output.',
      stepId: 'playbook',
    },
  ],
}
