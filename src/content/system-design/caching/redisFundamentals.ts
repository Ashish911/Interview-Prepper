import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 6 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const frames: Record<string, FlowFrame> = {
  'why-fast': {
    title: 'One command at a time',
    nodes: [
      { id: 'a', name: 'Client A', tone: 'violet' },
      { id: 'redis', name: 'Redis', sub: 'one thread', holds: 'views 2', tone: 'rose' },
      { id: 'b', name: 'Client B', tone: 'orange' },
    ],
    arrows: [
      { from: 'a', to: 'redis', label: 'INCR views' },
      { from: 'b', to: 'redis', label: 'INCR views' },
    ],
    caption: 'Commands run one after another, so each one is atomic and both increments count.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'what-redis-is': {
    title: 'One store, many jobs',
    items: [
      { id: 'cache', name: 'Caching', detail: 'Reads and writes well under a millisecond', mark: 'IN RAM', tone: 'green', markTone: 'green' },
      { id: 'sessions', name: 'Sessions', tone: 'blue' },
      { id: 'counters', name: 'Counters, rate limits', tone: 'blue' },
      { id: 'leaderboards', name: 'Leaderboards', tone: 'violet' },
      { id: 'queues', name: 'Queues, pub/sub', tone: 'orange' },
    ],
    caption: 'The whole dataset lives in RAM, which is where the speed comes from.',
  },
  'key-naming': {
    title: 'v2:user:123:profile',
    items: [
      { id: 'version', name: 'v2', detail: 'Version: a format change won’t read old data', holds: '1', tone: 'violet' },
      { id: 'entity', name: 'user', detail: 'The entity', holds: '2', tone: 'blue' },
      { id: 'id', name: '123', detail: 'Its id', holds: '3', tone: 'blue' },
      { id: 'field', name: 'profile', detail: 'The field', holds: '4', tone: 'green' },
    ],
    caption: 'entity:id:field. The colons are a convention, not a hierarchy.',
  },
})

const compare = compareVisual({
  'redis-vs-memcached': {
    title: 'Redis vs Memcached',
    sides: [{ name: 'Memcached', holds: 'blob', tone: 'paper' }, { name: 'Redis', holds: 'types', tone: 'rose' }],
    rows: [
      { id: 'data', label: 'Data', values: ['Key → blob', 'Rich data structures'], win: 1 },
      { id: 'persist', label: 'Persistence', values: ['None', 'RDB / AOF, optional'], win: 1 },
      { id: 'scale', label: 'Scaling', values: ['Client-side sharding', 'Replication, Cluster'], win: 1 },
      { id: 'threads', label: 'Execution', values: ['Multi-threaded', 'Mostly single-threaded'] },
    ],
    caption: 'Memcached is a plain, multi-threaded blob cache; Redis is a data-structure store.',
  },
})

const timeline = timelineVisual({
  valkey: {
    title: 'Redis and Valkey',
    events: [
      { id: 'bsd', at: 0.04, label: 'Redis: BSD', tone: 'paper' },
      { id: 'change', at: 0.3, label: '2024 licence', detail: 'Redis leaves BSD', tone: 'orange' },
      { id: 'fork', at: 0.5, label: 'Valkey fork', detail: 'Linux Foundation, BSD', tone: 'green' },
      { id: 'agpl', at: 0.72, label: 'Redis 8', detail: 'adds an AGPL option', tone: 'rose' },
      { id: 'aws', at: 0.95, label: 'ElastiCache', detail: 'and MemoryDB offer Valkey', tone: 'blue' },
    ],
    caption: 'Same data model, persistence and clustering, API-compatible: your Spring code doesn’t change.',
  },
})

export const redisFundamentals: TechnicalTopic = {
  kind: 'technical',
  id: 'redis-fundamentals',
  title: 'Redis Fundamentals',
  summary: 'Why Redis is fast, its data structures, and how it compares to Memcached and Valkey.',
  steps: [
    {
      id: 'what-redis-is',
      heading: 'An in-memory data store',
      explanation:
        'Redis keeps its dataset in **RAM**, so reads and writes take well under a millisecond.\n\nBesides caching, it’s used for sessions, counters, rate limiting, leaderboards, queues and pub/sub.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'why-fast',
      heading: 'Why it’s fast',
      explanation:
        'It serves everything from memory, uses compact data structures and a lightweight protocol, and executes commands on essentially **one thread**.\n\nSingle-threaded execution also makes each command **atomic**. Redis 6+ uses extra threads for network I/O and background work.',
      callout: {
        kind: 'key-idea',
        text: 'No two commands interleave, so two clients running INCR on one counter never lose an update.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'strings-hashes',
      heading: 'Strings and hashes',
      explanation:
        'A **string** holds cached JSON, counters, tokens and flags. `INCR` turns one into a counter.\n\nA **hash** holds an object whose fields you read or update separately, without rewriting the whole value.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `# String: cached JSON, counters, tokens, flags
SET student:101 "Ashish"
INCR course:101:views

# Hash: an object whose fields change separately
HSET student:101 name Ashish course Java`,
      },
    },
    {
      id: 'lists-sets-sorted',
      heading: 'Lists, sets and sorted sets',
      explanation:
        'A **list** suits queues and recent-activity feeds. A **set** holds unique members and tags. A **sorted set** keeps members ranked by score: leaderboards, rankings and scheduled jobs.\n\nThere are also streams (event logs), bitmaps (flags), HyperLogLog (unique counts) and geo (location).',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `# List: queues, recent-activity feeds
LPUSH notifications:101 "New course"

# Set: unique members, tags
SADD student:101:courses Java React

# Sorted set: leaderboards, rankings, scheduled jobs
ZADD leaderboard 250 John`,
      },
    },
    {
      id: 'key-naming',
      heading: 'Naming keys',
      explanation:
        'Use `entity:id:field`, for example `user:123:profile`. The colons are only a convention, not a hierarchy.\n\nPrefix keys with a version, such as `v2:course:101`, so a serialization change doesn’t read old-format data.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'redis-vs-memcached',
      heading: 'Redis vs Memcached',
      explanation:
        '**Memcached** stores plain key → blob, has no persistence, shards on the client side, is multi-threaded and BSD-licensed.\n\n**Redis** has rich data structures, optional persistence (RDB / AOF), built-in replication and clustering, and mostly single-threaded execution.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'valkey',
      heading: 'Valkey',
      explanation:
        'Redis changed its licence from BSD in 2024 (Redis 8 later added an AGPL option). The Linux Foundation forked it as **Valkey**: BSD-licensed, with the same data model, persistence and clustering, and more I/O threading.\n\nAWS ElastiCache and MemoryDB now offer Valkey, and it’s API-compatible, so your Spring code doesn’t change.',
      callout: {
        kind: 'key-idea',
        text: 'In AWS-flavoured interviews, “Redis” and “ElastiCache for Valkey” are often used interchangeably.',
      },
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'redis-fast',
      prompt: 'Which of these is a reason Redis is fast?',
      options: [
        'It caches query plans from PostgreSQL',
        'It runs every command on a separate thread',
        'It writes every command to disk before replying',
        'It serves its dataset from RAM and executes commands on essentially one thread',
      ],
      answer: 'It serves its dataset from RAM and executes commands on essentially one thread',
      explanation: 'Memory, compact structures, a lightweight protocol and single-threaded execution make it fast.',
      stepId: 'why-fast',
    },
    {
      id: 'redis-atomic',
      prompt: 'Two clients run INCR on the same counter at the same moment. Why is no update lost?',
      options: [
        'It isn’t safe: one update can be lost',
        'Redis locks the key for each client',
        'Redis executes commands one at a time, so each command is atomic',
        'Redis merges the two increments afterwards',
      ],
      answer: 'Redis executes commands one at a time, so each command is atomic',
      explanation: 'Commands execute on essentially one thread, so the two INCRs run one after the other.',
      stepId: 'why-fast',
    },
    {
      id: 'redis-leaderboard',
      prompt: 'Which Redis data structure fits a leaderboard?',
      options: ['Set', 'List', 'Sorted set', 'Hash'],
      answer: 'Sorted set',
      explanation: 'A sorted set keeps members ranked by score, e.g. ZADD leaderboard 250 John.',
      stepId: 'lists-sets-sorted',
    },
    {
      id: 'redis-hash',
      prompt: 'You store a student and often update just their course. Which structure lets you change one field without rewriting the rest?',
      options: ['HyperLogLog', 'Hash', 'String holding JSON', 'List'],
      answer: 'Hash',
      explanation: 'A hash suits objects whose fields you read or update separately, e.g. HSET student:101 course Java.',
      stepId: 'strings-hashes',
    },
    {
      id: 'redis-key-version',
      prompt: 'Why prefix keys with a version, such as v2:course:101?',
      options: [
        'Redis needs it to build a key hierarchy',
        'It makes keys expire faster',
        'So a serialization change doesn’t read old-format data',
        'It spreads keys across cluster nodes',
      ],
      answer: 'So a serialization change doesn’t read old-format data',
      explanation: 'New code reads v2 keys, so values written in the old format are simply never read. Colons are only a convention.',
      stepId: 'key-naming',
    },
    {
      id: 'redis-memcached',
      prompt: 'Which is true of Memcached compared with Redis?',
      options: [
        'It is single-threaded',
        'It stores plain key → blob values with no persistence',
        'It has built-in replication and clustering',
        'It has richer data structures than Redis',
      ],
      answer: 'It stores plain key → blob values with no persistence',
      explanation: 'Memcached is a simple multi-threaded key → blob cache with client-side sharding and no persistence.',
      stepId: 'redis-vs-memcached',
    },
    {
      id: 'redis-valkey',
      prompt: 'What is Valkey?',
      options: [
        'A BSD-licensed, API-compatible fork of Redis under the Linux Foundation',
        'An AWS-only database unrelated to Redis',
        'Memcached with persistence',
        'A Redis client library for Spring',
      ],
      answer: 'A BSD-licensed, API-compatible fork of Redis under the Linux Foundation',
      explanation: 'After Redis changed its licence in 2024, the Linux Foundation forked it. ElastiCache and MemoryDB offer it.',
      stepId: 'valkey',
    },
  ],
}
