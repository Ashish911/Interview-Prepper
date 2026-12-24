import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 8, sections 8.1–8.6, with Questions from its
 * interview bank, Q111–120 (ADR-0001). Nothing here may contradict them; new
 * facts go back into them.
 */

const compare = compareVisual({
  probes: {
    title: 'Liveness or readiness',
    sides: [{ name: 'Liveness', holds: 'L', tone: 'rose' }, { name: 'Readiness', holds: 'R', tone: 'green' }],
    rows: [
      { id: 'asks', label: 'Asks', values: ['Broken for good?', 'Can it serve now?'] },
      { id: 'fail', label: 'On failure', values: ['Restart', 'Out of the LB'] },
      { id: 'db', label: 'Include the DB?', values: ['Never', 'Only if useless without'] },
      { id: 'shutdown', label: 'At shutdown', values: ['Stays up', 'Goes false first'] },
    ],
    caption: 'A database check in liveness restarts every instance at once when the database blips.',
  },
})

const board = boardVisual({
  metrics: {
    title: 'Micrometer meters',
    items: [
      { id: 'counter', name: 'Counter', detail: 'Only goes up: orders.placed', tone: 'blue' },
      { id: 'gauge', name: 'Gauge', detail: 'Samples a current value: queue size', tone: 'green' },
      { id: 'timer', name: 'Timer', detail: 'Durations with percentiles', tone: 'violet' },
      { id: 'summary', name: 'Distribution summary', detail: 'Sizes or amounts', tone: 'orange' },
      { id: 'tags', name: 'Bounded tags only', detail: 'Never user ids or raw URLs', mark: 'CARDINALITY', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Every distinct tag combination is a separate time series. Track rate, errors and duration per endpoint.',
  },
  'slow-endpoint': {
    title: 'Why is it slow?',
    items: [
      { id: 'scope', name: 'Scope it with metrics', detail: 'Which percentile, since when, which deploy', holds: '1', tone: 'blue' },
      { id: 'trace', name: 'Read a slow trace', detail: 'Repeated DB spans: N+1. A gap: pool wait', holds: '2', tone: 'violet' },
      { id: 'logs', name: 'Logs by trace id', holds: '3', tone: 'green' },
      { id: 'jvm', name: 'JVM and host signals', detail: 'GC, CPU throttling, pool saturation', holds: '4', tone: 'orange' },
      { id: 'profile', name: 'Profile', detail: 'JFR, flame graphs, thread dumps', holds: '5', tone: 'paper' },
    ],
    caption: 'Time with no spans at all means CPU work or lock contention in your own code.',
  },
})

const timeline = timelineVisual({
  shutdown: {
    title: 'Graceful shutdown',
    ends: ['SIGTERM', 'killed'],
    events: [
      { id: 'term', at: 0.03, label: 'SIGTERM', detail: 'not ready', tone: 'orange' },
      { id: 'drain', at: 0.3, label: 'drain', detail: 'in-flight finish', tone: 'blue' },
      { id: 'close', at: 0.48, label: 'close', detail: 'listeners, pools', tone: 'violet' },
      { id: 'exit', at: 0.66, label: 'exit', tone: 'green' },
      { id: 'kill', at: 0.98, label: 'platform kill', detail: 'grace ends', tone: 'rose' },
    ],
    ranges: [
      { id: 'spring', from: 0.03, to: 0.66, label: 'Spring: 30 s max', tone: 'blue' },
      { id: 'platform', from: 0.03, to: 0.98, label: 'platform grace', tone: 'orange' },
    ],
    caption: 'The platform’s grace period must be longer than Spring’s, or the process is killed partway through.',
  },
})

export const springObservability: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-observability',
  title: 'Running in Production: Observability',
  summary: 'Actuator, liveness and readiness, Micrometer metrics, distributed tracing, useful logs and graceful shutdown.',
  steps: [
    {
      id: 'actuator',
      heading: 'Actuator',
      explanation:
        'Actuator adds `health`, `info`, `metrics`, `prometheus` and `loggers`, plus diagnostics such as `env`, `beans`, `threaddump` and `heapdump`. Those are dangerous: a heap dump can hold passwords, and exposed endpoints have caused real breaches.\n\nExpose only what you need (only `health` by default), on a **separate management port** inside the network.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `management:
  server.port: 8081
  endpoints.web.exposure.include: health,info,prometheus
  endpoint.health:
    show-details: when-authorized
    probes.enabled: true`,
      },
    },
    {
      id: 'probes',
      heading: 'Health checks and probes',
      explanation:
        '**Liveness** asks whether the process is broken beyond repair, and fails into a restart. **Readiness** asks whether it can serve now, and fails into leaving the load balancer. Mixing them up causes outages.\n\nKeep custom health indicators fast, and point the AWS load balancer at readiness.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'metrics',
      heading: 'Metrics with Micrometer',
      explanation:
        '**Micrometer** is to metrics what SLF4J is to logging: record once, export anywhere. Boot records HTTP latency, JVM memory and GC, pools and caches automatically; add business metrics of your own.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tracing',
      heading: 'Distributed tracing',
      explanation:
        'A **trace** records a request’s whole journey; each step is a **span**. The context travels in the W3C `traceparent` header. Boot 3 replaced Sleuth with **Micrometer Tracing**, Boot 4 adds an OpenTelemetry starter, sampling defaults to 10%, and the **trace id is added to every log line**.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `GET /api/orders/42
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01

# The same trace id appears on every log line and downstream call`,
      },
    },
    {
      id: 'slow-endpoint',
      heading: 'Why is this endpoint slow?',
      explanation:
        'Work from broad to narrow: metrics, then a trace’s timeline, then that request’s logs, then JVM signals, and only then a profiler.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'logs',
      heading: 'Logs that help',
      explanation:
        'Every line carries a **correlation id** through SLF4J’s per-thread **MDC**, which must be cleared after each request and copied to async threads. Write **structured** JSON logs (built in since Boot 3.4) so platforms filter on fields.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `log.atWarn()
   .addKeyValue("orderId", id)
   .log("Payment declined");
// {"level":"WARN","orderId":42,"traceId":"4bf9…","message":"Payment declined"}`,
      },
    },
    {
      id: 'shutdown',
      heading: 'Shutting down gracefully',
      explanation:
        'With `server.shutdown=graceful`, the default since Boot 3.4, SIGTERM makes the service report not ready, stop accepting connections, and finish in-flight requests, up to 30 seconds by default.\n\nLoad balancers deregister asynchronously, so add a short pre-stop delay. Long jobs should be resumable.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'spring-obs-heapdump',
      prompt: 'Why is an exposed /actuator/heapdump dangerous?',
      options: ['A heap dump can contain passwords and personal data', 'It slows the service', 'It deletes the heap', 'It isn’t'],
      answer: 'A heap dump can contain passwords and personal data',
      explanation: 'Expose only what you need, on a separate internal port.',
      stepId: 'actuator',
    },
    {
      id: 'spring-obs-liveness-db',
      prompt: 'Why not put a database check in the liveness probe?',
      options: ['A DB blip fails every instance’s liveness and restarts them all at once', 'It’s too slow', 'Liveness can’t reach databases', 'It’s fine'],
      answer: 'A DB blip fails every instance’s liveness and restarts them all at once',
      explanation: 'Liveness reflects internal state only.',
      stepId: 'probes',
    },
    {
      id: 'spring-obs-readiness',
      prompt: 'What happens when readiness fails?',
      options: ['The instance is taken out of the load balancer, not restarted', 'It is restarted', 'It is deleted', 'Nothing'],
      answer: 'The instance is taken out of the load balancer, not restarted',
      explanation: 'Liveness failures cause restarts.',
      stepId: 'probes',
    },
    {
      id: 'spring-obs-tags',
      prompt: 'Why never tag a metric with the user id?',
      options: ['Each distinct tag value makes a new time series and can overwhelm monitoring', 'It’s a privacy law', 'Micrometer forbids it', 'It slows the request'],
      answer: 'Each distinct tag value makes a new time series and can overwhelm monitoring',
      explanation: 'Use bounded values such as status or the URI template.',
      stepId: 'metrics',
    },
    {
      id: 'spring-obs-gauge',
      prompt: 'Which meter fits the current number of pending orders?',
      options: ['Gauge', 'Counter', 'Timer', 'Distribution summary'],
      answer: 'Gauge',
      explanation: 'A counter only ever goes up.',
      stepId: 'metrics',
    },
    {
      id: 'spring-obs-traceparent',
      prompt: 'How does trace context travel between services over HTTP?',
      options: ['In the W3C traceparent header', 'In a cookie', 'In the URL', 'It doesn’t'],
      answer: 'In the W3C traceparent header',
      explanation: 'For Kafka, it travels in message headers.',
      stepId: 'tracing',
    },
    {
      id: 'spring-obs-many-spans',
      prompt: 'A slow trace shows hundreds of identical database spans. What’s the likely cause?',
      options: ['An N+1 query problem', 'A slow network', 'GC pauses', 'A cold cache'],
      answer: 'An N+1 query problem',
      explanation: 'One long query span would mean a slow query instead.',
      stepId: 'slow-endpoint',
    },
    {
      id: 'spring-obs-mdc',
      prompt: 'Why must the MDC be cleared after each request?',
      options: ['It is thread-local, and pool threads serve the next request', 'It fills the disk', 'Logback requires it', 'It needn’t be'],
      answer: 'It is thread-local, and pool threads serve the next request',
      explanation: 'It must also be copied to async threads.',
      stepId: 'logs',
    },
    {
      id: 'spring-obs-grace',
      prompt: 'Spring waits up to 30 s on shutdown, but the platform grace period is 20 s. What happens?',
      options: ['The process is killed partway through draining', 'Spring finishes anyway', 'The platform waits for Spring', 'Nothing'],
      answer: 'The process is killed partway through draining',
      explanation: 'The platform’s grace must be longer than Spring’s.',
      stepId: 'shutdown',
    },
  ],
}
