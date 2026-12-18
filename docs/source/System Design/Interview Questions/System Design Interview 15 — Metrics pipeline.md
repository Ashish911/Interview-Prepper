# System Design Interview 15 — Metrics pipeline

Dec 18, 2026 · @Ashish Dongol

Source Document for the Metrics Pipeline Topic (System Design → Design Interviews → Metrics Pipeline). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a metrics monitoring system like Datadog, Prometheus at scale or CloudWatch: collect numeric time-series from thousands of services and hosts, store them efficiently, power dashboards and queries, and fire alerts. It’s a write-heavy, time-ordered, append-only workload where recent data is queried far more than old data.

**Functional requirements**

- Ingest metrics (name, labels/tags, timestamp, value) from agents and SDKs.
- Query by metric and labels over time ranges, with aggregation (sum, rate, percentiles) and grouping.
- Dashboards and alert rules evaluated continuously.
- Retention: full resolution for days, downsampled for months or years.

**Non-functional requirements:** ingestion must keep up and degrade gracefully (monitoring that breaks during an incident is useless); recent-data queries in under a second; alerting latency under a minute; storage efficient.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Sources | 50,000 hosts and containers | — |
| Series per source | \~1,000 | 50M active time-series |
| Scrape interval | 10 s | 5M samples/s ingested |
| Bytes per sample | \~1.5 bytes after Gorilla-style compression (vs 16 raw) | \~7.5 MB/s, \~650 GB/day |

**Takeaway:** the challenge is ingest throughput and *cardinality* (number of unique series), not raw bytes. Use specialised time-series compression and storage.

## API and data model

A time-series is identified by a metric name plus a set of labels. Each series is an append-only list of (timestamp, value) samples. Choosing labels carefully decides whether the system survives.

```text
http_requests_total{service="checkout", method="POST", status="500", region="ap-southeast-2"}
  1734480000  1203342
  1734480010  1203388
```

**Ingestion API:** batched push (OTLP, Prometheus remote-write, or a StatsD/Datadog-style agent protocol), compressed, sent every 10 s. Or pull: Prometheus-style servers scrape `/metrics` endpoints.

**Query API:** PromQL-style, for example `sum by (service) (rate(http_requests_total{status=~"5.."}[5m]))`, over a time range with a step.

**Storage layout**

| Component | Contents |
| --- | --- |
| Series index (inverted index) | Label pair → list of series IDs, so `{service="checkout"}` finds matching series fast |
| Head block (memory) | Last \~2 hours of samples per series, appended and compressed in place, with a write-ahead log |
| Persisted blocks | Immutable 2-hour blocks flushed to disk / S3, later compacted into larger blocks |
| Downsampled data | 1-minute and 1-hour rollups (min, max, sum, count) for long-range queries |

**Compression (Gorilla, from Facebook):** timestamps stored as delta-of-delta (regular 10 s intervals compress to almost nothing), values as XOR of the previous value (slowly changing values compress very well).

## High-level architecture

Agents batch and ship metrics to a stateless ingestion tier, which writes to a durable log. Ingesters shard series across nodes, keep recent data in memory, and flush compressed blocks to object storage. Queries fan out to ingesters (recent data) and the store (older data). Alerting runs as a separate, highly available evaluator.

```mermaid
flowchart LR
    A[Agents / SDKs / scrapers] --> D[Distributors\nvalidate, rate-limit, hash series]
    D --> K[(Kafka\nbuffer + replay)]
    K --> I[Ingesters\nin-memory head blocks + WAL\nsharded by series hash, RF=3]
    I -->|flush 2h blocks| S3[(Object storage\ncompressed blocks)]
    CP[Compactor + downsampler] --> S3
    Q[Query frontend\nsplit, cache, fan out] --> I
    Q --> SG[Store gateways] --> S3
    G[Dashboards] --> Q
    AL[Alert evaluator\nrules every 30 s] --> Q
    AL --> NM[Notifier\ndedup, route, PagerDuty]
```

This is roughly how horizontally scalable Prometheus-compatible systems (Cortex, Grafana Mimir, Thanos, VictoriaMetrics) are built.

**Write path:** distributor hashes each series (metric + labels) to pick its ingesters, replicated three times. Ingesters append to the in-memory head and a write-ahead log, and acknowledge.

**Read path:** the query frontend splits long ranges into daily chunks, checks a results cache, queries ingesters for the last few hours and store gateways for older blocks, then merges and deduplicates replicas.

## Deep dives

**1. Cardinality, the number-one killer.** Each unique label combination is a separate series, held in memory while active. One developer adding `user_id` as a label can turn 1,000 series into 10 million and take down ingestion. Defences: per-tenant series limits enforced at the distributor, rejecting or dropping offending labels, cardinality dashboards, and guidance to put high-cardinality data in logs or traces instead.

**2. Push vs pull**

|  | Pull (Prometheus scrape) | Push (agents, OTLP) |
| --- | --- | --- |
| Discovery | Server must discover targets | Targets just send |
| Health signal | Failed scrape = target down | Silence is ambiguous |
| Short-lived jobs, serverless | Awkward | Natural |
| Firewalls / NAT | Server must reach targets | Outbound only |

Large systems often combine them: local agents scrape nearby targets and push to the central system.

**3. Downsampling and retention.** Keep raw 10 s data for \~15 days, 1-minute rollups for \~90 days, 1-hour rollups for years. Rollups store min, max, sum and count so averages and extremes stay correct. Percentiles can’t be rolled up from percentiles; keep histograms (or sketches such as DDSketch or t-digest) to compute them later.

**4. Alerting reliability.** Alert evaluators should be independent of the dashboards path, run in HA pairs, and deduplicate notifications. Monitor the monitor: a “dead man’s switch” alert that always fires and pages if it stops arriving. Ideally run a small independent monitoring stack for the monitoring system itself.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Ingestion spike (incident = more metrics) | Kafka buffer; per-tenant rate limits; shed low-priority metrics before alerting metrics |
| Ingester crash | Replication factor 3 + WAL replay; Kafka allows re-reading |
| Hot series / tenants | Shuffle sharding: each tenant spread over a subset of ingesters, isolating noisy neighbours |
| Expensive queries | Query limits (series touched, time range), result caching, query splitting, pre-computed recording rules |
| Storage cost | Compression (\~1.5 B/sample), object storage, downsampling, retention tiers |
| Late or out-of-order samples | Accept within a small window; reject very old samples |
| Monitoring outage during an incident | Independent alerting path; meta-monitoring from a separate system |

**Trade-offs to state:** availability over consistency (a missing sample is acceptable, a stalled pipeline is not); approximate percentiles (sketches) over exact ones; short raw retention plus long downsampled retention for cost.

## Interview tips and follow-ups

Show you know time-series specifics: the series = name + labels model, cardinality limits, Gorilla-style compression, in-memory head blocks flushed to object storage, and downsampling. Then make alerting independent and highly available.

**Likely follow-ups**

- [ ] A team adds `request_id` as a label. What happens, and how do you prevent it?
- [ ] How do you store 5M samples per second cheaply?
- [ ] How do you answer “p99 latency over the last 30 days” quickly?
- [ ] Push or pull? Defend your choice.
- [ ] How do you make sure alerts still fire when the metrics system is struggling?
- [ ] How do you isolate one noisy tenant?

**Common mistakes:** storing samples as rows in a relational database; ignoring cardinality; averaging percentiles; coupling alerting to the dashboard query path.

**Related docs:** Masterclass 9 (Observability), Masterclass 12 (Batch and stream processing), Interview 18 (Game leaderboard).
