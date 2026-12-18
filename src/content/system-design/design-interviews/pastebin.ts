import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 3 — Pastebin.md, its Source Document (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'User', tone: 'violet' }
const api: FlowNode = { id: 'api', name: 'Paste API', sub: 'stateless', tone: 'blue' }
const meta = (holds?: string): FlowNode => ({ id: 'meta', name: 'Metadata', sub: 'DynamoDB', holds, tone: 'green' })
const s3 = (holds?: string): FlowNode => ({ id: 's3', name: 'S3', sub: 'content', holds, tone: 'green' })
const cdn: FlowNode = { id: 'cdn', name: 'CDN', tone: 'orange' }

const frames: Record<string, FlowFrame> = {
  create: {
    title: 'Create a paste',
    nodes: [user, api, s3('gzip'), meta('row')],
    arrows: [
      { from: 'user', to: 'api', label: 'POST content' },
      { from: 'api', to: 's3', label: 'PUT compressed object' },
      { from: 'api', to: 'meta', label: 'write metadata row' },
      { from: 'api', to: 'user', label: '201 + short URL', tone: 'green' },
    ],
    caption: 'Content to object storage first, then a small metadata row pointing at it.',
  },
  read: {
    title: 'Read a paste',
    nodes: [user, cdn, api, meta(), s3()],
    arrows: [
      { from: 'user', to: 'cdn', label: 'GET /Xk9aP2Lm' },
      { from: 'cdn', to: 'api', label: 'miss' },
      { from: 'api', to: 'meta', label: 'expired? allowed?' },
      { from: 'api', to: 's3', label: 'fetch content' },
    ],
    caption: 'Public content never changes, so the CDN caches it with a long TTL.',
  },
  burn: {
    title: 'Burn after reading',
    nodes: [{ id: 'r1', name: 'Reader 1', tone: 'violet' }, meta('burned'), { id: 'r2', name: 'Reader 2', tone: 'violet' }],
    arrows: [
      { from: 'r1', to: 'meta', label: 'set burned if not burned' },
      { from: 'r2', to: 'meta', label: 'set burned if not burned' },
      { from: 'meta', to: 'r1', label: 'won: content', tone: 'green' },
      { from: 'meta', to: 'r2', label: 'lost: gone', tone: 'rose' },
    ],
    caption: 'An atomic conditional update means exactly one request wins the content.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Stored per day',
    bars: [
      { id: 'content', name: 'Content', value: 50, label: '50 GB', tone: 'blue' },
      { id: 'metadata', name: 'Metadata', value: 1, label: '1 GB', tone: 'green' },
    ],
    caption: '5M pastes a day, ~18 TB of content a year: content to object storage, metadata to a database.',
  },
})

const compare = compareVisual({
  api: {
    title: 'Split the data',
    sides: [{ name: 'Metadata', holds: 'row', tone: 'green' }, { name: 'Content', holds: 'S3', tone: 'blue' }],
    rows: [
      { id: 'size', label: 'Size', values: ['Small, queried', 'Large, read whole'] },
      { id: 'change', label: 'Changes', values: ['Mutable', 'Immutable'] },
      { id: 'where', label: 'Lives in', values: ['A database row', 'One S3 object, zipped'] },
      { id: 'upload', label: 'Upload path', values: ['Through the API', 'Pre-signed S3 URL'] },
    ],
    caption: 'Same split for images, video and uploads. Tiny pastes under ~1 KB can live inline in the row.',
  },
})

const board = boardVisual({
  expiry: {
    title: 'Expiry',
    items: [
      { id: 'ttl', name: 'DynamoDB TTL', detail: 'Deletes within a day or two', tone: 'blue' },
      { id: 'lifecycle', name: 'S3 lifecycle rules', detail: 'By prefix: ttl-1d/', tone: 'blue' },
      { id: 'worker', name: 'A worker', detail: 'On a time-ordered expires_at index', tone: 'violet' },
      { id: 'read', name: 'Check at read time', detail: 'Physical deletion can lag', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
    ],
    caption: 'Never scan the table. Public pastes cache at the CDN; private ones use short-lived pre-signed URLs.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'tiering', name: 'Old pastes', detail: 'S3 Infrequent Access, Intelligent-Tiering', tone: 'blue' },
      { id: 'dedup', name: 'Dedup by hash', detail: 'Complicates deletes; leaks existence', mark: 'USUALLY NO', tone: 'orange', markTone: 'orange' },
      { id: 'consistency', name: 'S3 read-after-write', detail: 'Strong: readable right after upload', tone: 'green' },
      { id: 'region', name: 'Region outage', detail: 'Cross-region replication + global tables', tone: 'violet' },
    ],
    caption: 'Like the URL shortener, plus large payloads, expiry and access control on reads.',
  },
})

export const pastebin: TechnicalTopic = {
  kind: 'technical',
  id: 'pastebin',
  title: 'Pastebin',
  summary: 'Like a URL shortener, but the payload is large text: metadata in a database, content in object storage.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Create a paste (up to ~10 MB) and get a short URL; view it or download raw text. Optional: expiry, private/unlisted, syntax highlighting, **burn after reading**. Fast, available reads; durable until expiry; ~10:1 read-heavy; unguessable URLs for unlisted pastes.\n\n5M pastes a day ≈ 60 writes/s (600 peak) and 600 reads/s (6,000 peak). At ~10 KB average that’s **50 GB a day, ~18 TB a year** of content, but only ~1 GB a day of metadata.',
      callout: { kind: 'key-idea', text: 'Content goes to object storage, metadata to a database, and reads through a CDN.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API and data model',
      explanation:
        'Split **metadata** (small, queried, mutable) from **content** (large, immutable, read whole). The same split applies to images, video and file uploads.\n\nMetadata row: an 8-character random base62 `id` (~218 trillion combinations), owner, `s3_key`, size, language, visibility, `created_at`, `expires_at`, optional `content_hash`, `burn_after_read`. Content: one compressed S3 object per paste (text compresses ~3–10×). Tiny pastes under ~1 KB can live inline in the row.\n\nFor big pastes, return a **pre-signed S3 upload URL** so megabytes don’t stream through your API.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'create',
      heading: 'Create',
      explanation:
        'Generate a random ID, compress the content, `PUT` it to S3, then write the metadata row. If the metadata write fails, a lifecycle rule or sweeper removes the orphaned object.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read',
      heading: 'Read',
      explanation:
        'Check the CDN; on a miss, fetch metadata (Redis, then DB), check it hasn’t expired and the caller may see it, then fetch the content from S3. Invalidate on delete. Highlight client-side (highlight.js, Prism) so the CDN can cache raw text.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'expiry',
      heading: 'Expiry and visibility',
      explanation:
        'Never scan the table. **DynamoDB TTL** deletes expired items (within a day or two), **S3 lifecycle rules** by prefix (`ttl-1d/`), or a worker on a time-ordered `expires_at` index. **Always enforce expiry at read time**; physical deletion can lag.\n\n**Public**: listed, cached at the CDN. **Unlisted**: anyone with the link, `noindex`. **Private**: owner only, cached privately or not at all, content via short-lived pre-signed URLs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'burn',
      heading: 'Burn after reading, and abuse',
      explanation:
        'It must be served **exactly once**, even with two simultaneous requests: an atomic conditional update (`... WHERE id = ? AND burned = false`, or a DynamoDB condition). Only the winner gets the content; then delete it. Never cache it at the CDN.\n\nPastebins attract leaked credentials and malware configs: rate-limit creation, cap size, scan for secrets, offer reporting and takedown, CAPTCHA for anonymous users.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'S3 and the CDN carry the heavy part. Move old, rarely read pastes to **S3 Infrequent Access** or Intelligent-Tiering. **Dedup** by hash saves space but complicates deletion and leaks whether content exists; often not worth it. S3 has **strong read-after-write consistency**, so a paste is readable right after upload. Region outage: cross-region replication + global tables.\n\nVersus the URL shortener: same ID generation and read-heavy caching, but large payloads, expiry as a core feature, and access control on reads.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-paste-split',
      prompt: 'What is the key storage insight in Pastebin?',
      options: [
        'Metadata in a database, content in object storage',
        'Everything in one Postgres table',
        'Everything in Redis',
        'Content in the CDN only',
      ],
      answer: 'Metadata in a database, content in object storage',
      explanation: '~18 TB a year of content doesn’t belong in a relational database.',
      stepId: 'requirements',
    },
    {
      id: 'di-paste-presigned',
      prompt: 'How should a client upload a very large paste?',
      options: ['Directly to S3 via a pre-signed upload URL', 'Through the API in one request', 'By email', 'In many API calls of 1 KB'],
      answer: 'Directly to S3 via a pre-signed upload URL',
      explanation: 'API servers stay small; size limits go in the signed policy.',
      stepId: 'api',
    },
    {
      id: 'di-paste-orphan',
      prompt: 'The S3 upload succeeded but the metadata write failed. What cleans up?',
      options: ['A lifecycle rule or sweeper removing orphaned objects', 'Nothing; it’s harmless', 'The client', 'A manual monthly job'],
      answer: 'A lifecycle rule or sweeper removing orphaned objects',
      explanation: 'Content is written first, so orphans are possible and expected.',
      stepId: 'create',
    },
    {
      id: 'di-paste-expiry',
      prompt: 'DynamoDB TTL can take a day or two to delete items. How do you avoid serving expired pastes?',
      options: ['Check expires_at on every read', 'Scan the table hourly', 'Lower the TTL', 'Trust the TTL'],
      answer: 'Check expires_at on every read',
      explanation: 'Physical deletion can lag; enforcement must not.',
      stepId: 'expiry',
    },
    {
      id: 'di-paste-private',
      prompt: 'How should private paste content be served?',
      options: ['Auth on read, through short-lived pre-signed URLs, not publicly cached', 'From the public CDN cache', 'Embedded in the HTML for everyone', 'Via a guessable URL'],
      answer: 'Auth on read, through short-lived pre-signed URLs, not publicly cached',
      explanation: 'Cache privately or not at all.',
      stepId: 'expiry',
    },
    {
      id: 'di-paste-burn',
      prompt: 'How do you guarantee a burn-after-reading paste is shown exactly once?',
      options: [
        'An atomic conditional update; only the winning request gets the content',
        'Cache it at the CDN for one second',
        'Delete it before reading',
        'Ask the client to promise',
      ],
      answer: 'An atomic conditional update; only the winning request gets the content',
      explanation: 'UPDATE … WHERE burned = false, or a DynamoDB condition expression.',
      stepId: 'burn',
    },
    {
      id: 'di-paste-dedup',
      prompt: 'Why is content deduplication often not worth it?',
      options: [
        'It complicates deletion and leaks whether content already exists',
        'S3 can’t store duplicates',
        'Hashing is too slow',
        'It increases storage',
      ],
      answer: 'It complicates deletion and leaks whether content already exists',
      explanation: 'Reference counting and a privacy leak, for modest savings.',
      stepId: 'trade-offs',
    },
  ],
}
