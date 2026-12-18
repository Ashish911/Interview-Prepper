import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 21 — File sync.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const laptop = (holds?: string): FlowNode => ({ id: 'laptop', name: 'Laptop', sub: 'chunker', holds, tone: 'violet' })
const blocks = (holds: string): FlowNode => ({ id: 'blocks', name: 'Blocks', sub: 'by hash', holds, tone: 'green' })
const meta = (holds: string): FlowNode => ({ id: 'meta', name: 'Metadata', sub: 'journal', holds, tone: 'blue' })
const notify: FlowNode = { id: 'notify', name: 'Notify', tone: 'orange' }
const phone = (holds?: string, tone: FlowNode['tone'] = 'violet'): FlowNode => ({ id: 'phone', name: 'Phone', holds, tone })

const frames: Record<string, FlowFrame> = {
  upload: {
    title: 'Upload only what changed',
    nodes: [laptop('h3 new'), blocks('h1 h2'), meta('rev 18'), notify, phone()],
    arrows: [
      { from: 'laptop', to: 'blocks', label: 'which missing? h3' },
      { from: 'laptop', to: 'meta', label: 'commit, parent 17' },
      { from: 'meta', to: 'notify', label: 'namespace changed' },
      { from: 'notify', to: 'phone', label: 'nudge: pull changes', later: true },
    ],
    caption: 'A small edit uploads one block; the commit lands only if the parent revision still matches.',
  },
  conflict: {
    title: 'Edited offline on two devices',
    nodes: [laptop('rev 17'), meta('rev 18'), phone('copy', 'orange')],
    arrows: [
      { from: 'laptop', to: 'meta', label: 'commit, parent 17: ok' },
      { from: 'phone', to: 'meta', label: 'commit, parent 17' },
      { from: 'meta', to: 'phone', label: '409: conflict', tone: 'rose' },
      { from: 'phone', to: 'phone', label: 'save conflicted copy' },
    ],
    caption: 'Binary files can’t be merged, so keep both and tell the user. Never silently overwrite.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'File sync at scale',
    scale: 'log',
    bars: [
      { id: 'changes', name: 'Changes', value: 4600, label: '4,600/s', tone: 'blue' },
      { id: 'meta', name: 'Version metadata', value: 30, label: '10s of TB', tone: 'violet' },
      { id: 'raw', name: 'Raw storage', value: 5_000_000, label: '5 EB', tone: 'orange' },
    ],
    caption: 'Different units, one shape: blocks to object storage, metadata to a strongly consistent DB.',
  },
})

const compare = compareVisual({
  chunking: {
    title: 'Insert one byte',
    sides: [{ name: 'Fixed 4 MB', holds: 'fixed', tone: 'rose' }, { name: 'Content-defined', holds: 'CDC', tone: 'green' }],
    rows: [
      { id: 'boundaries', label: 'Boundaries', values: ['Every one shifts', 'Most stay put'], win: 1 },
      { id: 'reupload', label: 'Re-uploaded', values: ['Every block', 'A block or two'], win: 1 },
      { id: 'cpu', label: 'Client CPU', values: ['Low', 'Rolling hash: more'], win: 0 },
    ],
    caption: 'Rabin fingerprints or FastCDC: more client CPU for much less bandwidth.',
  },
})

const board = boardVisual({
  'dedup-gc': {
    title: 'Dedup, GC, first sync',
    items: [
      { id: 'dedup', name: 'Dedup', detail: 'Free with content addressing', tone: 'green' },
      { id: 'privacy', name: 'Cross-user dedup', detail: 'Leaks whether a file exists', mark: 'PER USER', tone: 'orange', markTone: 'orange' },
      { id: 'gc', name: 'Garbage collection', detail: 'Grace period + mark-and-sweep', tone: 'violet' },
      { id: 'inuse', name: 'Delete an in-use block', detail: 'Corrupts files', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'first', name: '500,000-file first sync', detail: 'Snapshot, then journal; recent first', tone: 'blue' },
    ],
    caption: 'Content addressing makes dedup free and garbage collection dangerous.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'blocks', name: 'Blocks in S3', detail: 'Dropbox built Magic Pocket at EB scale', tone: 'blue' },
      { id: 'shared', name: 'Folder shared by 10,000', detail: 'Notify lazily; devices pull', tone: 'violet' },
      { id: 'verify', name: 'Verify hashes', detail: 'Keep the old file until the new is whole', tone: 'green' },
      { id: 'size', name: 'Smaller blocks', detail: 'Better dedup, more metadata', tone: 'orange' },
    ],
    caption: 'Mistakes: whole-file uploads, LWW without conflicts, constant polling, bytes in the metadata DB.',
  },
})

export const fileSync: TechnicalTopic = {
  kind: 'technical',
  id: 'file-sync',
  title: 'File Sync',
  summary: 'Content-addressed blocks, a strongly consistent metadata service, a per-namespace journal, and conflict copies.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Upload, update and delete files and folders, synced across devices; offline work; version history and recovery; sharing; conflicts when one file changes on two devices. **Never lose or corrupt data**; efficient bandwidth (big files, small edits); changes reach other devices within seconds to a minute.\n\n100M users × ~50 GB ≈ **5 EB** raw before dedup. 20M DAU × 20 changes ≈ 4,600 changes/s. ~1 KB of metadata per version: tens of TB.',
      callout: { kind: 'key-idea', text: 'Blocks to object storage; metadata to a strongly consistent database, the source of truth.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'model',
      heading: 'Blocks, metadata, journal',
      explanation:
        'A file is metadata plus an **ordered list of block hashes**. Blocks are stored by SHA-256, so identical blocks are stored once, uploads skip blocks the server has, and an edit uploads only changed blocks.\n\nMetadata in a strongly consistent DB **sharded by namespace** (a user or shared folder): path, revision, block list, size, deleted flag. A **per-namespace journal**: every commit appended with a sequence number, so a device asks “what changed since cursor X?” and can resume after being offline.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `POST /api/v1/blocks/check  { "hashes": ["h1","h2","h3"] } → { "missing": ["h3"] }
PUT  /api/v1/blocks/{hash}  ← 4 MB block
POST /api/v1/files/commit
{ "path": "/Projects/plan.docx", "blocks": ["h1","h2","h3"], "parentRevision": 17 }
→ 200 { "revision": 18 }  |  409 conflict
GET  /api/v1/changes?cursor=abc   (long poll)`,
      },
    },
    {
      id: 'upload',
      heading: 'Upload and sync flow',
      explanation:
        '1 The watcher sees `plan.docx` change; the client splits it into blocks and hashes them. 2 It asks which hashes are missing and uploads only those. 3 It commits with `parentRevision`; the metadata service accepts only if the current revision still equals the parent (**optimistic concurrency**), then appends to the journal. 4 Other devices are nudged, fetch changes since their cursor, download missing blocks, and rebuild the file (temp file, then **atomic rename**).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'chunking',
      heading: 'Deep dive: chunking',
      explanation:
        '**Fixed 4 MB blocks** are simple, but inserting one byte at the start shifts every boundary, so every hash changes. **Content-defined chunking** (boundaries from a rolling hash: Rabin fingerprints, FastCDC) keeps most boundaries stable after insertions. More client CPU, much less bandwidth.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'conflict',
      heading: 'Deep dive: conflicts',
      explanation:
        'Laptop and phone both edit `notes.txt` offline from revision 17. The first to sync commits 18; the second’s commit fails (parent 17 ≠ 18). Generic sync can’t merge arbitrary binary files, so save the second as a **conflicted copy** with the device name and date, and tell the user.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dedup-gc',
      heading: 'Dedup, garbage collection, first sync',
      explanation:
        '**Dedup** comes free with content addressing. Cross-user dedup saves huge storage but **leaks privacy**: an attacker can test whether a known file exists by seeing if its upload is skipped. Many services dedup only per user or account.\n\n**GC**: deleted versions can leave unreferenced blocks. Track references; delete only after a grace period and a mark-and-sweep pass. Deleting a block still in use **corrupts files**.\n\n**New device with 500,000 files**: start from a namespace snapshot, then follow the journal; download recently used files first.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'S3 for blocks (Dropbox moved to its own Magic Pocket at exabyte scale). Hot shared folders → cache and rate-limit. Interrupted uploads → re-check missing hashes. Folder shared by 10,000 → notify lazily, coalesce, let devices pull. Verify hashes on upload and download; keep the old file until the new one is complete. LAN sync between devices.\n\nSmaller blocks: better dedup and deltas, more metadata. Strong consistency for metadata, eventual for notifications. Conflict copies are crude but safe.\n\n**Common mistakes**: whole-file uploads; LWW without conflicts; constant polling; file bytes in the metadata DB.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-sync-edit',
      prompt: 'A user changes one paragraph in a 2 GB file. What gets uploaded?',
      options: ['Only the blocks whose hashes changed', 'The whole 2 GB file', 'Nothing until midnight', 'A diff of the text'],
      answer: 'Only the blocks whose hashes changed',
      explanation: 'The client asks which hashes are missing and uploads those.',
      stepId: 'upload',
    },
    {
      id: 'di-sync-cdc',
      prompt: 'Why use content-defined chunking over fixed-size blocks?',
      options: [
        'An insertion near the start doesn’t shift every block boundary',
        'It uses less client CPU',
        'Blocks are always 4 MB',
        'It encrypts the data',
      ],
      answer: 'An insertion near the start doesn’t shift every block boundary',
      explanation: 'Rolling-hash boundaries stay stable after insertions.',
      stepId: 'chunking',
    },
    {
      id: 'di-sync-commit',
      prompt: 'When does the metadata service accept a commit?',
      options: [
        'Only if the current revision still equals the commit’s parentRevision',
        'Always; last write wins',
        'Only from the first device ever registered',
        'After a manual review',
      ],
      answer: 'Only if the current revision still equals the commit’s parentRevision',
      explanation: 'Optimistic concurrency; otherwise 409.',
      stepId: 'model',
    },
    {
      id: 'di-sync-conflict',
      prompt: 'Two devices edit the same file offline. What happens when both sync?',
      options: [
        'The second commit fails and is saved as a conflicted copy, and the user is told',
        'The second silently overwrites the first',
        'The files are merged byte by byte',
        'Both edits are lost',
      ],
      answer: 'The second commit fails and is saved as a conflicted copy, and the user is told',
      explanation: 'Arbitrary binary files can’t be merged safely.',
      stepId: 'conflict',
    },
    {
      id: 'di-sync-journal',
      prompt: 'How does a phone that’s been off for a month catch up?',
      options: [
        'It pages through its namespaces’ journals from its last cursor',
        'It re-downloads everything',
        'It waits for push notifications',
        'It can’t',
      ],
      answer: 'It pages through its namespaces’ journals from its last cursor',
      explanation: 'A brand-new device starts from a snapshot instead.',
      stepId: 'model',
    },
    {
      id: 'di-sync-privacy',
      prompt: 'Why can cross-user deduplication be a privacy problem?',
      options: [
        'An attacker can test whether a known file exists by seeing if its upload is skipped',
        'It encrypts files twice',
        'It shares folders automatically',
        'It deletes files',
      ],
      answer: 'An attacker can test whether a known file exists by seeing if its upload is skipped',
      explanation: 'Many services only dedup per user or account.',
      stepId: 'dedup-gc',
    },
    {
      id: 'di-sync-gc',
      prompt: 'How do you safely delete blocks no longer referenced?',
      options: [
        'Track references and delete only after a grace period and a mark-and-sweep pass',
        'Delete a block as soon as one file stops using it',
        'Never delete blocks',
        'Let users delete blocks',
      ],
      answer: 'Track references and delete only after a grace period and a mark-and-sweep pass',
      explanation: 'Deleting a block still in use corrupts files.',
      stepId: 'dedup-gc',
    },
  ],
}
