# System Design Masterclass 4 — Events and pub/sub

Dec 17, 2026 · @Ashish Dongol

Source Document for the Events and Pub/Sub Module (System Design → Events and Pub/Sub). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Events and Pub/Sub (model and topologies), Event-Driven Patterns, and Event Design and Hard Problems (with technologies and the interview playbook).

## Events, commands and the pub/sub model

An event is a statement of fact about something that already happened: `OrderPlaced`. The publisher doesn’t know or care who listens. That inversion is what lets you add new behaviour without touching the service that owns the data.

**Three kinds of message, often confused**

| Kind | Tense | Intent | Receivers | Example |
| --- | --- | --- | --- | --- |
| Command | Imperative | “Do this” | Exactly one handler, which may refuse | `ChargeCard` |
| Event | Past | “This happened” | Zero to many subscribers; can’t be refused | `PaymentCaptured` |
| Query | Question | “Tell me” | One responder | `GetOrderStatus` |

**Pub/sub in one sentence.** Publishers send messages to a *topic*; every *subscription* on that topic gets its own copy, and each subscription is consumed independently.

**Why it matters at scale**

- **Loose coupling.** The orders service publishes `OrderPlaced`. Email, analytics, loyalty points and fraud checks subscribe. Adding a sixth consumer needs no change to orders.
- **Availability.** Orders doesn’t fail when loyalty is down. Loyalty catches up later.
- **Team autonomy.** Each team owns its consumer and its own copy of the data it needs.

**The cost.** Flows become harder to follow, because there is no single call stack. Data across services is eventually consistent. Event contracts become public APIs that are hard to change. Good observability (correlation IDs, tracing) stops being optional.

## Pub/sub mechanics and topologies

The two production-grade patterns are fan-out to queues (SNS to SQS, or EventBridge) and a partitioned log with consumer groups (Kafka). Both give each subscriber its own durable, independently paced copy of every event.

**Fan-out to queues (SNS → SQS).** A topic pushes each event into one SQS queue per subscriber. Each queue buffers for its consumer, has its own retries and DLQ, and can filter with message attributes. If one consumer is down, its queue fills up while the others carry on.

*Diagram: One event, four independent copies: a slow consumer only delays itself (pub/sub fan-out · one topic, four subscriber queues)*

The orders service publishes once; each subscriber reads from its own queue, so adding a fifth consumer means adding a queue, not changing orders.

**Log with consumer groups (Kafka).** Events are appended to a partitioned topic and kept for a retention period. Each consumer group tracks its own offsets. Inside a group, partitions are shared out like a queue; across groups, every group sees every event. New groups can start from the beginning and replay history.

**Event bus with routing rules (EventBridge).** Producers send events to a bus. Rules match on content (`detail-type`, source, fields) and route to targets such as Lambda, SQS, Step Functions or other accounts. It includes a schema registry, archive and replay.

**Fire-and-forget pub/sub (Redis Pub/Sub, NATS core).** Very low latency, but a subscriber that’s offline misses messages entirely. Fine for ephemeral signals (cache invalidation, presence), not for business events.

**Delivery choices to state explicitly**

- **Durable vs ephemeral:** does an offline subscriber get the message later?
- **Push vs pull:** does the broker call the subscriber, or does the subscriber poll?
- **Filtering:** at the broker (SNS filter policies, EventBridge rules) or in the consumer.
- **Ordering:** per key at best. SNS FIFO plus SQS FIFO, or Kafka partitions.

**Topic design.** One topic per event type or per aggregate (`orders.events` carrying `OrderPlaced`, `OrderShipped`...) is common. Per-aggregate topics keep the events of one order in order, because they share a partition key.

## Event-driven architecture patterns

Four patterns cover most event-driven designs. Know what each one buys and what it costs, and use the lightest that solves the problem.

**1. Event notification.** The event carries only an ID: `OrderPlaced {orderId: 42}`. Subscribers call back to the owner for details. Small events and always-fresh data, but subscribers depend on the owner being up, and a popular event can flood the owner with callbacks.

**2. Event-carried state transfer.** The event carries the data subscribers need: the order lines, totals and customer ID. Subscribers keep a local copy and never call back. Highly available and fast, at the cost of bigger events and duplicated, eventually consistent data. This is the usual choice between microservices.

**3. Event sourcing.** The events *are* the source of truth. Instead of storing an account balance, store `Deposited`, `Withdrawn`... and rebuild state by replaying them, with periodic snapshots for speed. You get a perfect audit trail, time travel and the ability to build new views from history. You also get harder schema evolution, harder queries and a steep learning curve. It suits ledgers, banking, inventory and compliance-heavy domains, not every service.

**4. CQRS (Command Query Responsibility Segregation).** Separate the write model from the read models. Commands update a normalised store such as Postgres. Events then update read-optimised projections: Elasticsearch for search, Redis for dashboards, a denormalised table for a screen. Reads scale independently and each is shaped for its query. The read side lags slightly behind, so the UI must tolerate that, for example by showing “processing” or applying the change optimistically.

**Sagas with events (choreography).** Each service reacts to the previous step’s event and emits its own: `OrderPlaced` → inventory reserves → `StockReserved` → payment charges → `PaymentCaptured` → shipping. On failure, compensating events undo earlier steps. Past four or five steps, switch to an orchestrator (Step Functions, Temporal) so the flow is visible in one place.

**Change data capture (CDC).** Turn database changes into events without changing application code. Debezium reads the Postgres WAL or MySQL binlog; DynamoDB Streams does the same for DynamoDB. It’s the most reliable way to publish events that exactly match committed data, and the engine behind the outbox pattern.

## Event design and schema evolution

An event schema is a public contract with consumers you may not know about. Design it as carefully as a REST API, and change it only in backward-compatible ways.

**A well-formed event (CloudEvents-style envelope)**

```json
{
  "id": "01JF8Z3K9Q7X2M4N6P8R0T2V4W",
  "type": "com.acme.orders.OrderPlaced",
  "specversion": "1.0",
  "source": "/orders-service",
  "time": "2026-12-17T08:30:00Z",
  "subject": "order/42",
  "dataschema": "orders/OrderPlaced/v2",
  "correlationid": "c-7f3a",
  "data": { "orderId": 42, "customerId": 7, "totalCents": 9950, "currency": "AUD" }
}
```

**Naming and content rules**

- Past tense, business language: `OrderShipped`, not `OrderUpdated` or `ShipOrderCommand`.
- A unique ID (for dedup), a timestamp, the aggregate ID (for partitioning) and a correlation ID (for tracing).
- Include what consumers commonly need, but never secrets, and minimal personal data.
- Avoid generic “entity changed” events that force every consumer to diff the payload.

**Compatibility rules**

| Change | Safe? |
| --- | --- |
| Add an optional field | Yes |
| Remove a field consumers might read | No |
| Rename a field | No (add the new one, deprecate the old) |
| Change a field’s type or meaning | No (publish a new event version) |
| Add a new event type | Yes |

**Schema registry.** Store schemas centrally and check compatibility at publish time: Confluent Schema Registry (Avro, protobuf, JSON Schema) for Kafka, the EventBridge schema registry on AWS. A breaking change fails the build instead of breaking consumers in production.

**Versioning strategies.** Put the version in the type or schema (`OrderPlaced.v2`), publish v1 and v2 side by side during migration, and remove v1 when its consumers are gone. With event sourcing, use *upcasters* that convert old stored events to the current shape when read.

**Document your events.** AsyncAPI is to events what OpenAPI is to REST. An event catalogue (EventCatalog, Backstage) lists who publishes and who consumes each event.

## The hard problems

Event-driven systems fail in predictable ways. Naming these problems and their fixes before the interviewer raises them is what separates a senior answer from a junior one.

| Problem | What goes wrong | Fix |
| --- | --- | --- |
| Dual write | DB commit succeeds, publish fails (or the reverse) | Transactional outbox or CDC |
| Duplicates | At-least-once delivery redelivers events | Idempotent consumers, dedup on event ID |
| Out-of-order events | `OrderShipped` arrives before `OrderPaid` | Partition by aggregate ID; version numbers; ignore stale versions |
| Lost events | Ephemeral pub/sub, or an offline subscriber | Durable subscriptions (SQS per subscriber, Kafka retention) |
| Eventual consistency in the UI | User sees stale data right after acting | Read-your-writes from the write model, optimistic UI, “pending” states |
| Event storms and loops | A consumer’s event triggers the original producer again | Don’t react to your own events; carry a causation ID |
| Slow or dead consumer | Backlog grows silently | Alarm on lag and oldest-message age; scale on lag |
| Untraceable flows | Nobody can say what happened to order 42 | Correlation IDs, distributed tracing across async hops, an event log |
| Reprocessing / backfill | A bug corrupted a projection | Replay from the log (Kafka retention, EventBridge archive) into a rebuilt projection |
| GDPR deletion | Personal data lives in an immutable log | Keep PII out of events, or crypto-shredding (encrypt per user, delete the key) |

**Handling out-of-order updates in practice.** Give each aggregate a monotonically increasing version. Consumers store the last version applied and ignore anything older:

```sql
UPDATE customer_view
SET email = :email, version = :version
WHERE customer_id = :id AND version < :version;
```

**Choreography sprawl.** When no one can draw the event flow from memory, document it (an event catalogue) or move the multi-step business process to an orchestrator.

## Technologies

On AWS, use EventBridge for business events between services with content-based routing. Use SNS to SQS for simple, high-volume fan-out. Use Kafka (MSK or Confluent) or Kinesis when you need retention, replay, stream processing or very high throughput.

|  | Amazon SNS (+ SQS) | Amazon EventBridge | Apache Kafka / MSK | Google Pub/Sub | Redis Pub/Sub |
| --- | --- | --- | --- | --- | --- |
| Model | Topic push fan-out | Event bus with rules | Partitioned log | Managed topic + subscriptions | In-memory broadcast |
| Durability | Via SQS subscriptions | Retries, DLQ, archive | Replicated, retained | Retained up to 7+ days | None |
| Replay | No (yes with FIFO + archive) | Archive and replay | Yes, by offset | Seek to time | No |
| Filtering | Attribute and payload filter policies | Rich content rules | Consumer-side or Kafka Streams | Subscription filters | Channel patterns |
| Ordering | FIFO topics | Not guaranteed | Per partition | Ordering keys | Per connection |
| Best for | Simple fan-out, mobile push | SaaS and cross-account integration | Event streaming, CDC, analytics | GCP equivalent of SNS/SQS | Ephemeral signals |

**Stream processing on top of events:** Kafka Streams and ksqlDB, Apache Flink (Amazon Managed Service for Apache Flink), Spark Structured Streaming. Use them for windowed aggregates, joins between streams and real-time fraud rules.

**Java and Node**

- Spring: Spring Cloud Stream (binder for Kafka, Rabbit or SNS/SQS), Spring Modulith for in-process events with an outbox, `@KafkaListener`.
- Node/TypeScript: `kafkajs`, AWS SDK v3 `EventBridgeClient` and `SNSClient`, `@nestjs/microservices`.

## Interview playbook and cheat sheet

Introduce events when one action should trigger several independent reactions, or when a service needs another’s data without calling it synchronously. Then show you know the costs.

**Talking points in order**

1. Name the event in the past tense and list its subscribers.
2. Say what the event carries (notification only, or the state subscribers need).
3. Say how it’s published reliably (outbox or CDC).
4. Say how consumers handle duplicates and ordering (idempotency, partition by aggregate ID, version checks).
5. Say how you’d trace a single business flow end to end.

**Questions to practise**

- [ ] Design the order pipeline for an e-commerce site using events. Where would you use a saga?
- [ ] Event notification vs event-carried state transfer: when would you pick each?
- [ ] When is event sourcing worth its complexity? When is it overkill?
- [ ] A new analytics team needs two years of order history as events. How?
- [ ] How would you change the schema of an event used by 12 consumer teams?
- [ ] A user deletes their account. How do you remove their data from an event log?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| One action, many reactions | Publish an event; subscribers via SNS→SQS, EventBridge or Kafka |
| Reliable publishing | Transactional outbox or CDC |
| Avoid calling other services for data | Event-carried state transfer, local read models |
| Fast, varied reads | CQRS projections |
| Full audit and history | Event sourcing (only where the domain needs it) |
| Multi-step business process | Saga: choreography for short, orchestration for long |
| Safe schema change | Additive only, schema registry, versioned types |
| Fix a broken projection | Replay from retained events |
