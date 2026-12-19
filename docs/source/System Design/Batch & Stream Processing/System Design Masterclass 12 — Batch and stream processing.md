# System Design Masterclass 12 — Batch and stream processing

Dec 17, 2026 · @Ashish Dongol

Source Document for the Batch and Stream Processing Module (System Design → Batch and Stream Processing). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Batch Processing, Stream Processing, and Architectures, Guarantees and Tools (with the interview playbook).

## Mental model

Batch processing runs over a bounded dataset that already exists (“all of yesterday’s orders”). Stream processing runs continuously over unbounded data as it arrives (“every order, within seconds”). The choice comes down to how fresh the result must be and what that freshness costs.

|  | Batch | Stream |
| --- | --- | --- |
| Input | Bounded (files, tables, a day’s data) | Unbounded (events forever) |
| Latency | Minutes to hours | Milliseconds to seconds |
| Throughput | Very high; efficient on huge volumes | High, but per-event overhead |
| Correctness | Easy: all data is present, reruns are simple | Hard: late data, out-of-order events, state |
| Failure recovery | Rerun the job | Checkpoints, replay from offsets |
| Typical use | Reports, billing runs, ML training, backfills, ETL into a warehouse | Fraud detection, live dashboards, alerting, recommendations, CDC |

**Micro-batch** sits between them: Spark Structured Streaming processes small batches every few seconds. It’s often good enough, and simpler to run.

**A useful framing: a batch is just a bounded stream.** Modern engines (Flink, Beam, Spark) use one API for both. Many teams stream first for freshness, then run a batch over the same data to correct and reconcile.

## Batch processing

Batch jobs move computation to where the data lives and split it across many machines. Three ideas cover most of it: partition the input, process the partitions in parallel, then shuffle and combine the results.

**MapReduce, the original model**

1. **Map:** each worker reads a chunk of input and emits key–value pairs (`(word, 1)`).
2. **Shuffle:** pairs with the same key are sent to the same reducer. This network-heavy step is usually the bottleneck.
3. **Reduce:** each reducer combines the values for its keys (`(word, 4231)`).

Spark generalised this: it keeps intermediate data in memory, chains many steps into one plan, and offers SQL and DataFrame APIs. It’s typically much faster than disk-based MapReduce for multi-step jobs.

**Design principles for batch jobs**

- **Idempotent and rerunnable:** write to a new output partition (`dt=2026-12-17/`) and swap it in, rather than appending. A rerun then replaces instead of duplicating.
- **Partition by time:** process one day or hour at a time, so backfills and reruns are cheap and targeted.
- **Columnar formats:** Parquet or ORC, compressed, with partition pruning. Open table formats (Apache Iceberg, Delta Lake, Hudi) add ACID commits, schema evolution and time travel on top of S3.
- **Avoid skew:** one huge key (a celebrity user) makes one task run for hours. Salt hot keys or handle them separately.
- **Orchestrate dependencies:** Apache Airflow, AWS Step Functions, Dagster. Retries, backfills, SLAs and alerting per task.

**ETL vs ELT.** ETL transforms data before loading it into the warehouse. ELT loads raw data first (to S3, Snowflake or BigQuery) and transforms it there with SQL, often with dbt. ELT is the modern default because storage is cheap and raw data can be reprocessed.

**Spring Batch** is the Java framework for chunk-oriented jobs inside an application (read → process → write in chunks, with restartability), well suited to in-app jobs like nightly billing or file imports.

## Stream processing

Stream processing is hard because of time and state: events arrive late and out of order, and answers like “orders per minute” need memory across events. Master windows, event time, watermarks and state, and the rest follows.

**Event time vs processing time.** *Event time* is when something happened (on the phone). *Processing time* is when your system sees it. A phone offline in a tunnel may deliver events minutes late. For correct business numbers, aggregate by event time.

**Windows**

| Window | Shape | Example |
| --- | --- | --- |
| Tumbling | Fixed, non-overlapping | Orders per minute |
| Sliding / hopping | Fixed size, overlapping | 5-minute average updated every minute |
| Session | Gaps of inactivity close the window | One user’s browsing session |
| Global + trigger | Custom | Emit every 100 events |

**Watermarks.** A watermark says “I believe all events before time T have arrived”. When it passes the end of a window, the window can be finalised. Events arriving after that are *late*: drop them, send them to a side output, or allow a grace period and update the result.

**State.** Counts, joins and deduplication need state that survives crashes. Engines like Flink keep it locally (RocksDB) and checkpoint it periodically to durable storage (S3), together with the input offsets. After a crash they restore the checkpoint and replay from those offsets.

**Stream joins**

- **Stream–table:** enrich each order with customer data from a changelog-backed table (a lookup).
- **Stream–stream:** match ad clicks with impressions within a 10-minute window.

**Backpressure.** When a downstream operator is slow, the engine slows reading from the source instead of running out of memory. Kafka’s retention gives you a buffer while you catch up.

## Architectures and guarantees

The classic debate is Lambda vs Kappa architecture. Today most new systems lean towards Kappa (one streaming path, replay for reprocessing), with a lakehouse for historical analysis.

```mermaid
flowchart LR
    S[Apps, CDC, devices] --> K[(Kafka / Kinesis)]
    K --> F[Stream processor\nFlink / Kafka Streams]
    F --> RT[(Real-time store\nRedis, Druid, Pinot)]
    K --> L[(Data lake on S3\nIceberg / Parquet)]
    L --> B[Batch jobs\nSpark / dbt]
    B --> W[(Warehouse\nRedshift, Snowflake)]
    RT --> D[Live dashboards, alerts]
    W --> R[Reports, ML training]
```

**Lambda architecture.** Run a batch layer (accurate, slow) and a speed layer (fast, approximate) side by side, and merge the results when queried. It’s robust, but you write and maintain the logic twice.

**Kappa architecture.** Everything is a stream. To reprocess, replay the log from the start through a new version of the job, then switch over. One code path, but it needs long retention and a capable stream engine.

**Processing guarantees**

- **At-most-once:** may lose events. Fine only for metrics you can afford to under-count.
- **At-least-once:** may double-count after a failure. Make sinks idempotent (upserts by key).
- **Exactly-once (effectively):** Flink checkpoints combined with transactional or idempotent sinks, or Kafka Streams with `processing.guarantee=exactly_once_v2`. It covers state and output inside the system; external side effects still need idempotency.

**Reconciliation.** Even with good guarantees, for money-related data run a daily batch that recomputes totals from source and compares them with the streaming results. Alert on any difference.

## Tools

Pick the simplest tool that meets the freshness requirement. A scheduled SQL query in the warehouse beats a Flink cluster if hourly data is fine.

| Tool | Type | Use it for |
| --- | --- | --- |
| Apache Spark (EMR, Glue, Databricks) | Batch + micro-batch | Large ETL, ML feature pipelines |
| dbt | SQL transformations in the warehouse | ELT modelling, tested and versioned SQL |
| Apache Airflow (MWAA), Dagster, Step Functions | Orchestration | Scheduling, dependencies, backfills |
| Apache Flink (Amazon Managed Service for Apache Flink) | True streaming, stateful | Low-latency aggregates, CEP, fraud rules |
| Kafka Streams / ksqlDB | Streaming library inside your Java app | Microservice-level stream processing, no separate cluster |
| Kinesis Data Streams + Lambda | Managed stream + functions | Simple per-event processing on AWS |
| Amazon Data Firehose | Managed delivery | Stream to S3, Redshift or OpenSearch with buffering |
| Apache Beam (Google Dataflow) | Unified batch/stream API | One pipeline definition for both |
| Redshift, Snowflake, BigQuery, ClickHouse | Analytical stores | Querying the results |
| Apache Druid, Pinot | Real-time OLAP | Sub-second dashboards over fresh events |

## Interview playbook and cheat sheet

State the freshness requirement first (“dashboards can lag 5 minutes, fraud must decide in 200 ms”), then pick batch, micro-batch or streaming for each output. Mention late data, idempotent sinks and reconciliation, and you’ll cover what most candidates miss.

**Questions to practise**

- [ ] Design a pipeline for real-time “top 10 products in the last hour”.
- [ ] Event time vs processing time: why does it matter for billing?
- [ ] How do you handle events that arrive 2 hours late?
- [ ] Lambda vs Kappa architecture?
- [ ] Your nightly job double-counted revenue after a rerun. How do you make it safe?
- [ ] One key holds 30% of the data and the job takes 6 hours. What now?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Daily reports, billing, ML training | Batch: Spark / dbt, orchestrated by Airflow |
| Seconds-fresh aggregates | Flink or Kafka Streams with event-time windows |
| Late events | Watermarks + allowed lateness + side output |
| Crash recovery | Checkpoints + replayable source (Kafka offsets) |
| No double counting | Idempotent / transactional sinks, overwrite partitions |
| Reprocess history | Replay the log (Kappa) or re-run the batch for those partitions |
| Hot keys | Salting, two-stage aggregation |
| Trust in numbers | Daily batch reconciliation against source |
