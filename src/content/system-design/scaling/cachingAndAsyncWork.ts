import type { TechnicalTopic } from '../../../catalogue/types'
import { scalingArt } from '../../../visuals/scene/scalingMap'
import { cachingScene } from '../../../visuals/scene/scalingScenes'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Caching" and "Asynchronous work" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it. The Caching Module covers caching in depth.
 *
 * Its Steps, interactive scene, tile glyphs and Questions follow docs/Design
 * ("Interview-Prepper Scaling").
 */

const scene = { kind: 'visual', visual: cachingScene } as const

export const cachingAndAsyncWork: TechnicalTopic = {
  kind: 'technical',
  id: 'caching-and-async-work',
  title: 'Caching and Async Work',
  summary: 'Trading freshness for load, and taking work off the request path with queues.',
  art: scalingArt.caching,
  steps: [
    {
      id: 'cache-trade',
      heading: 'A cache trades freshness',
      explanation:
        'A cache trades freshness for speed and load. A **90% hit rate cuts database reads by 10x**.\n\n**Cache-aside** is the default for read-heavy data. **Read-through** puts loading in the cache. **Write-through** writes to cache and DB together, which slows writes. **Write-behind** flushes to the DB later, and loses data if the cache dies before flushing.',
      callout: { kind: 'key-idea', text: 'The Caching Module walks through each strategy step by step.' },
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M11 24v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top-lit', d: 'M24 16.5l13 7.5l-13 7.5l-13 -7.5Z' },
        { tone: 'line', d: 'M41 27h8' },
        { tone: 'side', d: 'M53 16v16a13 5.98 0 0 0 26 0v-16a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M53 15a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
      ],
    },
    {
      id: 'cache-layers',
      heading: 'Layers of cache',
      explanation:
        'From closest to the user outward: **browser cache**, then **CDN**, then the API gateway or reverse proxy, then an **in-process cache** (Caffeine), then a **distributed cache** (Redis), then the database’s own buffer pool.\n\nThe hard parts are invalidation, and what happens when the cache misses all at once.',
      illustration: scene,
      glyph: [
        { tone: 'line-lit', d: 'M20 14l22 -9l22 9l-22 9Z' },
        { tone: 'line', d: 'M20 22l22 9l22 -9M20 30l22 9l22 -9' },
      ],
    },
    {
      id: 'cache-failures',
      heading: 'Failure modes to name',
      explanation:
        '**Stampede** (thundering herd): a hot key expires and 1,000 requests hit the database together. Coalesce requests, refresh early, or lock per key.\n\n**Penetration**: keys that don’t exist always miss. Cache the negative result briefly, or use a Bloom filter. **Avalanche**: many keys expire at once, so add jitter to TTLs. **Invalidation races**: a concurrent read puts the old value back; limit it with short TTLs, versioned keys, or CDC.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M5 14l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M5 26l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M17 10l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M17 21l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M17 32l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M29 14l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M29 26l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M51 16v18a13 5.98 0 0 0 26 0v-18a13 5.98 0 0 1 -26 0Z' },
        { tone: 'top', d: 'M51 15a13 5.98 0 1 0 26 0a13 5.98 0 1 0 -26 0Z' },
      ],
    },
    {
      id: 'off-the-request-path',
      heading: 'Off the request path',
      explanation:
        'Anything the user doesn’t need to wait for should leave the request path: emails and notifications, PDFs and image resizing, slow third parties, fan-out to followers, analytics events, recalculating aggregates.\n\nQueues turn a spike into a **backlog**: the API stays fast, and workers drain it at the rate the database can handle.',
      illustration: scene,
      glyph: [
        { tone: 'top', d: 'M10 30h46v7h-46Z' },
        { tone: 'lit', d: 'M14 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M27 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M40 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'side', d: 'M57 28v6l13 7.5l13 -7.5v-6l-13 7.5Z' },
        { tone: 'top', d: 'M70 20.5l13 7.5l-13 7.5l-13 -7.5Z' },
      ],
    },
    {
      id: 'queue-tools',
      heading: 'Queue, pub/sub or log',
      explanation:
        '**SQS** is a queue: each message goes to one consumer. Standard queues are at-least-once; FIFO queues add ordering. **SNS and EventBridge** are pub/sub: each message goes to many subscribers.\n\n**Kafka and Kinesis** are logs: consumers read at their own offset and can replay, with ordering per partition. **RabbitMQ** is a broker for complex routing and request/reply.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M9 23l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'line', d: 'M28 25h14L64 11M42 25h24M42 25L64 39' },
      ],
    },
    {
      id: 'idempotent',
      heading: 'Make consumers idempotent',
      explanation:
        'Most queues deliver **at least once**, so the same message can arrive twice. Use an idempotency key or a processed-ID table, or design operations that are safe to repeat.',
      illustration: scene,
      glyph: [
        { tone: 'lit', d: 'M19 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'line', d: 'M40 25h8' },
        { tone: 'line', d: 'M58 19l6 -3.500l6 3.500v7l-6 3.500l-6 -3.500Z' },
      ],
    },
    {
      id: 'backpressure-dlq',
      heading: 'Backpressure and dead letters',
      explanation:
        '**Apply backpressure**: limit how fast workers consume (concurrency, batch size), so a backlog doesn’t overload the database. Autoscale workers on queue depth or the age of the oldest message.\n\n**Route poison messages to a dead-letter queue** (DLQ), and alert on it, so one bad message doesn’t block the rest.',
      illustration: scene,
      glyph: [
        { tone: 'top', d: 'M10 30h46v7h-46Z' },
        { tone: 'lit', d: 'M14 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M27 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'side', d: 'M40 22l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'line', d: 'M64 25h12M71 20l5.500 5l-5.500 5' },
      ],
    },
    {
      id: 'outbox',
      heading: 'The outbox pattern',
      explanation:
        'When you need to update the database **and** publish an event, write the event to an **outbox table in the same transaction**. A relay (or CDC) then publishes it.',
      illustration: scene,
      glyph: [
        { tone: 'side', d: 'M14 18v16a16 7.36 0 0 0 32 0v-16a16 7.36 0 0 1 -32 0Z' },
        { tone: 'top', d: 'M14 17a16 7.36 0 1 0 32 0a16 7.36 0 1 0 -32 0Z' },
        { tone: 'lit', d: 'M19 13l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'lit', d: 'M31 13l5 -3l5 3v5.500l-5 3l-5 -3Z' },
        { tone: 'line-lit', d: 'M54 26h18M67 21l5.500 5l-5.500 5' },
      ],
    },
  ],
  questions: [
    {
      id: 'async-hit-rate',
      prompt: 'A cache reaches a 90% hit rate. By how much does it cut database reads?',
      options: [
        '10x',
        '90x',
        '2x',
        '9x',
      ],
      answer: '10x',
      explanation: 'Only 1 read in 10 misses and reaches the database.',
      stepId: 'cache-trade',
    },
    {
      id: 'async-write-behind',
      prompt: 'What is the risk of write-behind caching?',
      options: [
        'The first read after a miss is slow',
        'Data loss if the cache dies before flushing to the database',
        'Every write is slower',
        'Rarely read data fills the cache',
      ],
      answer: 'Data loss if the cache dies before flushing to the database',
      explanation: 'Writes reach the database asynchronously, so unflushed writes live only in the cache.',
      stepId: 'cache-trade',
      setup: { m: 'beh' },
    },
    {
      id: 'async-stampede',
      prompt: 'A hot key expires and 1,000 requests hit the database at once. Which fix targets this?',
      options: [
        'Request coalescing: one loader, the rest wait',
        'Longer TTLs on every key',
        'A Bloom filter',
        'A read replica',
      ],
      answer: 'Request coalescing: one loader, the rest wait',
      explanation: 'This is a cache stampede. Early refresh or a lock per key also work.',
      stepId: 'cache-failures',
    },
    {
      id: 'async-penetration',
      prompt: 'Requests for IDs that don’t exist always miss the cache and hit the database. What helps?',
      options: [
        'Use write-through',
        'Shard the cache',
        'Cache the negative result briefly, or use a Bloom filter',
        'Add jitter to TTLs',
      ],
      answer: 'Cache the negative result briefly, or use a Bloom filter',
      explanation: 'This is cache penetration. Jitter fixes an avalanche, not this.',
      stepId: 'cache-failures',
      setup: { w: 'pe' },
    },
    {
      id: 'async-avalanche',
      prompt: 'Many keys were loaded together and all expire at the same moment. What’s the fix?',
      options: [
        'A dead-letter queue',
        'A Bloom filter',
        'Sticky sessions',
        'Add random jitter to TTLs',
      ],
      answer: 'Add random jitter to TTLs',
      explanation: 'Spreading expiry times stops a cache avalanche.',
      stepId: 'cache-failures',
      setup: { w: 'av' },
    },
    {
      id: 'async-replay',
      prompt: 'You need consumers that read at their own offset and can replay old events. Which tool fits?',
      options: [
        'RabbitMQ request/reply',
        'SQS standard queue',
        'Kafka or Kinesis',
        'SNS',
      ],
      answer: 'Kafka or Kinesis',
      explanation: 'A log keeps events, so each consumer tracks its own offset and can go back.',
      stepId: 'queue-tools',
      setup: { m: 'log', n: 6 },
    },
    {
      id: 'async-idempotent',
      prompt: 'Why must queue consumers be idempotent?',
      options: [
        'Idempotent code runs faster',
        'Queues drop messages under load',
        'Most queues deliver at least once, so a message can arrive twice',
        'Queues reorder every message',
      ],
      answer: 'Most queues deliver at least once, so a message can arrive twice',
      explanation: 'Use an idempotency key or a processed-ID table so a repeat does no harm.',
      stepId: 'idempotent',
    },
    {
      id: 'async-dlq',
      prompt: 'One malformed message keeps failing and blocks the rest. What should happen to it?',
      options: [
        'Scale the workers up',
        'Route it to a dead-letter queue, and alert on the DLQ',
        'Delete the whole queue',
        'Retry it forever',
      ],
      answer: 'Route it to a dead-letter queue, and alert on the DLQ',
      explanation: 'The DLQ takes the poison message out of the way, and the alert gets a human to look.',
      stepId: 'backpressure-dlq',
    },
    {
      id: 'async-outbox',
      prompt: 'You must save an order and publish OrderPlaced, never one without the other. What do you use?',
      options: [
        'The outbox pattern: write the event to an outbox table in the same transaction',
        'Publish first, then write the order',
        'A longer visibility timeout',
        'Write the order, then publish in a finally block',
      ],
      answer: 'The outbox pattern: write the event to an outbox table in the same transaction',
      explanation: 'A relay or CDC publishes from the outbox afterwards, so the event can’t be lost.',
      stepId: 'outbox',
      setup: { crash: true },
    },
  ],
}
