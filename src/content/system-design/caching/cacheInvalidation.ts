import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 4 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App' }
const cache = (holds: string): FlowNode => ({ id: 'cache', name: 'Cache', sub: 'Redis', holds, tone: 'blue' })
const db = (holds: string): FlowNode => ({ id: 'db', name: 'Database', sub: 'PostgreSQL', holds, tone: 'green' })
const reader: FlowNode = { id: 'reader', name: 'Reader', sub: 'slow request', tone: 'violet' }
const writer: FlowNode = { id: 'writer', name: 'Writer', sub: 'update', tone: 'orange' }

const RACE_START = [
  { from: 'reader', to: 'db', label: 'miss → read v1' },
  { from: 'writer', to: 'db', label: 'update v2' },
] as const

const frames: Record<string, FlowFrame> = {
  'two-copies': {
    title: 'Stale read',
    nodes: [app, cache('CS'), db('SE')],
    arrows: [
      { from: 'app', to: 'cache', label: 'get course' },
      { from: 'cache', to: 'app', label: 'hit: CS', tone: 'rose' },
    ],
    caption: 'PostgreSQL says Software Engineering. Redis still says Computer Science.',
  },
  'delete-on-write': {
    title: 'Delete on write',
    nodes: [app, cache('empty'), db('v2')],
    arrows: [
      { from: 'app', to: 'db', label: 'save v2' },
      { from: 'app', to: 'cache', label: 'delete key', tone: 'orange' },
    ],
    caption: 'The next read misses and repopulates from the database.',
  },
  'update-on-write': {
    title: 'Update on write: a race',
    nodes: [
      { id: 'writer-a', name: 'Writer A', tone: 'orange' },
      { id: 'writer-b', name: 'Writer B', tone: 'violet' },
      cache('v2'),
      db('v3'),
    ],
    arrows: [
      { from: 'writer-a', to: 'db', label: 'save v2' },
      { from: 'writer-b', to: 'db', label: 'save v3' },
      { from: 'writer-b', to: 'cache', label: 'set v3' },
      { from: 'writer-a', to: 'cache', label: 'set v2', tone: 'rose' },
    ],
    caption: 'A’s set lands last, so the cache keeps the older v2.',
  },
  coherence: {
    title: 'Cache coherence',
    nodes: [
      { id: 'i1', name: 'Instance 1', sub: 'Caffeine', holds: 'v2', tone: 'blue' },
      { id: 'bus', name: 'Pub/Sub', sub: 'Redis', tone: 'violet' },
      { id: 'i2', name: 'Instance 2', sub: 'Caffeine', holds: 'empty', tone: 'blue' },
      { id: 'i3', name: 'Instance 3', sub: 'disconnected', holds: 'v1', tone: 'rose' },
    ],
    arrows: [
      { from: 'i1', to: 'bus', label: 'publish: id 7' },
      { from: 'bus', to: 'i2', label: 'evict id 7' },
      { from: 'bus', to: 'i3', label: 'missed', later: true, tone: 'rose' },
    ],
    caption: 'Pub/Sub is fire-and-forget. Instance 3 was offline and keeps v1.',
  },
  'race-start': {
    title: 'Stale repopulation race',
    nodes: [reader, cache('empty'), db('v2'), writer],
    arrows: [...RACE_START],
    caption: 'The reader got v1 just before the writer changed the row to v2.',
  },
  'race-end': {
    title: 'Stale repopulation race',
    nodes: [reader, cache('v1'), db('v2'), writer],
    arrows: [
      ...RACE_START,
      { from: 'writer', to: 'cache', label: 'delete key', tone: 'orange' },
      { from: 'reader', to: 'cache', label: 'set v1', tone: 'rose' },
    ],
    caption: 'The slow reader writes v1 back after the delete. The cache is stale again.',
  },
  outbox: {
    title: 'Transactional outbox',
    nodes: [
      { id: 'app', name: 'App', tone: 'blue' },
      { id: 'db', name: 'Database', holds: 'row+evt', tone: 'green' },
      { id: 'relay', name: 'Relay', tone: 'violet' },
      { id: 'cache', name: 'Redis', holds: 'evicted', tone: 'orange' },
    ],
    arrows: [
      { from: 'app', to: 'db', label: 'one transaction' },
      { from: 'relay', to: 'db', label: 'read outbox', later: true },
      { from: 'relay', to: 'cache', label: 'evict', later: true, tone: 'orange' },
    ],
    caption: 'The event commits with the change, so a crash after commit can’t lose the eviction.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  'ttl-safety-net': {
    title: 'TTL only',
    ends: ['cached', 'expired'],
    events: [
      { id: 'cached', at: 0.04, label: 'cache v1', tone: 'blue' },
      { id: 'update', at: 0.3, label: 'DB → v2', detail: 'nobody tells the cache', tone: 'orange' },
      { id: 'expire', at: 0.85, label: 'TTL expires', detail: 'next read loads v2', tone: 'green' },
    ],
    ranges: [{ id: 'stale', from: 0.3, to: 0.85, label: 'stale reads', tone: 'rose' }],
    caption: 'Stale for up to the full TTL. Always set a TTL as a safety net; add invalidation where freshness matters.',
  },
})

const compare = compareVisual({
  'consistency-models': {
    title: 'Strong or eventual',
    sides: [{ name: 'Strong', holds: 'now', tone: 'blue' }, { name: 'Eventual', holds: 'soon', tone: 'green' }],
    rows: [
      { id: 'read', label: 'Every read', values: ['Sees the latest commit', 'May lag, then converges'] },
      { id: 'cache', label: 'DB + separate cache', values: ['Hard to guarantee', 'Where most systems live'], win: 1 },
      { id: 'delete', label: 'Delete after write gives', values: ['Not this', 'This'] },
    ],
    caption: 'Decide how much staleness each kind of data can tolerate.',
  },
})

const board = boardVisual({
  'race-mitigations': {
    title: 'Narrowing the race',
    items: [
      { id: 'ttl', name: 'Short TTLs', detail: 'Bound how long a stale value lasts', tone: 'blue' },
      { id: 'version', name: 'Versioned entries', detail: 'Reject a cache write with an older version', tone: 'green' },
      { id: 'double', name: 'Delayed double delete', detail: 'Delete, then again a few hundred ms later', tone: 'orange' },
      { id: 'lock', name: 'Per-key locks', detail: 'Serialise the reader and the writer', tone: 'violet' },
      { id: 'cdc', name: 'Change data capture', detail: 'Debezium invalidates from the DB log', tone: 'green' },
    ],
    caption: 'None removes the race for free. Name two, and what each costs.',
  },
})

export const cacheInvalidation: TechnicalTopic = {
  kind: 'technical',
  id: 'cache-invalidation',
  title: 'Invalidation and Consistency',
  summary: 'Keeping two copies of the truth in step, and the race that breaks it.',
  steps: [
    {
      id: 'two-copies',
      heading: 'Two copies drift apart',
      explanation:
        '“There are only two hard things in computer science: cache invalidation and naming things.” It’s hard because you now have two copies of the truth.\n\n**Stale data** is a cached value that is older than the database. A counsellor changes a student’s course to Software Engineering in PostgreSQL, but Redis still says Computer Science, so the app shows the wrong course.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'delete-on-write',
      heading: 'Delete on write',
      explanation:
        'The most common approach: save to the database, then `redis.delete(key)`. The next read repopulates the cache.\n\nIt’s simple and safe.',
      callout: {
        kind: 'watch-out',
        text: 'You must know every key the change affects: the profile, the dashboard, the search results…',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'update-on-write',
      heading: 'Update on write',
      explanation:
        'Save to the database, then `set(key, newValue)`. This keeps the cache warm.\n\nBut concurrent writers can race. If the writer that saved first sets the cache last, an older value is left behind.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ttl-safety-net',
      heading: 'TTL as a safety net',
      explanation:
        '**TTL only** is the easiest approach: let the entry expire. But data can be stale for up to the full TTL.\n\n**Expiration** is time-based and automatic (“after 10 minutes”). **Invalidation** is event-based and deliberate (“the course was updated, so delete it now”).',
      callout: {
        kind: 'key-idea',
        text: 'Best practice: always set a TTL as a safety net, and add explicit invalidation where freshness matters.',
      },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'consistency-models',
      heading: 'Strong or eventual?',
      explanation:
        '**Strong consistency:** every read sees the latest committed write. It’s hard to guarantee across a database plus a separate cache.\n\n**Eventual consistency:** copies can disagree for a while but converge once updates stop. Most cached systems live here, so decide how much staleness each kind of data can tolerate.',
      callout: {
        kind: 'watch-out',
        text: 'Deleting a key after a write does not give you strong consistency.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'coherence',
      heading: 'Cache coherence',
      explanation:
        '**Coherence** is keeping several caches in agreement, for example three Spring Boot instances that each have a local Caffeine cache.\n\nFixes: broadcast invalidation events (Redis Pub/Sub, Kafka, RabbitMQ), short local TTLs, or versioned keys.',
      callout: {
        kind: 'watch-out',
        text: 'Redis Pub/Sub is fire-and-forget: a subscriber that is disconnected misses the message.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'race-start',
      heading: 'The stale repopulation race',
      explanation:
        'The subtle bug interviewers love. Two requests interleave:\n\n**1.** A reader misses the cache and reads the **old** row from the database. **2.** A writer updates the database.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'race-end',
      heading: 'The old value comes back',
      explanation:
        '**3.** The writer deletes the cache key. **4.** The reader, which is slow, now writes its **old** value into the cache.\n\nThe writer did everything right. The bug is that the reader read v1 before the update, but wrote it after the delete. The cache is stale again, possibly until the TTL expires.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'race-mitigations',
      heading: 'Mitigating the race',
      explanation:
        '**Short TTLs** bound how long it lasts. **Versioned entries** reject a cache write whose version is older. **Delayed double delete** deletes, then deletes again a few hundred milliseconds later. **Per-key locks** serialise the reader and writer. **Change data capture** (Debezium reading the database log) drives invalidation from the database itself.',
      callout: {
        kind: 'key-idea',
        text: 'No option removes the race for free. Name two and their cost.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'after-commit',
      heading: 'Evict after the commit',
      explanation:
        'If you evict inside a transaction that later rolls back, or before it commits, another request can re-cache the old value.\n\nEvict **after commit** instead, with a `@TransactionalEventListener`.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Transactional
public Course updateCourse(Long id, String name) {
    Course c = courseRepository.findById(id).orElseThrow();
    c.setName(name);
    publisher.publishEvent(new CourseUpdatedEvent(id));
    return c;
}

@Component
class CourseCacheListener {
    @CacheEvict(value = "courses", key = "#event.courseId")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(CourseUpdatedEvent event) { }
}`,
      },
    },
    {
      id: 'outbox',
      heading: 'Guaranteed: the outbox',
      explanation:
        'The app can still crash between the commit and the eviction.\n\nFor guaranteed delivery, use the **transactional outbox pattern**: write the event to an outbox table **in the same transaction**, and have a separate relay publish it.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'invalidation-stale',
      prompt: 'What is stale data?',
      options: [
        'A cached value that is older than the database',
        'A cache entry that has never been read',
        'A database row with no cache entry',
        'A key that has been evicted',
      ],
      answer: 'A cached value that is older than the database',
      explanation: 'Stale data is a copy that no longer matches the source of truth, like Redis still saying Computer Science after the course changed.',
      stepId: 'two-copies',
    },
    {
      id: 'invalidation-update-race',
      prompt: 'Why is update-on-write (set the new value) riskier than delete-on-write?',
      options: [
        'Concurrent writers can race and leave an older value in the cache',
        'It makes the next read slower',
        'It doesn’t keep the cache warm',
        'It needs a TTL to work at all',
      ],
      answer: 'Concurrent writers can race and leave an older value in the cache',
      explanation: 'If the writer that saved first sets the cache last, the cache keeps its older value. Deleting lets the next read load the latest row.',
      stepId: 'update-on-write',
    },
    {
      id: 'invalidation-expiration-vs-invalidation',
      prompt: 'What is the difference between expiration and invalidation?',
      options: [
        'Expiration is time-based and automatic; invalidation is event-based and deliberate',
        'Expiration happens when memory is full; invalidation when a TTL ends',
        'They are the same thing',
        'Invalidation only applies to local caches',
      ],
      answer: 'Expiration is time-based and automatic; invalidation is event-based and deliberate',
      explanation: '“After 10 minutes” is expiration. “The course was updated, so delete it now” is invalidation.',
      stepId: 'ttl-safety-net',
    },
    {
      id: 'invalidation-strong',
      prompt: 'Does deleting the cache key after every database write give you strong consistency?',
      options: [
        'No: reads can still see stale data, for example through the repopulation race',
        'Yes, as long as the delete always succeeds',
        'Yes, if the TTL is short',
        'Only with Redis Cluster',
      ],
      answer: 'No: reads can still see stale data, for example through the repopulation race',
      explanation: 'Strong consistency is hard to guarantee across a database plus a separate cache. Most cached systems are eventually consistent.',
      stepId: 'consistency-models',
    },
    {
      id: 'invalidation-pubsub',
      prompt: 'Three instances evict their local Caffeine caches on Redis Pub/Sub messages. One instance was disconnected when a message was sent. What happens?',
      options: [
        'It misses the message and keeps its stale copy',
        'Redis redelivers the message when it reconnects',
        'The message waits in a queue for it',
        'The other instances forward the message to it',
      ],
      answer: 'It misses the message and keeps its stale copy',
      explanation: 'Redis Pub/Sub is fire-and-forget. Short local TTLs limit how long the missed copy stays stale.',
      stepId: 'coherence',
    },
    {
      id: 'invalidation-race-result',
      prompt: 'A slow reader reads v1, a writer saves v2 and deletes the key, then the reader sets the cache. What does the cache hold?',
      options: ['v1, stale until something removes it', 'v2', 'Nothing: the key was deleted', 'Both versions'],
      answer: 'v1, stale until something removes it',
      explanation: 'The reader read v1 before the update but wrote it after the delete. It can stay until the TTL expires.',
      stepId: 'race-end',
    },
    {
      id: 'invalidation-race-mitigation',
      prompt: 'Which of these mitigates the stale repopulation race?',
      options: [
        'Delayed double delete: delete, then delete again a few hundred milliseconds later',
        'Removing the TTL',
        'Switching to update-on-write',
        'Evicting before the transaction commits',
      ],
      answer: 'Delayed double delete: delete, then delete again a few hundred milliseconds later',
      explanation: 'The second delete clears a stale value written back by a slow reader. Versioned entries, per-key locks and CDC also help.',
      stepId: 'race-mitigations',
    },
    {
      id: 'invalidation-after-commit',
      prompt: 'Why evict the cache after the transaction commits, rather than inside it?',
      options: [
        'Before the commit, another request can re-cache the old value',
        'Redis rejects deletes inside a transaction',
        'Evicting after commit is faster',
        'It removes the need for a TTL',
      ],
      answer: 'Before the commit, another request can re-cache the old value',
      explanation: 'Until the commit, the database still returns the old row, so a reader can put it straight back. A rollback makes it worse.',
      stepId: 'after-commit',
    },
    {
      id: 'invalidation-outbox',
      prompt: 'How do you guarantee the eviction event is published even if the app crashes right after the commit?',
      options: [
        'Transactional outbox: write the event in the same transaction and publish it from a relay',
        'Evict before the commit instead',
        'Use @CachePut instead of @CacheEvict',
        'Retry the eviction in a finally block',
      ],
      answer: 'Transactional outbox: write the event in the same transaction and publish it from a relay',
      explanation: 'The event commits with the data, so a separate relay can always publish it later.',
      stepId: 'outbox',
    },
  ],
}
