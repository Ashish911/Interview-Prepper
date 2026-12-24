import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Database/System Design Masterclass 1 —
 * Databases and scaling.md, sections "Caching in front of the database" and
 * "Replication and read replicas" (ADR-0001). Nothing here may contradict it;
 * new facts go back into it. The Caching Module covers caching in depth.
 */

const user: FlowNode = { id: 'user', name: 'User', tone: 'violet' }
const primary = (holds: string): FlowNode => ({ id: 'primary', name: 'Primary', holds, tone: 'green' })
const replica = (holds: string, tone: FlowNode['tone'] = 'paper'): FlowNode => ({ id: 'replica', name: 'Replica', sub: 'async', holds, tone })

const frames: Record<string, FlowFrame> = {
  lag: {
    title: 'Replication lag',
    nodes: [user, primary('new'), replica('old', 'rose')],
    arrows: [
      { from: 'user', to: 'primary', label: 'update address' },
      { from: 'user', to: 'replica', label: 'reload: old address', tone: 'rose' },
      { from: 'primary', to: 'replica', label: 'catches up later', later: true },
    ],
    caption: 'The reload reads from a replica that hasn’t caught up, so the old address appears.',
  },
  'read-your-writes': {
    title: 'Read-your-writes',
    nodes: [user, primary('new'), replica('old')],
    arrows: [
      { from: 'user', to: 'primary', label: 'update address' },
      { from: 'user', to: 'primary', label: 'reads for a few seconds', tone: 'green' },
    ],
    caption: 'For a few seconds after a write, that user’s reads go to the primary.',
  },
  'cache-in-front': {
    title: 'A cache in front',
    nodes: [
      { id: 'app', name: 'App', tone: 'blue' },
      { id: 'redis', name: 'Redis', holds: '90%', tone: 'green' },
      { id: 'db', name: 'Database', holds: '10%', tone: 'paper' },
    ],
    arrows: [
      { from: 'app', to: 'redis', label: 'read: 9 in 10 hit', tone: 'green' },
      { from: 'app', to: 'db', label: 'miss: 1 in 10' },
    ],
    caption: 'The database sees a tenth of the reads. Write-around lets the cache fill only with data someone reads.',
  },
  'quorums': {
    title: 'N=3, W=2, R=2',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'n1', name: 'Node 1', holds: 'v2', tone: 'green' },
      { id: 'n2', name: 'Node 2', holds: 'v2', tone: 'green' },
      { id: 'n3', name: 'Node 3', holds: 'v1', tone: 'orange' },
    ],
    arrows: [
      { from: 'client', to: 'n1', label: 'write v2: ack' },
      { from: 'client', to: 'n2', label: 'write v2: ack' },
      { from: 'client', to: 'n2', label: 'read: v2', tone: 'green' },
      { from: 'client', to: 'n3', label: 'read: v1', tone: 'orange' },
    ],
    caption: 'W + R = 4 > N = 3, so every read reaches at least one node with the latest write.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  topologies: {
    title: 'Replication topologies',
    items: [
      { id: 'single', name: 'Single leader', detail: 'All writes to one primary: Postgres, RDS, Aurora', mark: 'FAILOVER', tone: 'blue', markTone: 'orange' },
      { id: 'multi', name: 'Multi-leader', detail: 'Several nodes take writes: multi-region, offline', mark: 'CONFLICTS', tone: 'violet', markTone: 'rose' },
      { id: 'leaderless', name: 'Leaderless', detail: 'Cassandra, DynamoDB-style: quorums decide', mark: 'QUORUMS', tone: 'green', markTone: 'green' },
    ],
    caption: 'Replication buys read throughput and survival. It never adds write capacity.',
  },
})

const compare = compareVisual({
  'sync-async': {
    title: 'When to confirm',
    sides: [{ name: 'Synchronous', holds: 'wait', tone: 'blue' }, { name: 'Asynchronous', holds: 'now', tone: 'orange' }],
    rows: [
      { id: 'latency', label: 'Write latency', values: ['Higher: waits for replica', 'Low: confirms at once'], win: 1 },
      { id: 'failover', label: 'On failover', values: ['No data lost', 'Last few writes can go'], win: 0 },
      { id: 'slow', label: 'A slow replica', values: ['Writes stall', 'Replica lags'] },
      { id: 'rds', label: 'On RDS', values: ['Multi-AZ standby', 'Read replicas'] },
    ],
    caption: 'Semi-synchronous sits between: wait for at least one replica.',
  },
})

export const cachingAndReplication: TechnicalTopic = {
  kind: 'technical',
  id: 'database-caching-and-replication',
  title: 'Caching and Read Replicas',
  summary: 'Taking reads off the database: cache patterns and invalidation, replication topologies and lag.',
  steps: [
    {
      id: 'cache-in-front',
      heading: 'A cache in front',
      explanation:
        'If 90% of reads hit Redis, the database sees one tenth of the read load. Caching is the highest-leverage move for read-heavy systems, and the easiest place to introduce stale-data bugs.\n\nPatterns: **cache-aside** (the most common), read-through, write-through, write-behind (risk of loss), and **write-around**: write only to the DB, and let the cache fill on read, so nobody caches data nobody reads.',
      callout: { kind: 'key-idea', text: 'The Caching Module walks through each pattern and failure mode in depth.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'invalidation',
      heading: 'Invalidation: pick one',
      explanation:
        '**TTL**: at most N seconds stale. **Delete on write**: update the DB, then **delete** the key, rather than update it, so two concurrent writers can’t leave an old value. **Change data capture** (Debezium, DynamoDB Streams) streams changes to invalidate keys: the most reliable at scale.\n\nAnd name the failure modes: stampede, penetration, hot key, and **cold start**: after a flush the DB takes full load, so warm the cache before shifting traffic.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// Cache-aside in Spring Boot
@Cacheable(value = "products", key = "#id")
public Product getProduct(Long id) { return repo.findById(id).orElseThrow(); }

@CacheEvict(value = "products", key = "#p.id")
public Product update(Product p) { return repo.save(p); }`,
      },
    },
    {
      id: 'topologies',
      heading: 'Replication topologies',
      explanation:
        'Replication buys read throughput and survival when a node dies. It does **not** increase write capacity.\n\n**Single leader** (Postgres, MySQL, RDS, Aurora): all writes to one primary; it’s a bottleneck and needs failover. **Multi-leader** (multi-region, offline-first): several nodes accept writes, so conflicts need resolving. **Leaderless** (Cassandra, DynamoDB-style): quorums decide.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'sync-async',
      heading: 'Synchronous or asynchronous',
      explanation:
        '**Synchronous**: the primary waits for a replica. No data loss on failover, but higher write latency, and writes stall if the replica is slow. **Asynchronous**: confirms immediately; fast, but replicas lag and failover can lose the last few writes. **Semi-synchronous**: wait for at least one replica.\n\nOn RDS, the Multi-AZ standby is synchronous; read replicas are asynchronous.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'lag',
      heading: 'Lag bugs',
      explanation:
        'A user updates their profile, the page reloads from a replica that hasn’t caught up, and the old value appears.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-your-writes',
      heading: 'Fixing lag',
      explanation:
        '**Read-your-writes**: route a user’s reads to the primary for a few seconds after they write, or read from a replica that has reached the write’s log position. **Monotonic reads**: pin a user to one replica so time never goes backwards. **Critical reads on the primary**: balances, inventory, anything checked before a write.\n\nIn Spring Boot, `AbstractRoutingDataSource` can send `@Transactional(readOnly = true)` to a replica pool, or use the Aurora reader endpoint.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'quorums',
      heading: 'Quorums',
      explanation:
        'With N replicas, a write waits for W acknowledgements and a read queries R nodes. If **W + R > N**, every read overlaps at least one node with the latest write. **N=3, W=2, R=2** is the classic setting.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'rep-90',
      prompt: '90% of reads hit the cache. What share of read load does the database see?',
      options: ['One tenth', 'Nine tenths', 'Half', 'None'],
      answer: 'One tenth',
      explanation: 'Only the 10% that miss reach the database.',
      stepId: 'cache-in-front',
    },
    {
      id: 'rep-delete',
      prompt: 'On a write, why delete the cache key rather than update it?',
      options: [
        'Deleting is the only operation Redis supports',
        'Updating breaks the TTL',
        'It makes reads faster',
        'So two concurrent writers can’t leave an old value in the cache',
      ],
      answer: 'So two concurrent writers can’t leave an old value in the cache',
      explanation: 'The next read refills the key from the database.',
      stepId: 'invalidation',
    },
    {
      id: 'rep-cold-start',
      prompt: 'After a cache flush, the database takes full load. What prevents it?',
      options: ['Write-around', 'A longer TTL', 'Delete on write', 'Warm the cache before shifting traffic'],
      answer: 'Warm the cache before shifting traffic',
      explanation: 'That’s the cold-start failure mode.',
      stepId: 'invalidation',
    },
    {
      id: 'rep-writes',
      prompt: 'Does adding read replicas increase write capacity?',
      options: [
        'Yes, but only for async replicas',
        'Yes, linearly per replica',
        'No: every write still lands on every copy',
        'Only on Aurora',
      ],
      answer: 'No: every write still lands on every copy',
      explanation: 'Replication buys reads and survival, not writes.',
      stepId: 'topologies',
    },
    {
      id: 'rep-async-risk',
      prompt: 'What’s the risk of asynchronous replication?',
      options: [
        'Higher write latency on every write',
        'Replicas reject reads',
        'Writes stall when a replica is slow',
        'Replicas lag, and failover can lose the last few writes',
      ],
      answer: 'Replicas lag, and failover can lose the last few writes',
      explanation: 'The stall and the extra write latency are the costs of synchronous replication.',
      stepId: 'sync-async',
    },
    {
      id: 'rep-lag-fix',
      prompt: 'A user updates their address and still sees the old one. What fixes it?',
      options: [
        'Route their reads to the primary for a few seconds after a write',
        'Add more replicas',
        'Lengthen the cache TTL',
        'Switch to OFFSET pagination',
      ],
      answer: 'Route their reads to the primary for a few seconds after a write',
      explanation: 'Read-your-writes. Or read from a replica that has reached the write’s log position.',
      stepId: 'read-your-writes',
    },
    {
      id: 'rep-monotonic',
      prompt: 'How do you stop a user seeing time go backwards between reads?',
      options: ['Use a shorter TTL', 'Use write-behind', 'Shard by user', 'Pin them to one replica (monotonic reads)'],
      answer: 'Pin them to one replica (monotonic reads)',
      explanation: 'Switching between replicas with different lag can show newer data, then older.',
      stepId: 'read-your-writes',
    },
    {
      id: 'rep-quorum',
      prompt: 'With N = 3, which W and R guarantee every read overlaps the latest write?',
      options: ['W = 1, R = 2', 'W = 1, R = 1', 'W = 2, R = 1', 'W = 2, R = 2'],
      answer: 'W = 2, R = 2',
      explanation: 'W + R must be greater than N: 2 + 2 > 3.',
      stepId: 'quorums',
    },
  ],
}
