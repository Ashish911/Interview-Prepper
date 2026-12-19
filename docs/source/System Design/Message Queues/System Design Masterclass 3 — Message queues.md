# System Design Masterclass 3 — Message queues

Dec 17, 2026 · @Ashish Dongol

Source Document for the Message Queues Module (System Design → Message Queues). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: How Message Queues Work, Delivery Guarantees and Ordering, and Failures, DLQs and Choosing a Queue (with technologies and the interview playbook).

## What a message queue is and why you need one

A message queue is a buffer between a producer that creates work and a consumer that does it. The producer drops a message in and moves on. The consumer picks it up when it has capacity. That one idea buys you four things.

1. **Decoupling in time.** The producer doesn’t wait. A checkout API can return in 80 ms while sending the receipt email, updating analytics and notifying the warehouse happen later.
2. **Load levelling.** A flash sale produces 20,000 orders a minute, but the fulfilment service handles 5,000. The queue absorbs the spike and the backlog drains when the spike passes, instead of the service falling over.
3. **Resilience.** If the email service is down for 10 minutes, messages wait in the queue. Nothing is lost and nothing upstream fails.
4. **Independent scaling.** Add consumers to drain faster. Producers and consumers scale on their own metrics.

**Queue vs pub/sub, the key distinction.** In a *queue* (point-to-point), each message is processed by exactly one consumer from a pool of competing workers. It distributes *work*. In *pub/sub*, every subscriber gets its own copy of each message. It broadcasts *facts*. Many systems combine them: SNS fans out to several SQS queues, and Kafka consumer groups behave like a queue inside each group and like pub/sub across groups.

**When not to use a queue.** The user needs the result in the same response (a login, a search). Strict request/response with tight latency budgets. Very simple systems where a queue only adds operational cost.

**Classic use cases:** sending email and SMS, image and video processing, PDF generation, payment webhooks, order fulfilment, bulk imports, and smoothing writes into a database that can’t absorb bursts.

## Core mechanics

Every queue does the same four things: accept a message, store it durably, hand it to a consumer, and delete it only after the consumer confirms. The details of that last step decide your guarantees.

**Lifecycle of a message (SQS example)**

1. Producer calls `SendMessage`. The broker writes it to several availability zones before acknowledging.
2. Consumer polls (`ReceiveMessage`, long polling up to 20 s to avoid empty responses).
3. The message becomes *invisible* to other consumers for the visibility timeout (for example 30 s).
4. Consumer processes it and calls `DeleteMessage` (the acknowledgement).
5. If the consumer crashes or the timeout expires first, the message reappears and another consumer gets it.

**Push vs pull**

| Model | How | Examples | Trade-off |
| --- | --- | --- | --- |
| Pull | Consumers ask for messages when ready | SQS, Kafka | Natural backpressure; consumers control the rate |
| Push | Broker sends messages to consumers | RabbitMQ (with prefetch limits), SNS to HTTP | Lower latency, but the broker can overwhelm slow consumers |

**Acknowledgement modes.** *Auto-ack* removes the message when it’s delivered: fast, but a crash loses it. *Manual ack* removes it only after processing: safe, and the standard choice. *Negative ack (nack)* tells the broker to redeliver now or route to a dead-letter queue.

**Message anatomy.** A body (JSON, Avro or protobuf) plus attributes or headers: a message ID, correlation ID, trace ID, content type, schema version, and timestamps. Keep bodies small. SQS caps at 256 KB, so put large payloads in S3 and send a pointer (the claim-check pattern).

**Broker queues vs logs.** A traditional broker (RabbitMQ, SQS) deletes a message once it’s acknowledged. A log (Kafka, Kinesis) keeps messages for a retention period and tracks each consumer’s *offset*. With a log, a new consumer can replay history and a buggy consumer can rewind and reprocess. With a broker, you get per-message acks, routing and priorities more easily.

## Delivery guarantees

In practice you get at-least-once delivery and make consumers idempotent. That combination behaves like exactly-once for your business logic, and it’s the answer interviewers want to hear.

| Guarantee | Meaning | How it happens | Risk |
| --- | --- | --- | --- |
| At-most-once | Delivered 0 or 1 times | Ack before processing | Lost messages on a crash |
| At-least-once | Delivered 1 or more times | Ack after processing | Duplicates |
| Exactly-once | Effect happens once | Dedup or transactions end to end | Costly and limited in scope |

**Why exactly-once delivery is so hard.** A consumer processes a message, then crashes before acknowledging. The broker can’t know whether the work happened, so it must redeliver or risk losing it. Network retries from producers create the same ambiguity on the sending side.

**What “exactly-once” really means in products**

- **Kafka:** idempotent producers plus transactions give exactly-once *within Kafka* (read from a topic, process, write to a topic, commit offsets atomically). Side effects outside Kafka, such as a database write or an email, are not covered.
- **SQS FIFO:** deduplicates messages with the same deduplication ID inside a 5-minute window. Duplicates outside that window, or from consumer retries, still need handling.

**Making consumers idempotent**

- **Dedup table:** store each processed message ID with a unique constraint, in the same transaction as the business change. A duplicate hits the constraint and is skipped.
- **Natural idempotency:** design the operation so repeating it is harmless. `SET status = 'SHIPPED'` is safe to repeat; `balance = balance - 10` is not.
- **Conditional writes:** `UPDATE ... WHERE version = 7`, or DynamoDB condition expressions.
- **Idempotency keys** passed through to downstream APIs, such as a Stripe charge.

```java
@Transactional
public void onOrderPaid(OrderPaid evt) {
    if (!processedRepo.insertIfAbsent(evt.messageId())) return; // duplicate
    shipmentService.create(evt.orderId());
}
```

**The producer side.** Publishing after a database commit can lose events if the app crashes in between. Use the transactional outbox (detailed in the database masterclass).

## Ordering and scaling consumers

Global ordering and horizontal scale fight each other. The standard answer is ordering *per key*: all messages for one order, account or user stay in sequence, while different keys are processed in parallel.

**How per-key ordering works**

- **Kafka:** a topic is split into partitions. The producer hashes a key (such as `orderId`) to pick the partition. Each partition is consumed by exactly one consumer in a group, in order. Parallelism is capped by the partition count.
- **SQS FIFO:** the `MessageGroupId` plays the same role. Messages in one group are delivered in order, one at a time. Different groups are processed in parallel.
- **Standard SQS:** best-effort ordering only. Design consumers not to care, or include a sequence number and discard stale updates.

**Scaling consumers**

- **Competing consumers:** add workers to the same queue. Simple and effective for independent jobs.
- **Kafka consumer groups:** consumers ≤ partitions. Extra consumers sit idle. Choose the partition count up front with headroom, since adding partitions later changes the key-to-partition mapping.
- **Autoscale on lag, not CPU.** Scale on queue depth or `ApproximateAgeOfOldestMessage` (SQS) or consumer lag (Kafka). KEDA does this on Kubernetes. Lambda with an SQS trigger scales automatically.
- **Batching:** receive and delete up to 10 messages per SQS call, or tune `max.poll.records` in Kafka, to cut per-message overhead.

**Throughput sizing, the interview way.** If a consumer needs 50 ms per message, one consumer handles 20 messages per second. To drain 2,000 per second you need about 100 concurrent consumers (threads or instances), plus headroom for spikes and retries.

**Head-of-line blocking.** In an ordered stream, one slow or failing message blocks every message behind it with the same key. Set a retry limit and move the poison message aside (next section) so the stream keeps moving.

**Priorities.** RabbitMQ supports priority queues. With SQS or Kafka, use separate queues or topics per priority and give the high-priority one more consumers.

## Failure handling: retries, dead-letter queues and backpressure

A message that always fails will be redelivered forever and block or waste consumers unless you cap its retries. Every production queue needs a retry limit, a dead-letter queue and an alarm.

**Classify the failure first**

| Kind | Example | Action |
| --- | --- | --- |
| Transient | Downstream timeout, throttling, DB failover | Retry with exponential backoff and jitter |
| Permanent (poison message) | Malformed JSON, unknown schema, validation failure | Don’t retry; send to the DLQ straight away |
| Business rejection | Order already cancelled | Ack and record the outcome; not an error |

**Dead-letter queue (DLQ).** After N failed attempts (SQS `maxReceiveCount`, for example 5), the broker moves the message to a separate queue. This unblocks the main queue and preserves the message for investigation. Alarm on DLQ depth > 0. Build a redrive tool so you can replay messages after fixing the bug (SQS has DLQ redrive built in).

*Diagram: A failing message retries, then parks in the DLQ instead of blocking (message failure flow · retry loop, then dead-letter queue)*

A failed message goes back on the queue after its visibility timeout; once it has failed the maximum number of times, the broker moves it to the DLQ so the rest of the queue keeps flowing.

**Retry with delay.** Immediate redelivery hammers a struggling dependency. Options: increase the visibility timeout on each attempt (SQS `ChangeMessageVisibility`), use delay queues, or use tiered retry topics in Kafka (`orders.retry.1m`, `orders.retry.10m`, then `orders.dlq`). Spring Kafka’s `@RetryableTopic` builds those tiers for you.

**Visibility timeout sizing.** Set it longer than your worst-case processing time, about 6 times the function timeout for Lambda. Too short and a slow message is processed twice in parallel. For long jobs, extend the timeout while working (a heartbeat).

**Backpressure.** When consumers can’t keep up, something must give. Options, roughly in order:

1. Let the queue absorb it and autoscale consumers on lag.
2. Limit how much each consumer takes at once (RabbitMQ `prefetch`, Kafka `max.poll.records`).
3. Protect downstream systems with a rate limit or concurrency cap in the consumer, so draining the backlog doesn’t overload the database.
4. Shed or reject at the producer (return 429 or 503) when the backlog passes a threshold.
5. Set a message TTL for work that is worthless once stale, such as a “typing” notification.

**Monitor these metrics:** queue depth, age of the oldest message, consumer lag, processing time (p50, p99), error rate, redelivery count and DLQ depth. Age of the oldest message is the best single signal of user impact.

## Technologies compared

On AWS, start with SQS for job queues. Reach for Kafka (or MSK or Kinesis) when you need replay, very high throughput or many independent consumers of the same stream. Pick RabbitMQ when you need rich routing on your own infrastructure.

|  | Amazon SQS | RabbitMQ | Apache Kafka | Redis Streams |
| --- | --- | --- | --- | --- |
| Model | Managed queue | Broker with exchanges and queues | Distributed, partitioned log | In-memory log |
| Ordering | FIFO queues per group; standard is best-effort | Per queue | Per partition | Per stream |
| Retention | Up to 14 days; deleted on ack | Until acked | Configurable (days, forever, compacted) | Memory-bound, trimmed |
| Replay | No | No | Yes, by offset | Yes |
| Throughput | Very high (standard), lower for FIFO | Tens of thousands per second per node | Millions per second per cluster | Very high, memory-limited |
| Routing | Basic (add SNS for fan-out) | Rich: direct, topic, fanout, headers | By topic and key | Basic |
| Ops burden | None | Moderate | High (MSK and Confluent Cloud reduce it) | Low if you already run Redis |
| Sweet spot | Background jobs, decoupling on AWS | Complex routing, RPC-style work queues | Event streaming, CDC, analytics pipelines | Lightweight streams, already on Redis |

**Other names you may hear:** Amazon MQ (managed RabbitMQ or ActiveMQ), Google Pub/Sub, Azure Service Bus, NATS (very lightweight), Apache Pulsar (log plus queue semantics), and BullMQ (Redis-backed job queue popular in Node).

**Node and Java quick references**

- Spring Boot: `@SqsListener` (Spring Cloud AWS), `@RabbitListener`, `@KafkaListener`.
- Node/TypeScript: AWS SDK v3 `SQSClient`, `amqplib`, `kafkajs`, BullMQ for Redis-backed jobs with retries and delays.

## Interview playbook and cheat sheet

When you add a queue to a design, cover four points without being asked: what goes in the message, the delivery guarantee and how consumers stay idempotent, how ordering is handled, and what happens to failures.

**Questions to practise**

- [ ] Design a notification service that sends 10M push notifications for a sports match.
- [ ] Your consumer lag grows every evening at 6 pm. Diagnose and fix it.
- [ ] How do you guarantee a payment-captured event isn’t lost if the service crashes right after committing?
- [ ] Messages for the same order are processed out of order. Why, and how do you fix it?
- [ ] SQS vs Kafka for an order pipeline: which, and why?
- [ ] A bad deploy sent 50,000 messages to the DLQ. How do you recover?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Offload slow work from an API | Queue + workers, return 202 Accepted |
| Absorb traffic spikes | Queue as a buffer, autoscale on lag |
| No duplicates in effect | At-least-once + idempotent consumer |
| Ordered per entity | Partition key (Kafka) or MessageGroupId (SQS FIFO) |
| Poison messages | Retry cap + DLQ + alarm + redrive |
| Don’t lose events on commit | Transactional outbox |
| Replay history | Kafka or Kinesis, not SQS |
| Large payloads | Store in S3, send a pointer |
| One event, many consumers | Pub/sub fan-out (SNS to SQS, Kafka consumer groups) |

**One-line summary to say aloud:** “I’d put an SQS queue here so the API returns fast and the spike is absorbed; delivery is at-least-once, so the consumer dedups on message ID; failures retry with backoff five times, then land in a DLQ with an alarm.”
