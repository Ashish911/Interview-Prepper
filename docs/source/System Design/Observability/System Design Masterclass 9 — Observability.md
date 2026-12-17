# System Design Masterclass 9 — Observability

Dec 17, 2026 · @Ashish Dongol

Source Document for the Observability Module (System Design → Observability). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Observability and Logs, Metrics, Distributed Tracing, and SLOs, Alerting and the Pipeline (with tooling and the interview playbook).

## Monitoring vs observability

Monitoring tells you *that* something is wrong: you decided in advance what to watch, and an alert fired. Observability lets you work out *why*, including for failures nobody predicted, by asking new questions of the telemetry your system already emits.

**The three pillars**

| Signal | What it is | Answers | Cost profile |
| --- | --- | --- | --- |
| Metrics | Numbers aggregated over time (counters, gauges, histograms) | Is something wrong? How much? Since when? | Cheap; fixed cost per series |
| Logs | Timestamped records of discrete events | What exactly happened in this request? | Expensive at volume; cost grows with traffic |
| Traces | The path of one request across services, with timings per hop | Where did the time go? Which service failed? | Moderate; usually sampled |

Profiles (continuous CPU and memory profiling) and real user monitoring are increasingly treated as fourth and fifth signals.

**How they work together in an incident**

1. A **metric** alert fires: checkout p99 latency is 4 s against a 1 s target.
2. A dashboard narrows it down: only the `payment` endpoint, only since the 14:05 deploy.
3. A **trace** of a slow request shows 3.6 s spent in a single call to the fraud service.
4. The fraud service’s **logs** for that trace ID show a new database query doing a full table scan.

The glue is **correlation**: the same trace ID in every log line, and exemplars linking metric spikes to example traces.

**Why it matters more in distributed systems.** In a monolith you can attach a debugger. With 40 microservices, queues and serverless functions, a single user action touches a dozen processes. Without a trace ID following it, the request’s story is lost.

## Logs

Log structured JSON, include the trace ID and the business identifiers on every line, and ship logs to a central store. A log you can't search or correlate is barely better than no log.

**Structured beats free text**

```json
{"ts":"2026-12-17T03:05:12.481Z","level":"ERROR","service":"checkout","env":"prod",
 "traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"00f067aa0ba902b7",
 "event":"payment_failed","orderId":42,"tenantId":"acme","provider":"stripe",
 "durationMs":2004,"error":"TimeoutException","msg":"Payment provider timed out"}
```

You can then query `event=payment_failed AND provider=stripe` and group by tenant. With free text you'd be writing regular expressions at 3 am.

**Log levels used well**

- **ERROR:** needs attention; something failed that shouldn't have.
- **WARN:** unexpected but handled (a retry succeeded, a fallback was used).
- **INFO:** significant business events (order placed, user signed up), not every function call.
- **DEBUG / TRACE:** off in production by default; switch on per service or per request when investigating.

**Hygiene rules**

- Never log secrets, tokens, passwords, full card numbers or unnecessary personal data. Mask them at the logger.
- Log each error once, where it is handled, with the stack trace, not at every layer it passes through.
- Put a correlation or trace ID in the logging context (MDC in Java, AsyncLocalStorage in Node), so every line gets it automatically.
- Watch volume: logs are usually the largest observability bill. Sample noisy success logs, set retention tiers (hot for 7–30 days, then archive to S3), and drop health-check logs.

**Pipeline.** The app writes JSON to stdout → an agent (Fluent Bit, the CloudWatch agent, the OpenTelemetry Collector) → a store and search tool: CloudWatch Logs Insights, OpenSearch/ELK, Grafana Loki, Datadog or Splunk.

**Spring and Node.** Spring Boot 3.4+ supports structured JSON logging natively (`logging.structured.format.console=ecs`), and Micrometer Tracing puts trace IDs into the MDC. In Node, use pino (fast, JSON by default) with the OpenTelemetry instrumentation to inject trace IDs.

## Metrics

Metrics are the cheapest signal and the one that drives alerts and dashboards. Measure the right things with the right type, and watch cardinality, which is the hidden cost.

**Metric types**

| Type | What it does | Example |
| --- | --- | --- |
| Counter | Only goes up; you graph its rate | `http_requests_total` |
| Gauge | Goes up and down | Queue depth, active connections, memory |
| Histogram | Counts values into buckets, so percentiles can be computed across instances | `http_request_duration_seconds` |
| Summary | Percentiles calculated in the client | Rarely preferred, because client-side percentiles can’t be aggregated |

**Use percentiles, not averages.** An average of 200 ms can hide 1% of users waiting 8 seconds. Track p50, p95, p99 and the max. Averaging percentiles across servers is mathematically wrong; aggregate histograms instead.

**What to measure: three standard frameworks**

- **RED for services:** **R**ate (requests per second), **E**rrors (failed requests per second), **D**uration (latency distribution).
- **USE for resources:** **U**tilisation, **S**aturation (queued work), **E**rrors, for CPU, memory, disk, network and connection pools.
- **Google’s four golden signals:** latency, traffic, errors, saturation.

Add **business metrics**: orders per minute, payment success rate, sign-ups. These often catch problems that technical metrics miss, like a broken checkout button that produces no errors at all.

**Cardinality, the hidden cost.** Every unique combination of label values is a separate time series. Labelling by `status_code` and `endpoint` is fine. Labelling by `userId` or `orderId` creates millions of series and can overload or bankrupt your metrics system. High-cardinality detail belongs in logs and traces.

**Tools.** Prometheus (pull-based scraping) with Grafana dashboards is the open-source standard; Amazon Managed Prometheus and Grafana host them. Also CloudWatch metrics, Datadog and New Relic. In Spring Boot, Micrometer and Actuator expose `/actuator/prometheus` out of the box. In Node, use `prom-client` or OpenTelemetry metrics.

## Distributed tracing

A trace follows one request through every service it touches. It shows each hop as a timed *span*, so you can see at a glance where latency comes from and where an error started.

**Core concepts**

- **Trace:** the whole journey of one request, identified by a trace ID.
- **Span:** one unit of work within it (an HTTP call, a DB query, a queue publish), with a start time, duration, status and attributes. Spans nest into a tree.
- **Context propagation:** the trace ID and parent span ID travel with the request. The W3C `traceparent` header is the standard for HTTP and gRPC; for queues, put it in message headers or attributes so traces continue across async hops.

```http
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

**OpenTelemetry (OTel) is the standard.** One vendor-neutral set of APIs, SDKs and the Collector for traces, metrics and logs. Instrument once, then send to any backend: Jaeger, Grafana Tempo, AWS X-Ray, Datadog, Honeycomb, New Relic. Auto-instrumentation covers common frameworks with no code changes: the OTel Java agent (`-javaagent:opentelemetry-javaagent.jar`) and `@opentelemetry/auto-instrumentations-node`.

**Sampling.** Tracing every request at high volume is expensive.

- **Head sampling:** decide at the start (for example keep 5%). Cheap, but may discard the rare slow or failed request you needed.
- **Tail sampling:** decide after the trace completes, in the Collector. Keep all errors and slow traces plus a small share of normal ones. More useful, but it needs buffering.

**What traces reveal that metrics can’t**

- Calls made one after another that could run in parallel.
- N+1 query patterns (100 identical DB spans under one request).
- Which of 12 downstream calls caused a timeout.
- Retry storms (the same call repeated with growing gaps).
- Time spent waiting in a queue between producer and consumer.

**Add custom attributes** for business context (`order.id`, `tenant.id`, `payment.provider`) so you can find the trace for a specific customer complaint.

## SLIs, SLOs and alerting

Alert on what users feel, not on every internal twitch. SLOs turn “is the system healthy?” into a number that engineering and the business agree on, and the error budget tells you when to slow down and fix reliability.

**Definitions**

- **SLI (indicator):** a measured ratio of good events. Example: the share of checkout requests that succeed in under 1 s.
- **SLO (objective):** the target for that SLI over a window. Example: 99.9% over 28 days.
- **SLA (agreement):** a contract with customers, with penalties. Set it looser than the internal SLO.
- **Error budget:** 100% − SLO. At 99.9% over 30 days you may “spend” about 43 minutes of bad service. Budget remaining → ship features. Budget burned → prioritise reliability work.

**Good SLIs by system type**

| System | SLI |
| --- | --- |
| Request/response API | Availability (non-5xx share) and latency (share under a threshold) |
| Queue / pipeline | Freshness (age of the oldest unprocessed item), correctness |
| Storage | Durability, read and write availability |
| Real-time | End-to-end delivery latency, connection success rate |

**Alerting principles**

- **Page on symptoms, not causes.** “Checkout error rate breaching the SLO” pages someone. “CPU at 85%” goes on a dashboard or into a ticket, because high CPU with happy users isn’t an emergency.
- **Burn-rate alerts.** Alert when the error budget is being spent too fast. Common multi-window setup: page if you’d burn 2% of the monthly budget in 1 hour (a 14.4× burn rate) *and* the last 5 minutes confirm it; open a ticket if you’d burn 10% in 3 days.
- **Every page must be actionable** and link to a runbook and a dashboard.
- **Kill noisy alerts.** Alert fatigue makes people ignore the alert that matters.
- **Synthetic checks** (CloudWatch Synthetics, Checkly) probe key user journeys from outside, which catches DNS, certificate and CDN failures that internal metrics never see.

**After an incident.** Hold a blameless postmortem: timeline, impact, root and contributing causes, what went well, and action items with owners. Each postmortem should improve detection (a missing alert) or diagnosis (a missing span or log field).

## Tooling and pipeline architecture

The modern default is to instrument with OpenTelemetry, run an OTel Collector as the single pipeline, and choose backends separately. That keeps you free to change vendors without re-instrumenting every service.

**The pipeline**

1. **Instrument:** OTel SDK or agent in each service, plus framework metrics (Micrometer, `prom-client`) and structured logs to stdout.
2. **Collect:** an OTel Collector, as a sidecar, a per-node agent (DaemonSet) or a central gateway. It batches, filters, redacts PII, tail-samples traces and adds metadata such as cluster, region and version.
3. **Store and query:** separate backends per signal, or one platform for all.
4. **Visualise and alert:** dashboards, SLO tracking, alert routing to PagerDuty or Opsgenie, and chat notifications.

*Diagram: One collector pipeline, with backends you can swap (telemetry pipeline · services, OTel Collector, three backends, dashboards)*

Every service sends OTLP to the Collector; swapping a backend changes Collector config, not application code.

**Common stacks**

| Stack | Metrics | Logs | Traces | Notes |
| --- | --- | --- | --- | --- |
| AWS native | CloudWatch metrics / Managed Prometheus | CloudWatch Logs Insights | X-Ray (via ADOT, the AWS OTel distribution) | Least to operate on AWS; cost grows with log volume |
| Grafana open source (LGTM) | Prometheus / Mimir | Loki | Tempo | Popular, self-hostable, or use Grafana Cloud |
| Elastic | Elastic metrics | Elasticsearch / OpenSearch | Elastic APM | Strong log search |
| SaaS | Datadog, New Relic, Honeycomb, Dynatrace | Same | Same | Fastest to adopt, highest bill at scale |

**Dashboards that work.** One overview dashboard per service, built from the top down: SLO status, then RED metrics, then dependencies (DB, cache, queues), then resources (USE). Annotate deploys on every graph, because “what changed?” is the first question in most incidents.

**Cost control.** Sample traces (tail sampling), drop or aggregate noisy logs at the Collector, cap metric cardinality, and tier retention. Observability commonly becomes one of the largest infrastructure bills if left unmanaged.

**Observability for async and serverless.** Propagate trace context through SQS, SNS, Kafka and EventBridge message attributes. Emit queue lag and DLQ depth as metrics. Use Lambda Powertools (Java, TypeScript) for structured logs, metrics and tracing in Lambda functions.

## Interview playbook and cheat sheet

End every system design answer with a short observability section: the SLOs you’d set, the RED metrics per service, trace propagation across sync and async hops, and what would page someone. Few candidates do this, so it stands out.

**Questions to practise**

- [ ] Latency doubled after a deploy and nothing is erroring. How do you find the cause?
- [ ] Define SLIs and SLOs for a food delivery app’s order flow.
- [ ] Why page on SLO burn rate rather than CPU usage?
- [ ] How does a trace follow a request through Kafka?
- [ ] Your observability bill tripled this quarter. Where do you cut?
- [ ] Why shouldn’t `userId` be a metric label? Where does that data go instead?
- [ ] Metrics, logs, traces: which do you reach for first, and why?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Know something is wrong | Metrics + SLO burn-rate alerts |
| Know where | Distributed traces (OpenTelemetry) |
| Know exactly what happened | Structured logs with trace IDs |
| Service health | RED: rate, errors, duration (p50/p95/p99) |
| Resource health | USE: utilisation, saturation, errors |
| Silent business failures | Business metrics + synthetic checks |
| Vendor freedom | OTel SDKs + Collector |
| Control cost | Tail sampling, log filtering, low-cardinality labels, retention tiers |
| Async visibility | Trace context in message headers, queue lag metrics |
| Learn from incidents | Blameless postmortems with detection action items |

**Connect to your stack.** For Spring Boot: Actuator + Micrometer (metrics), Micrometer Tracing with an OTel bridge (traces), and structured JSON logging with trace IDs in the MDC. For Node: pino + OTel auto-instrumentation. On AWS: CloudWatch, X-Ray via ADOT, and Lambda Powertools.
