import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Observability/System Design Masterclass
 * 9 — Observability.md, section "Distributed tracing" (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const svc = (id: string, name: string, sub: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id, name, sub, tone })

const frames: Record<string, FlowFrame> = {
  propagation: {
    title: 'Context propagation',
    nodes: [svc('gw', 'Gateway', 'root span', 'orange'), svc('orders', 'Orders', 'child span'), svc('kafka', 'Kafka', 'message header', 'paper'), svc('email', 'Email', 'child span', 'green')],
    arrows: [
      { from: 'gw', to: 'orders', label: 'traceparent header' },
      { from: 'orders', to: 'kafka', label: 'traceparent in headers' },
      { from: 'kafka', to: 'email', label: 'same trace continues', later: true },
    ],
    caption: 'The trace ID travels in HTTP headers and message headers, so the trace survives async hops.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  'trace-span': {
    title: 'trace 4bf9…',
    ends: ['0 ms', '420 ms'],
    events: [
      { id: 'gw', at: 0.02, label: 'gateway', tone: 'violet' },
      { id: 'orders', at: 0.12, label: 'orders', tone: 'blue' },
      { id: 'db', at: 0.3, label: 'DB query', tone: 'green' },
      { id: 'pay', at: 0.55, label: 'payments', tone: 'orange' },
    ],
    ranges: [
      { id: 'root', from: 0.02, to: 1, label: 'root span', tone: 'violet' },
      { id: 'db-span', from: 0.3, to: 0.48, label: 'db span', tone: 'green' },
      { id: 'pay-span', from: 0.55, to: 0.95, label: 'slowest hop', tone: 'rose' },
    ],
    caption: 'One trace ID; each span has a start, duration and status, nested into a tree. Illustrative timings.',
  },
})

const compare = compareVisual({
  sampling: {
    title: 'Head or tail sampling',
    sides: [{ name: 'Head', holds: '5%', tone: 'blue' }, { name: 'Tail', holds: 'smart', tone: 'green' }],
    rows: [
      { id: 'when', label: 'Decides', values: ['At the start', 'After it completes'] },
      { id: 'cost', label: 'Cost', values: ['Cheap', 'Needs buffering'], win: 0 },
      { id: 'keeps', label: 'Errors, slow traces', values: ['Often discarded', 'Always kept'], win: 1 },
    ],
    caption: 'Tail sampling in the Collector keeps the rare traces you actually need.',
  },
})

const board = boardVisual({
  reveals: {
    title: 'What traces reveal',
    items: [
      { id: 'serial', name: 'Serial calls', detail: 'That could run in parallel', tone: 'orange' },
      { id: 'n1', name: 'N+1 queries', detail: '100 identical DB spans', tone: 'rose' },
      { id: 'which', name: 'Which call timed out', detail: 'Of 12 downstreams', tone: 'violet' },
      { id: 'storms', name: 'Retry storms', detail: 'Repeats with growing gaps', tone: 'rose' },
      { id: 'queue', name: 'Time in queues', detail: 'Between producer and consumer', tone: 'blue' },
    ],
    caption: 'Add attributes like order.id and tenant.id to find the trace behind a complaint.',
  },
})

export const distributedTracing: TechnicalTopic = {
  kind: 'technical',
  id: 'distributed-tracing',
  title: 'Distributed Tracing',
  summary: 'Traces, spans and context propagation, OpenTelemetry, sampling, and what traces reveal.',
  steps: [
    {
      id: 'trace-span',
      heading: 'Traces and spans',
      explanation:
        'A **trace** follows one request through every service it touches, identified by a trace ID. A **span** is one unit of work in it (an HTTP call, a DB query, a queue publish), with a start time, duration, status and attributes. Spans nest into a tree, so you see at a glance where latency comes from and where an error started.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'propagation',
      heading: 'Context propagation',
      explanation:
        'The trace ID and parent span ID travel with the request. The W3C **`traceparent`** header is the standard for HTTP and gRPC. For queues, put it in **message headers or attributes**, so traces continue across async hops.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'otel',
      heading: 'OpenTelemetry',
      explanation:
        '**OpenTelemetry** (OTel) is the standard: one vendor-neutral set of APIs, SDKs and the Collector for traces, metrics and logs. Instrument once, then send to any backend: Jaeger, Grafana Tempo, AWS X-Ray, Datadog, Honeycomb.\n\nAuto-instrumentation covers common frameworks with no code changes: the OTel Java agent and `@opentelemetry/auto-instrumentations-node`.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`,
      },
    },
    {
      id: 'sampling',
      heading: 'Sampling',
      explanation:
        'Tracing every request at high volume is expensive. **Head sampling** decides at the start (keep 5%): cheap, but it may discard the rare slow or failed request you needed. **Tail sampling** decides after the trace completes, in the Collector: keep all errors and slow traces plus a small share of normal ones. More useful, but it needs buffering.',
      callout: { kind: 'key-idea', text: 'Tail sampling keeps the errors and slow traces you actually need.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'reveals',
      heading: 'What traces reveal',
      explanation:
        'Calls made one after another that could run in parallel. **N+1 queries** (100 identical DB spans under one request). Which of 12 downstream calls caused a timeout. **Retry storms** (the same call repeated with growing gaps). Time spent waiting in a queue between producer and consumer.\n\nAdd custom attributes (`order.id`, `tenant.id`) so you can find the trace behind a specific customer complaint.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'trc-span',
      prompt: 'What is a span?',
      options: [
        'A whole request’s journey',
        'One unit of work in a trace, like an HTTP call or DB query, with timing and status',
        'A metric label',
        'A log line',
      ],
      answer: 'One unit of work in a trace, like an HTTP call or DB query, with timing and status',
      explanation: 'Spans nest into a tree under one trace ID.',
      stepId: 'trace-span',
    },
    {
      id: 'trc-header',
      prompt: 'Which header carries trace context over HTTP and gRPC?',
      options: ['Retry-After', 'Authorization', 'W3C traceparent', 'X-Request-ID'],
      answer: 'W3C traceparent',
      explanation: 'It carries the trace ID and the parent span ID.',
      stepId: 'propagation',
    },
    {
      id: 'trc-kafka',
      prompt: 'How does a trace follow a request through Kafka?',
      options: [
        'Use the same partition key',
        'Log the offset',
        'It can’t cross Kafka',
        'Put the trace context in the message headers',
      ],
      answer: 'Put the trace context in the message headers',
      explanation: 'The consumer continues the same trace.',
      stepId: 'propagation',
    },
    {
      id: 'trc-otel',
      prompt: 'Why instrument with OpenTelemetry?',
      options: [
        'It’s the only tool that does logs',
        'It’s required by AWS',
        'It stores data itself',
        'Instrument once, then send to any backend without re-instrumenting',
      ],
      answer: 'Instrument once, then send to any backend without re-instrumenting',
      explanation: 'Vendor-neutral APIs, SDKs and the Collector.',
      stepId: 'otel',
    },
    {
      id: 'trc-tail',
      prompt: 'Why prefer tail sampling over head sampling?',
      options: [
        'It keeps every trace',
        'It decides after the trace completes, so it can keep every error and slow trace',
        'It’s cheaper',
        'It needs no buffering',
      ],
      answer: 'It decides after the trace completes, so it can keep every error and slow trace',
      explanation: 'Head sampling may throw away the rare trace you needed.',
      stepId: 'sampling',
    },
    {
      id: 'trc-n-plus-one',
      prompt: 'A trace shows 100 identical DB spans under one request. What is it?',
      options: ['A retry storm', 'An N+1 query pattern', 'A cache hit', 'Head sampling'],
      answer: 'An N+1 query pattern',
      explanation: 'Traces reveal patterns that metrics can’t.',
      stepId: 'reveals',
    },
  ],
}
