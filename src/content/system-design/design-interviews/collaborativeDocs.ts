import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 17 — Collaborative docs.md, its Source Document (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const alice = (holds: string, tone: FlowNode['tone'] = 'violet'): FlowNode => ({ id: 'alice', name: 'Alice', holds, tone })
const bob = (holds: string, tone: FlowNode['tone'] = 'violet'): FlowNode => ({ id: 'bob', name: 'Bob', holds, tone })
const server = (holds: string): FlowNode => ({ id: 'server', name: 'Collab', sub: 'owns d_77', holds, tone: 'blue' })
const log: FlowNode = { id: 'log', name: 'Op log', sub: '+ snapshots', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  divergence: {
    title: 'Naive merge diverges',
    nodes: [alice('bXc'), bob('bcX', 'rose')],
    arrows: [
      { from: 'alice', to: 'bob', label: 'insert X at 2' },
      { from: 'bob', to: 'alice', label: 'delete at 0' },
    ],
    caption: 'From “abc”, both apply the other’s raw op and end up different. Bob needed X at 1.',
  },
  'edit-flow': {
    title: 'One owner per document',
    nodes: [alice('local'), server('rev 4032'), log, bob('synced')],
    arrows: [
      { from: 'alice', to: 'server', label: 'op, baseRev 4031' },
      { from: 'server', to: 'log', label: 'transform, append' },
      { from: 'server', to: 'bob', label: 'broadcast rev 4032' },
      { from: 'server', to: 'alice', label: 'ack', tone: 'green' },
    ],
    caption: 'Alice’s edit applies locally at once; the owner orders, transforms, logs and broadcasts.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  requirements: {
    title: 'What it must do',
    items: [
      { id: 'live', name: 'See edits and cursors', detail: 'Within ~100–300 ms', tone: 'blue' },
      { id: 'converge', name: 'Converge', detail: 'All replicas reach one state', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'lost', name: 'No lost edits', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'local', name: 'Local typing never waits', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'history', name: 'History, comments, offline', tone: 'violet' },
    ],
    caption: '10M documents open, 1–5 editors each: millions of tiny ops, but each document is its own universe.',
  },
  'presence-history': {
    title: 'Presence and history',
    items: [
      { id: 'cursors', name: 'Cursors', detail: '~10/s, never stored, transformed', tone: 'violet' },
      { id: 'history', name: 'History', detail: 'The op log, grouped by session', tone: 'blue' },
      { id: 'restore', name: 'Restore', detail: 'A new forward op, never a rewrite', tone: 'green' },
      { id: 'access', name: 'Access', detail: 'On connect and on every op', tone: 'rose' },
    ],
    caption: 'Viewers can’t send edits; revocation closes the session.',
  },
  scaling: {
    title: 'Scaling and failures',
    items: [
      { id: 'shard', name: 'Shard by doc_id', detail: 'Thousands of docs per server', tone: 'blue' },
      { id: 'crash', name: 'Server crash', detail: 'Lease expires; snapshot + log reload', tone: 'orange' },
      { id: 'allhands', name: '500 at an all-hands', detail: 'Split viewers; cap editors', tone: 'violet' },
      { id: 'big', name: 'Big documents', detail: 'Load by block, like Notion', tone: 'green' },
    ],
    caption: 'Mistakes: last-write-wins, locking paragraphs, waiting on the server, storing presence.',
  },
})

const compare = compareVisual({
  'ot-crdt': {
    title: 'OT vs CRDTs',
    sides: [{ name: 'OT', holds: 'xform', tone: 'blue' }, { name: 'CRDT', holds: 'merge', tone: 'green' }],
    rows: [
      { id: 'how', label: 'How', values: ['Transform vs concurrent ops', 'Unique IDs; merges commute'] },
      { id: 'server', label: 'Central server', values: ['Usually needed', 'Not needed'], win: 1 },
      { id: 'meta', label: 'Metadata', values: ['Low', 'More: IDs, tombstones'], win: 0 },
      { id: 'who', label: 'Used by', values: ['Google Docs', 'Yjs, Automerge apps'] },
    ],
    caption: 'OT for online-first, CRDTs for offline-first. Either way, use a library.',
  },
})

export const collaborativeDocs: TechnicalTopic = {
  kind: 'technical',
  id: 'collaborative-docs',
  title: 'Collaborative Docs',
  summary: 'Merging concurrent edits so every copy converges: OT vs CRDTs, one owner per document, op log and snapshots.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Many people edit one document at once and see each other’s changes and cursors within ~100–300 ms; version history and restore; comments and sharing; offline editing as a bonus. **Convergence** (all replicas reach the same state), no lost edits, and **local typing never waits**.\n\n10M documents open at once, usually 1–5 editors each, ~2 ops a second per typist: millions of small ops/s overall. Op logs grow, so snapshots are needed.',
      callout: { kind: 'key-idea', text: 'Each document is a small, independent universe.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'data',
      heading: 'Protocol and storage',
      explanation:
        'Edits flow over a WebSocket as small operations tagged with the `baseRev` they were based on; the server returns each with its assigned `rev`. Cursors are ephemeral presence messages, never stored.\n\nAn **append-only op log** partitioned by `doc_id` (`(doc_id, rev)` → op), **snapshots** every N ops or minutes, metadata and ACLs in a relational DB, and a `doc_id → server` registry. Loading = latest snapshot + ops after it, then open the socket from that revision.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{ "type": "op", "docId": "d_77", "clientId": "c_9", "clientSeq": 58, "baseRev": 4031,
  "ops": [{ "retain": 120 }, { "insert": "hi" }] }
{ "type": "op", "rev": 4032, "author": "u_12", "ops": [...] }
{ "type": "cursor", "user": "u_12", "anchor": 122, "head": 122 }`,
      },
    },
    {
      id: 'divergence',
      heading: 'Why naive merging fails',
      explanation:
        'The document is “abc”. Alice inserts X at position 2 (“abXc”); at the same moment Bob deletes position 0 (“bc”). Alice applies Bob’s delete: “bXc”. Bob applies Alice’s raw insert at 2: “bcX”. **Diverged.**\n\nBob needed the insert shifted to position 1, because a character before it was deleted. Adjusting for concurrent edits is exactly what OT and CRDTs do.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ot-crdt',
      heading: 'OT vs CRDTs',
      explanation:
        '**OT** transforms an operation against concurrent ones, adjusting positions. Usually needs a central server to order ops; low metadata; transformation functions for rich text are notoriously hard. Google Docs.\n\n**CRDTs** give every character a unique, ordered ID, so merges commute by construction. No central server needed: peer-to-peer and offline; more metadata (IDs, tombstones), though libraries compress it. Figma (CRDT-inspired, server-authoritative), apps on Yjs or Automerge.\n\nEither is acceptable: OT for online-first, CRDTs for offline-first. Use a library (Yjs, Automerge, ShareDB).',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'edit-flow',
      heading: 'Edit flow and routing',
      explanation:
        '1 Apply the edit locally (optimistic). 2 Send it with its `baseRev`. 3 The owner transforms (OT) or merges (CRDT), assigns the next revision, appends to the log, broadcasts. 4 The author gets an ack; others transform their pending edits against it. 5 Snapshot every few hundred ops.\n\nAll editors of a document reach **the same server**: consistent hashing on `doc_id`, or a registry with a **lease** that another server takes over on failure.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'presence-history',
      heading: 'Presence, history, permissions',
      explanation:
        '**Cursors** go through the same server, throttled to ~10 updates a second, never stored, and transformed through ops so they stay in place as text shifts.\n\n**History** is the op log, grouped into sessions by author and time. **Restore** by computing a new forward op that reverts to an old snapshot, never by rewriting history.\n\nCheck access on connect **and on every op** (viewers can’t send edits); close the session on revocation.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scaling',
      heading: 'Scaling and failures',
      explanation:
        'Shard documents across servers by `doc_id`; each holds thousands in memory. Server crash → the lease expires, another server loads snapshot + log, clients resend unacked ops (idempotent by `clientId` + `clientSeq`). **500 people at an all-hands** → separate editors from viewers, batch updates to viewers through a fan-out tier, cap active editors. Big docs → load by block (Notion’s model). Regions → one region per document session.\n\nA single owner caps one document’s throughput (fine: humans type slowly) and needs fast failover.\n\n**Common mistakes**: last-write-wins on the whole doc; locking paragraphs; waiting for the server before showing a keystroke; storing presence.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-docs-converge',
      prompt: 'What is the core problem in a collaborative editor?',
      options: [
        'Merging concurrent edits so all copies converge without losing work',
        'Authentication',
        'Storing large files',
        'Spell checking',
      ],
      answer: 'Merging concurrent edits so all copies converge without losing work',
      explanation: 'Every replica must reach the same state.',
      stepId: 'requirements',
    },
    {
      id: 'di-docs-diverge',
      prompt: 'From “abc”, Alice inserts X at 2 while Bob deletes position 0. Where must Alice’s insert land on Bob’s copy?',
      options: ['Position 0', 'Position 1', 'Position 2', 'Position 3'],
      answer: 'Position 1',
      explanation: 'A character before it was deleted, so its position shifts left.',
      stepId: 'divergence',
    },
    {
      id: 'di-docs-crdt',
      prompt: 'When do CRDTs shine over OT?',
      options: ['Only for spreadsheets', 'When metadata must be minimal', 'Never', 'Offline-first and peer-to-peer editing'],
      answer: 'Offline-first and peer-to-peer editing',
      explanation: 'Merges commute by construction, with no central server needed.',
      stepId: 'ot-crdt',
    },
    {
      id: 'di-docs-local',
      prompt: 'Why apply edits locally before the server responds?',
      options: ['Because OT requires it', 'To skip the server', 'So typing never waits on the network', 'To save bandwidth'],
      answer: 'So typing never waits on the network',
      explanation: 'Optimistic local edits are transformed against others as they arrive.',
      stepId: 'edit-flow',
    },
    {
      id: 'di-docs-owner',
      prompt: 'Why route all editors of a document to one server?',
      options: [
        'To block concurrent editing',
        'Because WebSockets need it',
        'To save memory',
        'One owner serialises its ops and assigns revisions without global coordination',
      ],
      answer: 'One owner serialises its ops and assigns revisions without global coordination',
      explanation: 'Consistent hashing on doc_id, or a registry with leases.',
      stepId: 'edit-flow',
    },
    {
      id: 'di-docs-crash',
      prompt: 'The server holding a document crashes. What happens to in-flight edits?',
      options: [
        'Another server takes the lease and loads snapshot + log; clients resend unacked ops idempotently',
        'Clients overwrite the document',
        'The document is locked for a day',
        'They’re lost',
      ],
      answer: 'Another server takes the lease and loads snapshot + log; clients resend unacked ops idempotently',
      explanation: 'clientId + clientSeq makes resends safe.',
      stepId: 'scaling',
    },
    {
      id: 'di-docs-restore',
      prompt: 'How is an old version restored?',
      options: [
        'By deleting later ops from the log',
        'By editing the snapshot in place',
        'By a new forward op that reverts to the old snapshot',
        'It can’t be',
      ],
      answer: 'By a new forward op that reverts to the old snapshot',
      explanation: 'History is never rewritten.',
      stepId: 'presence-history',
    },
    {
      id: 'di-docs-presence',
      prompt: 'How are live cursors handled?',
      options: [
        'Sent by email',
        'Broadcast via the same server, throttled, never stored, transformed through ops',
        'Stored in the op log',
        'Polled every second from the DB',
      ],
      answer: 'Broadcast via the same server, throttled, never stored, transformed through ops',
      explanation: 'Presence is ephemeral.',
      stepId: 'presence-history',
    },
  ],
}
