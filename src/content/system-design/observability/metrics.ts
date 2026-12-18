import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/System Design/Observability/System Design Masterclass
 * 9 — Observability.md, section "Metrics" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const board = boardVisual({
  types: {
    title: 'Metric types',
    items: [
      { id: 'counter', name: 'Counter', detail: 'Only goes up; graph its rate', tone: 'blue' },
      { id: 'gauge', name: 'Gauge', detail: 'Up and down: queue depth, memory', tone: 'green' },
      { id: 'histogram', name: 'Histogram', detail: 'Buckets: percentiles across instances', mark: 'PREFER', tone: 'violet', markTone: 'violet' },
      { id: 'summary', name: 'Summary', detail: 'Client-side percentiles; can’t aggregate', tone: 'paper', dim: true },
    ],
    caption: 'Histograms let percentiles be computed across the whole fleet.',
  },
  'red-use': {
    title: 'RED, USE, golden signals',
    items: [
      { id: 'red', name: 'RED, for services', detail: 'Rate, Errors, Duration', mark: 'SERVICES', tone: 'blue', markTone: 'blue' },
      { id: 'use', name: 'USE, for resources', detail: 'Utilisation, Saturation, Errors', mark: 'RESOURCES', tone: 'orange', markTone: 'orange' },
      { id: 'golden', name: 'Four golden signals', detail: 'Latency, traffic, errors, saturation', mark: 'GOOGLE', tone: 'green', markTone: 'green' },
    ],
    caption: 'USE covers CPU, memory, disk, network and connection pools.',
  },
  business: {
    title: 'Business metrics',
    items: [
      { id: 'errors', name: 'Error rate', detail: 'Flat: nothing threw', mark: 'OK?', tone: 'green' },
      { id: 'latency', name: 'Latency', detail: 'Normal', mark: 'OK?', tone: 'green' },
      { id: 'orders', name: 'Orders per minute', detail: 'Dropped to zero', mark: 'ALERT', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'A broken checkout button produces no errors at all. Orders per minute catches it.',
  },
  cardinality: {
    title: 'The cardinality trap',
    items: [
      { id: 'status', name: 'status_code', detail: 'A handful of values', mark: 'FINE', tone: 'green', markTone: 'green' },
      { id: 'endpoint', name: 'endpoint', detail: 'Dozens of values', mark: 'FINE', tone: 'green', markTone: 'green' },
      { id: 'user', name: 'userId', detail: 'Millions of time series', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'order', name: 'orderId', detail: 'Belongs in logs and traces', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Each unique label combination is a separate series, and can bankrupt your metrics system.',
  },
  tools: {
    title: 'Tools',
    items: [
      { id: 'prom', name: 'Prometheus + Grafana', detail: 'Pull-based; the open-source standard', tone: 'orange' },
      { id: 'saas', name: 'CloudWatch, Datadog', detail: 'And New Relic', tone: 'blue' },
      { id: 'spring', name: 'Spring Boot', detail: 'Micrometer: /actuator/prometheus', tone: 'green' },
      { id: 'node', name: 'Node', detail: 'prom-client or OpenTelemetry', tone: 'violet' },
    ],
    caption: 'Managed Prometheus and Grafana are available on AWS too.',
  },
})

const bars = barsVisual({
  percentiles: {
    title: 'Average 200 ms',
    scale: 'log',
    bars: [
      { id: 'avg', name: 'Average', value: 200, label: '200 ms', tone: 'muted' },
      { id: 'p50', name: 'p50', value: 120, label: 'fine', tone: 'green' },
      { id: 'p99', name: 'p99', value: 8000, label: '8 s', tone: 'rose' },
    ],
    caption: 'An average can hide 1% of users waiting 8 seconds. Never average percentiles: aggregate histograms.',
  },
})

export const metrics: TechnicalTopic = {
  kind: 'technical',
  id: 'metrics',
  title: 'Metrics',
  summary: 'Metric types, percentiles over averages, RED, USE and golden signals, and the cardinality trap.',
  steps: [
    {
      id: 'types',
      heading: 'Metric types',
      explanation:
        '**Counter**: only goes up, and you graph its rate (`http_requests_total`). **Gauge**: goes up and down (queue depth, connections, memory). **Histogram**: counts values into buckets, so percentiles can be computed **across instances** (`http_request_duration_seconds`). **Summary**: percentiles calculated in the client; rarely preferred, because they can’t be aggregated.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'percentiles',
      heading: 'Percentiles, not averages',
      explanation:
        'An average of 200 ms can hide 1% of users waiting 8 seconds. Track **p50, p95, p99 and the max**.\n\nAveraging percentiles across servers is mathematically wrong; aggregate **histograms** instead.',
      callout: { kind: 'watch-out', text: 'Never average percentiles across servers. Aggregate histograms.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'red-use',
      heading: 'RED, USE and golden signals',
      explanation:
        '**RED for services**: **R**ate (requests per second), **E**rrors, **D**uration. **USE for resources**: **U**tilisation, **S**aturation (queued work), **E**rrors, for CPU, memory, disk, network and connection pools. **Google’s four golden signals**: latency, traffic, errors, saturation.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'business',
      heading: 'Business metrics',
      explanation:
        'Add **business metrics**: orders per minute, payment success rate, sign-ups. They catch problems technical metrics miss, like a broken checkout button that produces **no errors at all**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cardinality',
      heading: 'The cardinality trap',
      explanation:
        'Every unique combination of label values is a separate time series. Labelling by `status_code` and `endpoint` is fine. Labelling by `userId` or `orderId` creates millions of series, and can overload or bankrupt your metrics system.\n\nHigh-cardinality detail belongs in **logs and traces**.',
      callout: { kind: 'key-idea', text: 'Low-cardinality labels on metrics; per-user detail in logs and traces.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tools',
      heading: 'Tools',
      explanation:
        '**Prometheus** (pull-based scraping) with **Grafana** dashboards is the open-source standard, with managed versions on AWS. Also CloudWatch, Datadog and New Relic.\n\nIn Spring Boot, Micrometer and Actuator expose `/actuator/prometheus` out of the box. In Node, use `prom-client` or OpenTelemetry metrics.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'met-counter',
      prompt: 'Which metric type only goes up, and is graphed as a rate?',
      options: ['Counter', 'Gauge', 'Histogram', 'Summary'],
      answer: 'Counter',
      explanation: 'For example http_requests_total.',
      stepId: 'types',
    },
    {
      id: 'met-gauge',
      prompt: 'Queue depth goes up and down. Which metric type?',
      options: ['Gauge', 'Counter', 'Summary', 'Histogram'],
      answer: 'Gauge',
      explanation: 'Counters only go up.',
      stepId: 'types',
    },
    {
      id: 'met-histogram',
      prompt: 'Why prefer histograms over summaries for latency?',
      options: [
        'Histograms can be aggregated across instances to compute percentiles',
        'Summaries are inaccurate',
        'Histograms use less memory',
        'Summaries can’t measure latency',
      ],
      answer: 'Histograms can be aggregated across instances to compute percentiles',
      explanation: 'Summary percentiles are computed in each client and can’t be combined.',
      stepId: 'types',
    },
    {
      id: 'met-average',
      prompt: 'Average latency is 200 ms. What might it hide?',
      options: ['1% of users waiting 8 seconds', 'Nothing', 'Only network latency', 'CPU usage'],
      answer: '1% of users waiting 8 seconds',
      explanation: 'Track p50, p95, p99 and the max.',
      stepId: 'percentiles',
    },
    {
      id: 'met-red',
      prompt: 'What does RED stand for?',
      options: ['Rate, Errors, Duration', 'Requests, Events, Data', 'Reads, Errors, Disk', 'Redundancy, Errors, Downtime'],
      answer: 'Rate, Errors, Duration',
      explanation: 'RED is for services. USE (Utilisation, Saturation, Errors) is for resources.',
      stepId: 'red-use',
    },
    {
      id: 'met-business',
      prompt: 'A checkout button breaks but produces no errors. What catches it?',
      options: ['Business metrics like orders per minute', 'CPU alerts', 'Error-rate alerts', 'Log levels'],
      answer: 'Business metrics like orders per minute',
      explanation: 'Synthetic checks help too.',
      stepId: 'business',
    },
    {
      id: 'met-cardinality',
      prompt: 'Why shouldn’t userId be a metric label?',
      options: [
        'Every unique value is a new time series, so millions of users means millions of series',
        'It’s personal data',
        'Labels can’t hold strings',
        'Prometheus forbids it',
      ],
      answer: 'Every unique value is a new time series, so millions of users means millions of series',
      explanation: 'Put per-user detail in logs and traces instead.',
      stepId: 'cardinality',
    },
  ],
}
