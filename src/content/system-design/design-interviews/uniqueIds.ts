import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 10 — Unique IDs.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const coord = (holds: string): FlowNode => ({ id: 'coord', name: 'Coordinator', sub: 'etcd lease', holds, tone: 'orange' })
const app = (n: number, holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `app${n}`, name: `Instance ${n}`, sub: 'ID library', holds, tone })

const frames: Record<string, FlowFrame> = {
  lease: {
    title: 'Lease a worker ID',
    nodes: [app(1, 'w=17'), coord('17, 18'), app(2, 'w=18')],
    arrows: [
      { from: 'app1', to: 'coord', label: 'claim free ID, TTL' },
      { from: 'app2', to: 'coord', label: 'claim free ID, TTL' },
      { from: 'app1', to: 'app1', label: 'nextId(): local, ~100 ns', tone: 'green' },
      { from: 'app1', to: 'coord', label: 'renew lease', later: true },
    ],
    caption: 'The only shared step is leasing a worker ID at startup; every ID after that is local.',
  },
  'duplicate-worker': {
    title: 'Duplicate worker ID',
    nodes: [app(1, 'w=17', 'rose'), coord('17'), app(2, 'w=17', 'rose')],
    arrows: [
      { from: 'app1', to: 'coord', label: 'renewal fails' },
      { from: 'app1', to: 'app1', label: 'must stop generating', tone: 'rose' },
      { from: 'coord', to: 'app2', label: 'lease 17 reissued' },
    ],
    caption: 'Fencing: a process that can’t renew its lease stops, or two workers mint the same IDs.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  properties: {
    title: 'Which properties?',
    items: [
      { id: 'unique', name: 'Globally unique', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
      { id: 'ordered', name: 'Roughly time-ordered', detail: 'Index locality, cursors', tone: 'blue' },
      { id: 'bits', name: 'Fits in 64 bits', detail: 'Smaller indexes, native BIGINT', tone: 'blue' },
      { id: 'guess', name: 'Not guessable', detail: 'No volume leaks or enumeration', tone: 'violet' },
      { id: 'coord', name: 'No coordination per ID', detail: '1M/s across 1,000 generators', tone: 'orange' },
      { id: 'offline', name: 'Generated offline', detail: 'On mobile clients', tone: 'paper' },
    ],
    caption: 'Once you shard, auto-increment stops working. Ask which of these matter, for 50+ years.',
  },
  options: {
    title: 'The options',
    items: [
      { id: 'auto', name: 'DB auto-increment', mark: 'NO SHARDS', tone: 'rose', markTone: 'rose' },
      { id: 'range', name: 'Range allocation', detail: 'Once per block; gaps on crash', tone: 'orange' },
      { id: 'v4', name: 'UUIDv4', detail: '128-bit random: fragments B-trees', tone: 'orange' },
      { id: 'v7', name: 'UUIDv7, ULID', detail: 'Time prefix, zero coordination', mark: 'NO COORD', tone: 'green', markTone: 'green' },
      { id: 'snowflake', name: 'Snowflake', detail: '64-bit, time-ordered; worker IDs', mark: '64-BIT', tone: 'blue', markTone: 'blue' },
      { id: 'hash', name: 'Content hash', detail: 'Natural dedup', tone: 'violet' },
    ],
    caption: 'Snowflake when 64 bits matter; UUIDv7 when zero coordination matters more.',
  },
  ordering: {
    title: 'Ordering and exposure',
    items: [
      { id: 'rough', name: 'Roughly ordered', detail: 'Per worker; across them within skew', mark: 'FEEDS OK', tone: 'blue', markTone: 'blue' },
      { id: 'ledger', name: 'Strict order', detail: 'Needs one sequencer per scope', tone: 'violet' },
      { id: 'leak', name: 'Reveals time + volume', detail: 'Use random public IDs', tone: 'rose' },
      { id: 'index', name: 'Appends to the index', detail: 'vs v4’s page splits; Postgres uuid', tone: 'green' },
    ],
    caption: 'Hashids-style encoding is obfuscation, not security.',
  },
  'trade-offs': {
    title: 'The decision',
    items: [
      { id: 'snowflake', name: '64-bit, sortable, fast', mark: 'SNOWFLAKE', tone: 'blue', markTone: 'blue' },
      { id: 'v7', name: 'Zero coordination', detail: '128 bits are fine', mark: 'UUIDV7', tone: 'green', markTone: 'green' },
      { id: 'public', name: 'Public, unguessable', detail: 'Maybe alongside an internal ID', mark: 'RANDOM', tone: 'violet', markTone: 'violet' },
      { id: 'small', name: 'One small database', mark: 'AUTO-INC', tone: 'paper' },
    ],
    caption: 'Send 64-bit IDs as strings in JSON: JavaScript loses precision past 2^53.',
  },
})

export const uniqueIds: TechnicalTopic = {
  kind: 'technical',
  id: 'unique-ids',
  title: 'Unique IDs',
  summary: 'Unique IDs once you shard: choosing between Snowflake and UUIDv7, worker IDs, clock skew and public exposure.',
  steps: [
    {
      id: 'properties',
      heading: 'Clarify the properties',
      explanation:
        'Once you shard, auto-increment stops working. Ask which properties matter: **globally unique** (always), **roughly time-ordered** (index locality, newest-first, cursors), **fits in 64 bits** (smaller indexes, native `BIGINT`), **not guessable** (no volume leaks or enumeration), **no coordination per ID**, **generated offline** on mobile clients.\n\nPeak 1M IDs/s across up to 1,000 generators, lasting 50+ years: IDs must be generated **locally**, and timestamp bits must not overflow.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'options',
      heading: 'The options',
      explanation:
        '**DB auto-increment**: breaks once you shard. **Multi-master step** (1, 3, 5… / 2, 4, 6…): hard to add servers. **Ticket server / range allocation** (Flickr): once per block, gaps on crash. **UUIDv4**: 128-bit, random, fragments B-tree indexes. **UUIDv7** (RFC 9562): 128-bit, ms timestamp prefix, no coordination; standard since 2024. **ULID**: similar, sortable 26-character text. **Snowflake**: 64-bit, time-ordered, only worker IDs to coordinate. **Content hash**: natural dedup.',
      callout: { kind: 'key-idea', text: 'Snowflake when 64 bits matter; UUIDv7 when zero coordination matters more.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'snowflake',
      heading: 'Snowflake layout',
      explanation:
        '`1 sign | 41 bits ms since custom epoch | 10 bits worker | 12 bits sequence`. 41 bits of ms ≈ **69 years** from your epoch. 10 bits = **1,024 workers** (often 5 datacentre + 5 machine). 12 bits = **4,096 IDs per ms per worker** ≈ 4M/s.\n\nVariants: Sonyflake (10 ms ticks, 16-bit machine ID), Instagram’s (timestamp + logical shard + sequence in Postgres), MongoDB ObjectId (96-bit).',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `synchronized long nextId() {
  long now = clock.millis() - EPOCH;
  if (now < lastTs) throw new IllegalStateException("clock moved backwards");
  if (now == lastTs) {
    seq = (seq + 1) & 0xFFF;            // 12 bits
    if (seq == 0) now = waitNextMillis(lastTs);  // 4,096 used this ms
  } else seq = 0;
  lastTs = now;
  return (now << 22) | (workerId << 12) | seq;
}`,
      },
    },
    {
      id: 'lease',
      heading: 'Generate locally, lease worker IDs',
      explanation:
        'A library in each process makes `nextId()` a local call (~100 ns). Worker IDs: **lease from a coordinator** (etcd, ZooKeeper or a DynamoDB conditional write, with TTL and renewal; safest with autoscaling), **derive from infrastructure** (a StatefulSet ordinal: `pod-17` → 17), or config per host for a small static fleet.\n\nA dedicated ID service suits many languages but adds a network dependency, so clients fetch IDs in batches.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'duplicate-worker',
      heading: 'Deep dive: clocks and duplicate workers',
      explanation:
        '**Clock moves backwards** (NTP steps it): same timestamp, worker and sequence would duplicate. Wait if it moved back a few ms; alert and remove the node if a lot; run NTP with **slewing**; persist the last timestamp across restarts.\n\n**Duplicate worker IDs** are the most common real-world Snowflake bug. Leases with **fencing** prevent it: hold the lease before generating, and stop if renewal fails.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ordering',
      heading: 'Ordering, exposure, databases',
      explanation:
        'Snowflake IDs are ordered per worker and only **roughly** across workers (within clock skew). Fine for feeds, not for a ledger: strict order needs a single sequencer per scope.\n\nTime-ordered IDs reveal creation time and volume. For public URLs use random IDs, a separate public ID, or encryption (Hashids-style encoding is obfuscation, not security).\n\nRandom UUIDv4 keys cause page splits and poor cache locality; time-ordered IDs append near the end of the index. In Postgres, use the native `uuid` type, not text.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and the decision',
      explanation:
        'Local generation scales linearly with no runtime dependency. Coordinator down → running workers keep their leases; only new instances can’t start. Multi-region → put a region ID in the worker bits. **JavaScript**: 64-bit integers exceed 2^53, so send IDs as strings in JSON.\n\n64-bit, sortable, high throughput → Snowflake. Zero coordination, 128 bits fine → UUIDv7. Public and unguessable → random, maybe alongside an internal ID. One small database → **auto-increment is fine**.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-id-local',
      prompt: 'At 1M IDs per second, where must IDs be generated?',
      options: ['By a single HTTP service per request', 'By the client browser only', 'Locally in each process', 'By one central database sequence'],
      answer: 'Locally in each process',
      explanation: 'A network call per ID would be a bottleneck and a failure point.',
      stepId: 'properties',
    },
    {
      id: 'di-id-uuidv4',
      prompt: 'Why not use UUIDv4 as the primary key everywhere?',
      options: [
        'It needs a coordinator',
        'It isn’t unique',
        'It’s only 32 bits',
        'Random inserts fragment B-tree indexes and hurt cache locality',
      ],
      answer: 'Random inserts fragment B-tree indexes and hurt cache locality',
      explanation: 'Time-ordered IDs append near the end of the index instead.',
      stepId: 'ordering',
    },
    {
      id: 'di-id-41',
      prompt: 'How long do 41 bits of milliseconds last from the chosen epoch?',
      options: ['About 69 years', 'About 1 year', 'About 4 years', 'About 500 years'],
      answer: 'About 69 years',
      explanation: 'So pick a recent custom epoch.',
      stepId: 'snowflake',
    },
    {
      id: 'di-id-seq',
      prompt: 'How many IDs per millisecond can one Snowflake worker generate?',
      options: ['4,096', '65,536', '1,024', '1'],
      answer: '4,096',
      explanation: '12 sequence bits; about 4M IDs a second per worker.',
      stepId: 'snowflake',
    },
    {
      id: 'di-id-k8s',
      prompt: 'How do you assign worker IDs in an autoscaling Kubernetes cluster?',
      options: [
        'Lease them from a coordinator with a TTL and renewal',
        'Hard-code them in the image',
        'Pick a random number',
        'Use the pod’s IP address',
      ],
      answer: 'Lease them from a coordinator with a TTL and renewal',
      explanation: 'Released on shutdown and reclaimed on expiry.',
      stepId: 'lease',
    },
    {
      id: 'di-id-clock',
      prompt: 'The clock moves back by 5 seconds. What should the generator do?',
      options: [
        'Switch to UUIDv4 silently',
        'Keep generating with the older time',
        'Refuse to generate, alert, and take the node out',
        'Reset the sequence to zero',
      ],
      answer: 'Refuse to generate, alert, and take the node out',
      explanation: 'Waiting suits only a few milliseconds; a big jump would risk duplicates.',
      stepId: 'duplicate-worker',
    },
    {
      id: 'di-id-order',
      prompt: 'Can you sort Snowflake IDs from different machines into exact creation order?',
      options: ['Yes, always', 'Only for even IDs', 'No, only roughly, within clock skew', 'Only within a datacentre'],
      answer: 'No, only roughly, within clock skew',
      explanation: 'Strict order needs a single sequencer per scope.',
      stepId: 'ordering',
    },
    {
      id: 'di-id-js',
      prompt: 'How should 64-bit IDs be sent to JavaScript clients?',
      options: ['Base64-encoded only', 'As strings in JSON', 'As floats', 'As numbers'],
      answer: 'As strings in JSON',
      explanation: 'They exceed JavaScript’s safe integer range of 2^53.',
      stepId: 'trade-offs',
    },
  ],
}
