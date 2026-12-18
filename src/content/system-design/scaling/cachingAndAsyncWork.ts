import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Scaling/Scaling masterclass.md, sections
 * "Caching" and "Asynchronous work" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it. The Caching Module covers caching in depth.
 */

const queue = (holds?: string): FlowNode => ({ id: 'queue', name: 'Queue', sub: 'SQS', holds, tone: 'orange' })
const worker: FlowNode = { id: 'worker', name: 'Worker', tone: 'blue' }
const db = (holds?: string): FlowNode => ({ id: 'db', name: 'Database', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  'off-the-request-path': {
    title: 'Off the request path',
    nodes: [
      { id: 'user', name: 'User', tone: 'violet' },
      { id: 'api', name: 'API', tone: 'blue' },
      queue('backlog'),
      worker,
      db(),
    ],
    arrows: [
      { from: 'user', to: 'api', label: 'generate PDF' },
      { from: 'api', to: 'queue', label: 'enqueue job' },
      { from: 'api', to: 'user', label: 'fast reply', tone: 'green' },
      { from: 'queue', to: 'worker', label: 'drain at DB’s pace', later: true },
    ],
    caption: 'The API stays fast. A spike becomes a backlog that workers drain at a safe rate.',
  },
  idempotent: {
    title: 'At-least-once delivery',
    nodes: [queue('msg 42'), worker, db('42 done')],
    arrows: [
      { from: 'queue', to: 'worker', label: 'msg 42' },
      { from: 'worker', to: 'db', label: 'process, record 42' },
      { from: 'queue', to: 'worker', label: 'msg 42 again', later: true, tone: 'rose' },
      { from: 'worker', to: 'db', label: 'seen 42: skip', tone: 'green' },
    ],
    caption: 'The same message can arrive twice. A processed-ID check makes the repeat harmless.',
  },
  outbox: {
    title: 'Outbox pattern',
    nodes: [
      { id: 'app', name: 'App', tone: 'blue' },
      db('both'),
      { id: 'relay', name: 'Relay', sub: 'or CDC', tone: 'paper' },
      { id: 'bus', name: 'Event bus', sub: 'Kafka', tone: 'orange' },
    ],
    arrows: [
      { from: 'app', to: 'db', label: 'one transaction' },
      { from: 'relay', to: 'db', label: 'read outbox', later: true },
      { from: 'relay', to: 'bus', label: 'publish event', later: true },
    ],
    caption: 'The row and its event commit together, so neither can happen without the other.',
  },
  'backpressure-dlq': {
    title: 'Backpressure + DLQ',
    nodes: [
      { id: 'queue', name: 'Queue', holds: 'backlog', tone: 'orange' },
      { id: 'workers', name: 'Workers', sub: 'capped', tone: 'blue' },
      { id: 'db', name: 'Database', holds: 'steady', tone: 'green' },
      { id: 'dlq', name: 'DLQ', holds: 'poison', tone: 'rose' },
    ],
    arrows: [
      { from: 'queue', to: 'workers', label: 'pull at a set rate' },
      { from: 'workers', to: 'db', label: 'steady writes', tone: 'green' },
      { from: 'workers', to: 'dlq', label: 'bad message', tone: 'rose' },
    ],
    caption: 'Cap concurrency so a backlog can’t flood the database; park poison messages in a DLQ and alert on it.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'cache-trade': {
    title: 'Cache strategies',
    items: [
      { id: 'aside', name: 'Cache-aside', detail: 'The app loads on a miss; default for read-heavy data', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
      { id: 'read-through', name: 'Read-through', detail: 'The cache itself loads on a miss', tone: 'blue' },
      { id: 'write-through', name: 'Write-through', detail: 'Cache and DB written together', mark: 'SLOW', tone: 'orange', markTone: 'orange' },
      { id: 'write-behind', name: 'Write-behind', detail: 'DB written later; lost if the cache dies', mark: 'RISKY', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'A 90% hit rate cuts database reads by 10x, paid for with freshness.',
  },
  'cache-failures': {
    title: 'Failure modes',
    items: [
      { id: 'stampede', name: 'Stampede', detail: 'A hot key expires; 1,000 requests hit the DB', mark: 'COALESCE', tone: 'rose', markTone: 'green' },
      { id: 'penetration', name: 'Penetration', detail: 'Keys that don’t exist always miss', mark: 'BLOOM', tone: 'rose', markTone: 'green' },
      { id: 'avalanche', name: 'Avalanche', detail: 'Many keys expire at once', mark: 'JITTER', tone: 'rose', markTone: 'green' },
      { id: 'race', name: 'Invalidation race', detail: 'A slow read puts the old value back', mark: 'SHORT TTL', tone: 'orange', markTone: 'green' },
    ],
    caption: 'Name the failure, then the fix: per-key locks, negative caching, TTL jitter, versioned keys or CDC.',
  },
  'queue-tools': {
    title: 'Queue, pub/sub or log',
    items: [
      { id: 'sqs', name: 'SQS', detail: 'Each message to one consumer; FIFO adds order', mark: 'QUEUE', tone: 'blue' },
      { id: 'sns', name: 'SNS, EventBridge', detail: 'Each message to every subscriber', mark: 'PUB/SUB', tone: 'violet' },
      { id: 'kafka', name: 'Kafka, Kinesis', detail: 'Read at your own offset; replay; order per partition', mark: 'LOG', tone: 'green' },
      { id: 'rabbit', name: 'RabbitMQ', detail: 'Complex routing, request/reply', mark: 'BROKER', tone: 'orange' },
    ],
    caption: 'Pick by delivery shape: one consumer, every subscriber, or a replayable log.',
  },
})

const stack = stackVisual({
  'cache-layers': {
    title: 'Layers of cache',
    layers: [
      { id: 'buffer', name: 'DB buffer pool', tone: 'muted' },
      { id: 'redis', name: 'Distributed', note: 'Redis', tone: 'green' },
      { id: 'local', name: 'In-process', note: 'Caffeine', tone: 'green' },
      { id: 'gateway', name: 'Gateway / proxy', tone: 'blue' },
      { id: 'cdn', name: 'CDN', tone: 'blue' },
      { id: 'browser', name: 'Browser cache', note: 'Closest to the user', tone: 'violet' },
    ],
    caption: 'Every layer can answer before the next is asked. The hard parts are invalidation and mass misses.',
  },
})

export const cachingAndAsyncWork: TechnicalTopic = {
  kind: 'technical',
  id: 'caching-and-async-work',
  title: 'Caching and Async Work',
  summary: 'Trading freshness for load, and taking work off the request path with queues.',
  steps: [
    {
      id: 'cache-trade',
      heading: 'A cache trades freshness',
      explanation:
        'A cache trades freshness for speed and load. A **90% hit rate cuts database reads by 10x**.\n\n**Cache-aside** is the default for read-heavy data. **Read-through** puts loading in the cache. **Write-through** writes to cache and DB together, which slows writes. **Write-behind** flushes to the DB later, and loses data if the cache dies before flushing.',
      callout: { kind: 'key-idea', text: 'The Caching Module walks through each strategy step by step.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cache-layers',
      heading: 'Layers of cache',
      explanation:
        'From closest to the user outward: **browser cache**, then **CDN**, then the API gateway or reverse proxy, then an **in-process cache** (Caffeine), then a **distributed cache** (Redis), then the database’s own buffer pool.\n\nThe hard parts are invalidation, and what happens when the cache misses all at once.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'cache-failures',
      heading: 'Failure modes to name',
      explanation:
        '**Stampede** (thundering herd): a hot key expires and 1,000 requests hit the database together. Coalesce requests, refresh early, or lock per key.\n\n**Penetration**: keys that don’t exist always miss. Cache the negative result briefly, or use a Bloom filter. **Avalanche**: many keys expire at once, so add jitter to TTLs. **Invalidation races**: a concurrent read puts the old value back; limit it with short TTLs, versioned keys, or CDC.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'off-the-request-path',
      heading: 'Off the request path',
      explanation:
        'Anything the user doesn’t need to wait for should leave the request path: emails and notifications, PDFs and image resizing, slow third parties, fan-out to followers, analytics events, recalculating aggregates.\n\nQueues turn a spike into a **backlog**: the API stays fast, and workers drain it at the rate the database can handle.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'queue-tools',
      heading: 'Queue, pub/sub or log',
      explanation:
        '**SQS** is a queue: each message goes to one consumer. Standard queues are at-least-once; FIFO queues add ordering. **SNS and EventBridge** are pub/sub: each message goes to many subscribers.\n\n**Kafka and Kinesis** are logs: consumers read at their own offset and can replay, with ordering per partition. **RabbitMQ** is a broker for complex routing and request/reply.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'idempotent',
      heading: 'Make consumers idempotent',
      explanation:
        'Most queues deliver **at least once**, so the same message can arrive twice. Use an idempotency key or a processed-ID table, or design operations that are safe to repeat.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'backpressure-dlq',
      heading: 'Backpressure and dead letters',
      explanation:
        '**Apply backpressure**: limit how fast workers consume (concurrency, batch size), so a backlog doesn’t overload the database. Autoscale workers on queue depth or the age of the oldest message.\n\n**Route poison messages to a dead-letter queue** (DLQ), and alert on it, so one bad message doesn’t block the rest.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'outbox',
      heading: 'The outbox pattern',
      explanation:
        'When you need to update the database **and** publish an event, write the event to an **outbox table in the same transaction**. A relay (or CDC) then publishes it.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'async-hit-rate',
      prompt: 'A cache reaches a 90% hit rate. By how much does it cut database reads?',
      options: ['10x', '90x', '2x', '9x'],
      answer: '10x',
      explanation: 'Only 1 read in 10 misses and reaches the database.',
      stepId: 'cache-trade',
    },
    {
      id: 'async-write-behind',
      prompt: 'What is the risk of write-behind caching?',
      options: [
        'Data loss if the cache dies before flushing to the database',
        'Every write is slower',
        'Rarely read data fills the cache',
        'The first read after a miss is slow',
      ],
      answer: 'Data loss if the cache dies before flushing to the database',
      explanation: 'Writes reach the database asynchronously, so unflushed writes live only in the cache.',
      stepId: 'cache-trade',
    },
    {
      id: 'async-stampede',
      prompt: 'A hot key expires and 1,000 requests hit the database at once. Which fix targets this?',
      options: [
        'Request coalescing: one loader, the rest wait',
        'A Bloom filter',
        'Longer TTLs on every key',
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
        'Cache the negative result briefly, or use a Bloom filter',
        'Add jitter to TTLs',
        'Use write-through',
        'Shard the cache',
      ],
      answer: 'Cache the negative result briefly, or use a Bloom filter',
      explanation: 'This is cache penetration. Jitter fixes an avalanche, not this.',
      stepId: 'cache-failures',
    },
    {
      id: 'async-avalanche',
      prompt: 'Many keys were loaded together and all expire at the same moment. What’s the fix?',
      options: ['Add random jitter to TTLs', 'A Bloom filter', 'Sticky sessions', 'A dead-letter queue'],
      answer: 'Add random jitter to TTLs',
      explanation: 'Spreading expiry times stops a cache avalanche.',
      stepId: 'cache-failures',
    },
    {
      id: 'async-replay',
      prompt: 'You need consumers that read at their own offset and can replay old events. Which tool fits?',
      options: ['Kafka or Kinesis', 'SQS standard queue', 'SNS', 'RabbitMQ request/reply'],
      answer: 'Kafka or Kinesis',
      explanation: 'A log keeps events, so each consumer tracks its own offset and can go back.',
      stepId: 'queue-tools',
    },
    {
      id: 'async-idempotent',
      prompt: 'Why must queue consumers be idempotent?',
      options: [
        'Most queues deliver at least once, so a message can arrive twice',
        'Queues reorder every message',
        'Idempotent code runs faster',
        'Queues drop messages under load',
      ],
      answer: 'Most queues deliver at least once, so a message can arrive twice',
      explanation: 'Use an idempotency key or a processed-ID table so a repeat does no harm.',
      stepId: 'idempotent',
    },
    {
      id: 'async-dlq',
      prompt: 'One malformed message keeps failing and blocks the rest. What should happen to it?',
      options: [
        'Route it to a dead-letter queue, and alert on the DLQ',
        'Retry it forever',
        'Delete the whole queue',
        'Scale the workers up',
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
        'Write the order, then publish in a finally block',
        'A longer visibility timeout',
      ],
      answer: 'The outbox pattern: write the event to an outbox table in the same transaction',
      explanation: 'A relay or CDC publishes from the outbox afterwards, so the event can’t be lost.',
      stepId: 'outbox',
    },
  ],
}
