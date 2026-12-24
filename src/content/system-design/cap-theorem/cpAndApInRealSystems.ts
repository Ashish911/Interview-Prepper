import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Cap Theorem/CAP theorem masterclass.md,
 * section "CP vs AP in real systems" and self-check questions 2–4 (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Client', tone: 'violet' }
const replica = (n: number, holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({
  id: `r${n}`,
  name: `Replica ${n}`,
  holds,
  tone,
})
const member = (n: number, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({
  id: `n${n}`,
  name: `Node ${n}`,
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  'etcd-zk': {
    title: '5 nodes split 3 / 2',
    nodes: [member(1, 'leader'), member(2), member(3), member(4, 'blocked', 'rose'), member(5, 'blocked', 'rose')],
    arrows: [
      { from: 'n1', to: 'n2', label: 'heartbeat' },
      { from: 'n1', to: 'n3', label: 'heartbeat' },
      { from: 'n4', to: 'n5', label: '2 of 5: no leader', tone: 'rose' },
    ],
    caption: 'The 3-node side keeps a quorum and serves writes. The 2-node side rejects them.',
  },
  'quorum-overlap': {
    title: 'R + W > N',
    nodes: [client, replica(1, 'v2'), replica(2, 'v2'), replica(3, 'v1', 'paper')],
    arrows: [
      { from: 'client', to: 'r1', label: 'write v2' },
      { from: 'client', to: 'r2', label: 'write v2 (W = 2)' },
      { from: 'client', to: 'r2', label: 'read (R = 2)', tone: 'green' },
      { from: 'client', to: 'r3', label: 'read (R = 2)' },
    ],
    caption: 'Any 2 of 3 overlap the 2 that took the write, so the read sees v2.',
  },
  'one-one': {
    title: 'ONE + ONE',
    nodes: [client, replica(1, 'v2'), replica(2, 'v1', 'paper'), replica(3, 'v1', 'rose')],
    arrows: [
      { from: 'client', to: 'r1', label: 'write at ONE' },
      { from: 'client', to: 'r3', label: 'read at ONE: v1', tone: 'rose' },
      { from: 'r1', to: 'r3', label: 'replicates later', later: true },
    ],
    caption: 'R + W = 2 isn’t more than 3, so the read can land where the write hasn’t reached.',
  },
  'minority-side': {
    title: 'The minority side',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'n3', name: 'Node 3', sub: 'minority', holds: '?', tone: 'rose' },
      { id: 'n1', name: 'Node 1', sub: 'majority', tone: 'green' },
      { id: 'n2', name: 'Node 2', sub: 'majority', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'n3', label: 'write?' },
      { from: 'n1', to: 'n2', label: 'quorum', tone: 'green' },
    ],
    caption: 'Ask of any store: what happens to a client on the minority side of a split? Then name the setting.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'spanner-mongo': {
    title: 'Spanner and MongoDB',
    sides: [{ name: 'Spanner', holds: 'CP', tone: 'blue' }, { name: 'MongoDB', holds: 'CP', tone: 'green' }],
    rows: [
      { id: 'partition', label: 'In a partition', values: ['Gives up A, rarely', 'Only majority elects'] },
      { id: 'minority', label: 'Minority side', values: ['Private net: rare splits', 'Old primary steps down'] },
      { id: 'lost', label: 'Unacked writes', values: ['—', 'Roll back'] },
      { id: 'tune', label: 'Tune with', values: ['Stale reads at a past time', 'Read and write concerns'] },
    ],
    caption: 'Both lean CP; each lets you trade some freshness for latency per request.',
  },
  'cassandra-rds': {
    title: 'Cassandra and RDS',
    sides: [{ name: 'Cassandra', holds: 'AP', tone: 'green' }, { name: 'RDS / Aurora', holds: 'CP', tone: 'blue' }],
    rows: [
      { id: 'lean', label: 'Leans', values: ['AP: answers at ONE', 'CP for writes'] },
      { id: 'choose', label: 'Choose', values: ['ONE … QUORUM … ALL', 'Writer or replica'] },
      { id: 'strong', label: 'Strongest option', values: ['SERIAL (LWT)', 'Writer endpoint'] },
      { id: 'fail', label: 'Failure', values: ['Too few replicas', 'Failover promotes one'] },
    ],
    caption: 'Replicas lag asynchronously: send read-your-writes traffic to the writer endpoint.',
  },
})

const board = boardVisual({
  dynamodb: {
    title: 'DynamoDB: AP default',
    items: [
      { id: 'eventual', name: 'Eventual reads', detail: 'Keep working in a split', mark: 'AP', tone: 'green', markTone: 'green' },
      { id: 'strong', name: 'ConsistentRead=true', detail: 'Needs the partition’s leader', mark: 'CP', tone: 'blue', markTone: 'blue' },
      { id: 'gsi', name: 'GSIs and streams', detail: 'Always eventually consistent', mark: 'AP', tone: 'green', markTone: 'green' },
      { id: 'mrec', name: 'Global tables: MREC', detail: 'Default; last-writer-wins', mark: 'AP', tone: 'green', markTone: 'green' },
      { id: 'mrsc', name: 'Global tables: MRSC', detail: 'Cut-off Region: eventual reads only', mark: 'CP', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'The global-table mode is fixed when you create the table.',
  },
})

export const cpAndApInRealSystems: TechnicalTopic = {
  kind: 'technical',
  id: 'cp-and-ap-in-real-systems',
  title: 'CP and AP in Real Systems',
  summary: 'What etcd, Spanner, MongoDB, DynamoDB, Cassandra and RDS do in a split, and quorum maths.',
  steps: [
    {
      id: 'minority-side',
      heading: 'Ask about the minority side',
      explanation:
        'Most production databases aren’t purely CP or AP. They have a **default lean** and settings you can change per request.\n\nThe question to ask about any data store: **“what happens to a client on the minority side of a split?”**',
      callout: { kind: 'key-idea', text: 'Don’t stop at “Mongo is CP, Cassandra is AP”. Name the setting you’d change.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'etcd-zk',
      heading: 'etcd and ZooKeeper: CP',
      explanation:
        'The minority side **rejects writes** (and linearizable reads) until it rejoins a **quorum**, a majority of nodes. There’s no setting to change, which is exactly why they’re used for **locks, leader election and config**.\n\nA 5-node ensemble that splits 3 and 2: the 3 side keeps or elects a leader and serves writes; the 2 side can’t form a quorum.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'spanner-mongo',
      heading: 'Spanner and MongoDB',
      explanation:
        '**Spanner** gives up A during some partitions, so it’s technically CP. A private network keeps partitions rare enough that availability is still very high. Stale reads at a past timestamp trade freshness for latency.\n\n**MongoDB** (replica set) leans CP: only the majority side can elect a primary. The minority’s old primary steps down, and its writes that weren’t majority-acknowledged **roll back**. Tune it with read concern (local, majority, linearizable) and write concern (w:1, w:majority).',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'dynamodb',
      heading: 'DynamoDB: AP by default',
      explanation:
        'Eventually consistent reads keep working in a split. Strongly consistent reads need the current leader for that partition: set `ConsistentRead=true` on table and LSI reads. **GSIs and streams are always eventually consistent.**\n\n**Global tables**: MREC (the default) is AP, every Region keeps taking writes, and **last-writer-wins** resolves conflicts. MRSC is CP, and a cut-off Region serves only eventually consistent reads. The mode is fixed when you create the table.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cassandra-rds',
      heading: 'Cassandra and RDS',
      explanation:
        '**Cassandra** is AP: it keeps answering at level ONE, and a request fails only if it can’t reach as many replicas as its consistency level needs. Choose per request: ONE, QUORUM, LOCAL_QUORUM, ALL. Lightweight transactions (SERIAL) give linearizability.\n\n**RDS / Aurora** with read replicas: one writer, CP for writes, and failover promotes a replica. Replicas lag asynchronously, so send read-your-writes traffic to the **writer endpoint**.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'quorum-overlap',
      heading: 'The quorum rule',
      explanation:
        'With **N** replicas, a write quorum **W** and a read quorum **R**: **R + W > N** guarantees every read overlaps the latest write.\n\nCassandra with N = 3, QUORUM writes and QUORUM reads gives 2 + 2 > 3.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'one-one',
      heading: 'When reads miss writes',
      explanation:
        'Write at ONE and read at ONE: R + W = 2, which isn’t greater than 3, so a read can land on a replica the write hasn’t reached. Use QUORUM for both, or write at ALL and read at ONE, at the cost of latency and availability.\n\nEven quorum overlap doesn’t guarantee linearizability on its own. You also need **read repair**, or lightweight transactions.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'cpap-question',
      prompt: 'What’s the key question to ask about any data store’s CAP behaviour?',
      options: [
        'Is it open source?',
        'What happens to a client on the minority side of a split?',
        'Is it SQL or NoSQL?',
        'How many nodes does it have?',
      ],
      answer: 'What happens to a client on the minority side of a split?',
      explanation: 'Most stores have a default lean plus settings you can change per request.',
      stepId: 'minority-side',
    },
    {
      id: 'cpap-zk-split',
      prompt: 'A 5-node ZooKeeper ensemble splits 3 and 2. What happens?',
      options: [
        'The 3 side keeps a leader and serves writes; the 2 side rejects writes',
        'The 2 side elects its own leader',
        'Both sides keep serving writes',
        'Both sides stop until the network heals',
      ],
      answer: 'The 3 side keeps a leader and serves writes; the 2 side rejects writes',
      explanation: 'Only a majority can form a quorum. That’s CP behaviour.',
      stepId: 'etcd-zk',
    },
    {
      id: 'cpap-mongo-rollback',
      prompt: 'In a MongoDB replica set split, what happens to writes the minority’s old primary accepted?',
      options: [
        'They’re kept as siblings for the app to merge',
        'They’re merged with last-writer-wins',
        'They become the new truth',
        'Those not majority-acknowledged roll back',
      ],
      answer: 'Those not majority-acknowledged roll back',
      explanation: 'The old primary steps down, and its unacknowledged writes are undone.',
      stepId: 'spanner-mongo',
    },
    {
      id: 'cpap-dynamo-gsi',
      prompt: 'In DynamoDB, which reads are always eventually consistent?',
      options: ['GSI and stream reads', 'Reads with ConsistentRead=true', 'Table reads', 'LSI reads'],
      answer: 'GSI and stream reads',
      explanation: 'ConsistentRead=true works on table and LSI reads only.',
      stepId: 'dynamodb',
    },
    {
      id: 'cpap-mrec',
      prompt: 'DynamoDB global tables in MREC mode: what resolves concurrent writes, and what’s the cost?',
      options: [
        'A quorum across Regions, which adds latency',
        'Last-writer-wins, which can silently lose one of them',
        'The write is refused in every Region but one',
        'Version vectors returned to the app',
      ],
      answer: 'Last-writer-wins, which can silently lose one of them',
      explanation: 'Every Region keeps taking writes and replicates asynchronously, so MREC is AP.',
      stepId: 'dynamodb',
    },
    {
      id: 'cpap-rds',
      prompt: 'With Aurora read replicas, where should read-your-writes traffic go?',
      options: ['The writer endpoint', 'A cache', 'Any replica', 'The reader endpoint'],
      answer: 'The writer endpoint',
      explanation: 'Replicas lag asynchronously, so only the writer is guaranteed to have the user’s write.',
      stepId: 'cassandra-rds',
    },
    {
      id: 'cpap-quorum',
      prompt: 'Which condition guarantees every read overlaps the latest write?',
      options: ['R + W = N', 'R > W', 'R + W > N', 'W = 1'],
      answer: 'R + W > N',
      explanation: 'Then any read quorum shares at least one replica with any write quorum.',
      stepId: 'quorum-overlap',
    },
    {
      id: 'cpap-one-one',
      prompt: 'Cassandra, N = 3, writing at ONE and reading at ONE. Can a read miss a write that just succeeded?',
      options: [
        'Yes: R + W = 2 isn’t greater than 3. Use QUORUM for both',
        'Only if a node has crashed',
        'No: ONE means one copy, so there’s nothing to miss',
        'No: Cassandra is always consistent',
      ],
      answer: 'Yes: R + W = 2 isn’t greater than 3. Use QUORUM for both',
      explanation: 'Or write at ALL and read at ONE. Either way you pay in latency and availability.',
      stepId: 'one-one',
    },
  ],
}
