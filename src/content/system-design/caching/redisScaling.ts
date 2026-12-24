import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Caching/Caching Masterclass from fundamentals to
 * Redis, Spring Boot and system design.md, section 7 (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const app: FlowNode = { id: 'app', name: 'App', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  replication: {
    title: 'Async replication',
    nodes: [
      app,
      { id: 'primary', name: 'Primary', holds: 'v2', tone: 'blue' },
      { id: 'replica-1', name: 'Replica 1', holds: 'v1', tone: 'paper' },
      { id: 'replica-2', name: 'Replica 2', holds: 'v1', tone: 'paper' },
    ],
    arrows: [
      { from: 'app', to: 'primary', label: 'SET v2' },
      { from: 'primary', to: 'app', label: 'OK' },
      { from: 'primary', to: 'replica-1', label: 'copy', later: true },
      { from: 'primary', to: 'replica-2', label: 'copy', later: true },
    ],
    caption: 'The write is acknowledged before the replicas have it. If the primary dies now, v2 is gone.',
  },
  sentinel: {
    title: 'Sentinel failover',
    nodes: [
      { id: 'sentinels', name: 'Sentinels', sub: 'quorum agrees', tone: 'orange' },
      { id: 'primary', name: 'Old primary', holds: 'down', tone: 'rose' },
      { id: 'replica-1', name: 'Replica 1', sub: 'promoted', holds: 'primary', tone: 'blue' },
      app,
    ],
    arrows: [
      { from: 'sentinels', to: 'primary', label: 'down?' },
      { from: 'sentinels', to: 'replica-1', label: 'promote', tone: 'green' },
      { from: 'sentinels', to: 'app', label: 'new address' },
    ],
    caption: 'When enough Sentinels agree the primary is down, a replica takes over.',
  },
  cluster: {
    title: 'Redis Cluster',
    nodes: [
      app,
      { id: 'node-a', name: 'Primary A', sub: '0–5460', tone: 'blue' },
      { id: 'node-b', name: 'Primary B', sub: '5461–10922', tone: 'blue' },
      { id: 'node-c', name: 'Primary C', sub: '10923–16383', tone: 'blue' },
    ],
    arrows: [{ from: 'app', to: 'node-b', label: 'key → its slot’s owner' }],
    caption: 'Every key hashes to one of 16,384 slots, and each primary owns a range of them (shown under it).',
  },
  'hash-tags': {
    title: 'Hash tags',
    nodes: [
      app,
      { id: 'node-a', name: 'Primary A', tone: 'paper' },
      { id: 'node-b', name: 'Primary B', sub: '{user:1} slot', holds: 'both', tone: 'blue' },
      { id: 'node-c', name: 'Primary C', tone: 'paper' },
    ],
    arrows: [{ from: 'app', to: 'node-b', label: 'MGET {user:1}:profile {user:1}:cart', tone: 'green' }],
    caption: 'Only {user:1} is hashed, so both keys land in the same slot and MGET works.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'when-it-matters': {
    title: 'What Redis holds',
    sides: [{ name: 'Pure cache', holds: 'copy', tone: 'green' }, { name: 'Sessions', holds: 'only', tone: 'orange' }],
    rows: [
      { id: 'truth', label: 'Source of truth', values: ['The database', 'Redis itself'] },
      { id: 'lose', label: 'Lose Redis', values: ['Slow responses', 'State is gone'], win: 0 },
      { id: 'durable', label: 'Durability, HA', values: ['Nice to have', 'They matter now'] },
    ],
    caption: 'For a pure cache the database still has everything; sessions and counters change the stakes.',
  },
  'consistent-hashing': {
    title: 'Not a hash ring',
    sides: [{ name: 'Hash ring', holds: 'ring', tone: 'violet' }, { name: 'Redis slots', holds: '16384', tone: 'rose' }],
    rows: [
      { id: 'how', label: 'A key goes to', values: ['Next node clockwise', 'Its slot’s owner'] },
      { id: 'add', label: 'Add a node', values: ['About 1/N keys move', 'Whole slots move'] },
      { id: 'who', label: 'Used by', values: ['Memcached clients, Cassandra', 'Redis Cluster'] },
    ],
    caption: 'A classic trap: Redis Cluster uses a fixed slot table, not consistent hashing.',
  },
})

export const redisScaling: TechnicalTopic = {
  kind: 'technical',
  id: 'redis-persistence-and-scaling',
  title: 'Redis Persistence and Scaling',
  summary: 'RDB and AOF, replication, Sentinel vs Cluster, and surviving Redis going down.',
  steps: [
    {
      id: 'when-it-matters',
      heading: 'When durability matters',
      explanation:
        'For a pure cache, losing Redis means slow responses, not lost data: the database still has everything.\n\nOnce Redis holds sessions or counters, durability and availability start to matter.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'rdb-aof',
      heading: 'RDB snapshots and the AOF log',
      explanation:
        '**RDB** takes point-in-time snapshots: `save 900 1` snapshots if at least 1 key changed in 900 s. It’s compact and fast to restore, but you lose everything since the last snapshot.\n\n**AOF** logs every write command and replays them on restart. With fsync `always` you lose about nothing, with `everysec` up to 1 s, and with `no` the OS decides. The file is larger and slower to replay, and is rewritten in the background.',
      callout: {
        kind: 'key-idea',
        text: 'You can run both: RDB for backups, AOF for durability.',
      },
      illustration: {
        kind: 'code',
        language: 'conf',
        source: `# RDB: snapshot if at least 1 change in 900 s
save 900 1

# AOF: log every write, fsync once a second
appendonly yes
appendfsync everysec`,
      },
    },
    {
      id: 'replication',
      heading: 'Replication is asynchronous',
      explanation:
        'One **primary**, many **replicas**. Replicas give you read scaling and failover candidates.\n\nReplication is **asynchronous**, so a write acknowledged by the primary can be lost if the primary dies before the replicas copy it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sentinel',
      heading: 'Sentinel: failover, no sharding',
      explanation:
        'Sentinels watch the primary. When enough of them (a **quorum**) agree it’s down, they promote a replica and tell clients the new address.\n\nSentinel gives **high availability but no sharding**, so all your data still has to fit on one node.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cluster',
      heading: 'Cluster: failover and sharding',
      explanation:
        'Cluster splits data across several primaries, each with its own replicas. Every key maps to one of **16,384 hash slots**: `slot = CRC16(key) mod 16384`. Each primary owns a range of slots.\n\nUse it when the data or write load is bigger than one node can handle.',
      callout: {
        kind: 'key-idea',
        text: 'Rule of thumb: if all your data fits on one node, use Sentinel (or a managed primary plus replicas). If it doesn’t, use Cluster.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'consistent-hashing',
      heading: 'Slots are not consistent hashing',
      explanation:
        '**Consistent hashing** places nodes and keys on a ring, and each key goes to the next node clockwise. Adding a node only moves roughly 1/N of the keys, and **virtual nodes** even out the load. Memcached clients, Cassandra and DynamoDB use it.\n\nRedis Cluster uses a **fixed slot table** instead, and moves whole slots between nodes.',
      callout: {
        kind: 'watch-out',
        text: 'A classic interview trap: don’t describe Redis Cluster as a hash ring.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'hash-tags',
      heading: 'Multi-key commands need hash tags',
      explanation:
        'In a cluster, `MGET user:1:profile user:1:cart` fails with `CROSSSLOT` if the keys land in different slots.\n\nWrap the shared part in braces: `{user:1}:profile` and `{user:1}:cart`. Only the part inside `{}` is hashed, so both keys go to the same slot.',
      callout: {
        kind: 'watch-out',
        text: 'Don’t overuse hash tags, or one slot becomes a hot spot.',
      },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'graceful-degradation',
      heading: 'When Redis goes down',
      explanation:
        'A cache must never become the single point of failure. Wrap Redis calls with **short timeouts**, catch connection errors, **fall back to the database**, and put a **circuit breaker** (e.g. Resilience4j) in front of it.\n\nProtect the database too, with connection-pool limits and rate limiting, because when Redis dies every request becomes a miss.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `try {
    Course cached = redis.opsForValue().get(key);
    if (cached != null) return cached;
} catch (RedisConnectionFailureException e) {
    log.warn("Redis unavailable, falling back to DB");
}
return courseRepository.findById(id).orElseThrow();`,
      },
    },
  ],
  questions: [
    {
      id: 'scaling-rdb-loss',
      prompt: 'Redis uses only RDB snapshots and crashes. What data is lost?',
      options: [
        'At most one second of writes',
        'Everything written since the last snapshot',
        'Only keys with a TTL',
        'Nothing: RDB logs every write',
      ],
      answer: 'Everything written since the last snapshot',
      explanation: 'RDB is a point-in-time dump. Writes after the latest snapshot exist only in memory.',
      stepId: 'rdb-aof',
    },
    {
      id: 'scaling-aof-everysec',
      prompt: 'With AOF and appendfsync everysec, how much data can a crash lose?',
      options: ['Nothing at all', 'Everything since the last snapshot', 'It depends entirely on the OS', 'Up to about 1 second of writes'],
      answer: 'Up to about 1 second of writes',
      explanation: 'everysec fsyncs the log once a second. always loses about nothing; no leaves it to the OS.',
      stepId: 'rdb-aof',
    },
    {
      id: 'scaling-async-replication',
      prompt: 'The primary acknowledges a write, then dies before replicas copy it. What happens to the write?',
      options: [
        'Sentinel replays it from the client',
        'Cluster moves it to another slot',
        'A replica already has it, because replication is synchronous',
        'It can be lost, because replication is asynchronous',
      ],
      answer: 'It can be lost, because replication is asynchronous',
      explanation: 'The primary replies before the replicas copy the write, so a failover can lose it.',
      stepId: 'replication',
    },
    {
      id: 'scaling-sentinel',
      prompt: 'What does Redis Sentinel give you?',
      options: [
        'Durable storage of every write',
        'High availability through automatic failover, but no sharding',
        'Sharding across 16,384 slots',
        'Synchronous replication',
      ],
      answer: 'High availability through automatic failover, but no sharding',
      explanation: 'Sentinel promotes a replica when a quorum agrees the primary is down. All the data still has to fit on one node.',
      stepId: 'sentinel',
    },
    {
      id: 'scaling-choose-cluster',
      prompt: 'When should you choose Redis Cluster over Sentinel?',
      options: [
        'When you need multi-key commands on unrelated keys',
        'Whenever you need failover',
        'When the data or write load is bigger than one node can handle',
        'When you only have one server',
      ],
      answer: 'When the data or write load is bigger than one node can handle',
      explanation: 'Both give failover. Cluster adds sharding, which you only need when one node isn’t enough.',
      stepId: 'cluster',
    },
    {
      id: 'scaling-slots',
      prompt: 'How does Redis Cluster decide which node holds a key?',
      options: [
        'Keys go to the next node clockwise on a hash ring',
        'Keys are assigned round-robin as they are written',
        'The client picks a random primary',
        'CRC16(key) mod 16384 gives a slot, and each primary owns a range of slots',
      ],
      answer: 'CRC16(key) mod 16384 gives a slot, and each primary owns a range of slots',
      explanation: 'Redis Cluster uses a fixed table of 16,384 slots, not consistent hashing, and moves whole slots between nodes.',
      stepId: 'cluster',
    },
    {
      id: 'scaling-crossslot',
      prompt: 'MGET user:1:profile user:1:cart fails with CROSSSLOT in a cluster. What is the fix?',
      options: [
        'Run the two GETs inside a transaction',
        'Switch to Sentinel',
        'Increase the number of slots',
        'Use hash tags: {user:1}:profile and {user:1}:cart',
      ],
      answer: 'Use hash tags: {user:1}:profile and {user:1}:cart',
      explanation: 'Only the part inside {} is hashed, so both keys land in the same slot and multi-key commands work.',
      stepId: 'hash-tags',
    },
    {
      id: 'scaling-consistent-hashing',
      prompt: 'With consistent hashing, roughly how many keys move when you add a node to N nodes?',
      options: ['None of the keys', 'About 1/N of the keys', 'All of the keys', 'Half of the keys'],
      answer: 'About 1/N of the keys',
      explanation: 'On a ring, only the keys between the new node and its neighbour move. Redis Cluster moves whole slots instead.',
      stepId: 'consistent-hashing',
    },
    {
      id: 'scaling-redis-down',
      prompt: 'What should your app do when Redis is unavailable?',
      options: [
        'Return errors until Redis is back',
        'Retry Redis indefinitely before answering',
        'Fall back to the database behind short timeouts and a circuit breaker',
        'Serve empty responses',
      ],
      answer: 'Fall back to the database behind short timeouts and a circuit breaker',
      explanation: 'The cache must never be a single point of failure. Also protect the database, because every request is now a miss.',
      stepId: 'graceful-degradation',
    },
  ],
}
