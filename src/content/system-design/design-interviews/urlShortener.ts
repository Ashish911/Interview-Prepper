import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 1 — URL shortener.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const browser: FlowNode = { id: 'browser', name: 'Browser', tone: 'violet' }
const edge = (holds?: string): FlowNode => ({ id: 'edge', name: 'CDN', sub: 'edge', holds, tone: 'orange' })
const svc: FlowNode = { id: 'svc', name: 'Redirect', sub: 'stateless', tone: 'blue' }
const redis = (holds?: string): FlowNode => ({ id: 'redis', name: 'Redis', holds, tone: 'green' })
const db: FlowNode = { id: 'db', name: 'Links DB', tone: 'green' }
const stream: FlowNode = { id: 'stream', name: 'Kafka', sub: 'clicks', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'read-path': {
    title: 'Redirect: cache miss',
    nodes: [browser, edge(), svc, redis('miss'), db],
    arrows: [
      { from: 'browser', to: 'edge', label: 'GET /aZ3kP9q' },
      { from: 'svc', to: 'redis', label: 'code → url? miss' },
      { from: 'svc', to: 'db', label: 'read, fill Redis' },
      { from: 'svc', to: 'browser', label: '302 Location', tone: 'green' },
    ],
    caption: 'Edge cache, then Redis, then the database; a miss fills Redis with a TTL.',
  },
  analytics: {
    title: 'Click analytics, off the path',
    nodes: [browser, edge('hot'), svc, redis('url'), stream],
    arrows: [
      { from: 'browser', to: 'svc', label: 'GET /aZ3kP9q' },
      { from: 'svc', to: 'redis', label: 'hit' },
      { from: 'svc', to: 'browser', label: '302', tone: 'green' },
      { from: 'svc', to: 'stream', label: 'click event, async', later: true },
    ],
    caption: 'The click goes to a stream after the reply. If analytics breaks, redirects keep working.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Back of the envelope',
    scale: 'log',
    bars: [
      { id: 'writes', name: 'New links', value: 40, label: '40/s', tone: 'green' },
      { id: 'reads', name: 'Redirects', value: 4000, label: '4,000/s', tone: 'blue' },
      { id: 'peak', name: 'Peak redirects', value: 40000, label: '40k/s', tone: 'orange' },
    ],
    caption: 'Writes are trivial, reads are high-volume and cacheable, ~3 TB in 5 years. 62⁷ ≈ 3.5 trillion codes.',
  },
})

const board = boardVisual({
  scaling: {
    title: 'When parts fail',
    items: [
      { id: 'viral', name: 'Viral code: 100k/s', detail: 'Edge cache short TTL + in-process LRU', tone: 'orange' },
      { id: 'redis', name: 'Redis down', detail: 'Fall through to DB, concurrency-capped', tone: 'rose' },
      { id: 'db', name: 'DB down', detail: 'Cached links work; creation 503s', tone: 'rose' },
      { id: 'analytics', name: 'Analytics down', detail: 'Buffer or drop clicks', tone: 'paper' },
      { id: 'ids', name: 'ID allocator down', detail: 'Servers still hold leased ranges', tone: 'green' },
    ],
    caption: 'Rate-limit creation, scan destinations for phishing, and don’t reuse expired codes for a long time.',
  },
  tips: {
    title: 'Common mistakes',
    items: [
      { id: 'counter', name: 'One auto-increment counter', detail: 'With no plan for its failure', mark: 'MISTAKE', tone: 'rose', markTone: 'rose' },
      { id: 'analytics', name: 'Analytics on the redirect', mark: 'MISTAKE', tone: 'rose', markTone: 'rose' },
      { id: 'invalidate', name: 'No invalidation', detail: 'On delete or expiry', mark: 'MISTAKE', tone: 'rose', markTone: 'rose' },
      { id: 'abuse', name: 'Ignoring abuse', mark: 'MISTAKE', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Most of the score: justifying code generation, and 301 vs 302. Spend the bulk of time there.',
  },
})

export const urlShortener: TechnicalTopic = {
  kind: 'technical',
  id: 'url-shortener',
  title: 'URL Shortener',
  summary: 'A read-heavy key–value problem: unique short codes and very fast, highly available redirects.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Create a short link (optional custom alias and expiry), redirect `https://sho.rt/aZ3kP9q` to the long URL, and basic click analytics. Redirects fast (p99 under ~50 ms at the edge) and **99.99%** available; codes unique, short and hard to guess; links last for years.\n\n100M new links a month is ~40 writes/s (~400 peak). At 100:1 reads, ~4,000 redirects/s (~40,000 peak). ~500 bytes a link over 5 years ≈ **3 TB**. 7 base62 characters give 62⁷ ≈ **3.5 trillion** codes.',
      callout: { kind: 'key-idea', text: 'Writes are trivial, reads are high-volume and cacheable, storage is modest. Optimise the redirect path.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API, 301 vs 302, and data',
      explanation:
        'Two endpoints: `POST /api/v1/links` (with an `Idempotency-Key`) returns the code; `GET /{code}` redirects.\n\n**301** is cached by browsers: cheaper, but you lose analytics and can’t change the target. **302** (or 307) keeps every click flowing through you; most commercial shorteners use it.\n\nOne key–value lookup: `links` keyed by `code`, an index by owner, and click events streamed to an analytics store. Access is always by exact key with no joins, so DynamoDB or Cassandra fit; Postgres with replicas also works at this size.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `GET /aZ3kP9q
→ 302 Found
Location: https://example.com/very/long/path?x=1`,
      },
    },
    {
      id: 'read-path',
      heading: 'Write path and read path',
      explanation:
        '**Write**: validate the URL (scheme, length, Safe Browsing check), get a unique code, write `code → url`, return it. The idempotency key stops retries creating duplicates.\n\n**Read**: edge cache → Redis → database. Popularity is skewed, so most redirects come from cache. Also cache “not found” briefly, so invalid codes don’t hammer the DB.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'analytics',
      heading: 'Analytics off the critical path',
      explanation:
        'The redirect service emits a click event to a stream and returns immediately. Consumers aggregate counts into an analytics store (ClickHouse, Redshift).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'codes',
      heading: 'Deep dive: the short code',
      explanation:
        '**Hash the URL**: stateless, but collisions need retries. **Random code**: unguessable; conditional insert catches rare collisions. **Global counter**: never collides, but guessable and a bottleneck. **Range allocation**: each server leases a block of 1M IDs and encodes locally; no per-request coordination. **Pre-generated key pool**: fast, but another moving part.\n\n**A strong answer**: range allocation, then a reversible scrambler before base62, so codes look random but never collide. Or random codes with `attribute_not_exists(code)`. Custom aliases use the same conditional insert; reserve words like `api` and `admin`.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `String encode(long n) {           // base62
  String a = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  StringBuilder sb = new StringBuilder();
  do { sb.append(a.charAt((int) (n % 62))); n /= 62; } while (n > 0);
  return sb.reverse().toString();
}`,
      },
    },
    {
      id: 'scaling',
      heading: 'Scaling and failures',
      explanation:
        'A viral code can get 100k requests/s: edge caching with a short TTL on the 302 and a small in-process LRU absorb it. Multi-region: DynamoDB global tables, redirects from the nearest region.\n\n**Redis down**: fall through to the DB with a concurrency limit. **DB down**: cached links keep working; creation returns 503. **Analytics down**: buffer or drop clicks. **ID allocator down**: servers still hold leased ranges.\n\nRate-limit creation, scan and re-scan destinations for phishing, and never reuse expired codes for a long time.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tips',
      heading: 'Interview tips',
      explanation:
        '~5 minutes on requirements and numbers, 10 on API and architecture, the bulk on code generation and caching. Most of the score comes from justifying the code-generation choice and **301 vs 302**.\n\n**Common mistakes**: a single auto-increment counter with no plan for its failure; analytics writes on the redirect path; forgetting cache invalidation on delete or expiry; ignoring abuse.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-url-302',
      prompt: 'Why do most commercial shorteners redirect with 302 rather than 301?',
      options: [
        '302 keeps every click flowing through them, for analytics and changeable targets',
        '302 is faster for browsers',
        '301 is deprecated',
        '301 can’t carry a Location header',
      ],
      answer: '302 keeps every click flowing through them, for analytics and changeable targets',
      explanation: 'Browsers cache a 301, so repeat visits never reach you.',
      stepId: 'api',
    },
    {
      id: 'di-url-space',
      prompt: 'How many codes do 7 base62 characters give?',
      options: ['About 3.5 trillion', 'About 3.5 million', 'About 62 million', 'About 7 billion'],
      answer: 'About 3.5 trillion',
      explanation: '62⁷ ≈ 3.5 × 10¹², ample for decades.',
      stepId: 'requirements',
    },
    {
      id: 'di-url-db',
      prompt: 'Why do DynamoDB or Cassandra fit the links table naturally?',
      options: [
        'Access is always by exact key with no joins, and they shard by code for free',
        'They support complex joins',
        'They are cheaper than S3',
        'They need no backups',
      ],
      answer: 'Access is always by exact key with no joins, and they shard by code for free',
      explanation: 'Postgres also works at this size; give the reason either way.',
      stepId: 'api',
    },
    {
      id: 'di-url-negative',
      prompt: 'Why cache “not found” results briefly?',
      options: ['So invalid codes don’t hammer the database', 'To hide deleted links forever', 'To save CDN cost', 'It isn’t useful'],
      answer: 'So invalid codes don’t hammer the database',
      explanation: 'Scanners probing random codes would otherwise all reach the DB.',
      stepId: 'read-path',
    },
    {
      id: 'di-url-analytics',
      prompt: 'Where do click analytics belong?',
      options: ['On a stream, after the redirect returns', 'In the same DB write as the redirect', 'In the browser only', 'Nowhere; skip them'],
      answer: 'On a stream, after the redirect returns',
      explanation: 'If analytics breaks, redirects keep working.',
      stepId: 'analytics',
    },
    {
      id: 'di-url-range',
      prompt: 'How does range allocation avoid per-request coordination?',
      options: [
        'Each server leases a block of IDs and encodes from it locally',
        'Every request asks ZooKeeper for the next ID',
        'It hashes the URL',
        'It retries until no collision',
      ],
      answer: 'Each server leases a block of IDs and encodes from it locally',
      explanation: 'A crash only loses part of a block, leaving harmless gaps.',
      stepId: 'codes',
    },
    {
      id: 'di-url-scramble',
      prompt: 'Sequential codes let competitors count your links. What fixes that while keeping uniqueness?',
      options: [
        'Pass the number through a reversible scrambler before base62',
        'Use a shorter code',
        'Use 301 redirects',
        'Add a timestamp suffix',
      ],
      answer: 'Pass the number through a reversible scrambler before base62',
      explanation: 'Codes look random but are still guaranteed unique.',
      stepId: 'codes',
    },
    {
      id: 'di-url-db-down',
      prompt: 'The links database is down. What still works?',
      options: ['Redirects for cached links; creation fails with 503', 'Nothing', 'Link creation only', 'Analytics only'],
      answer: 'Redirects for cached links; creation fails with 503',
      explanation: 'Layered caching keeps the redirect path alive.',
      stepId: 'scaling',
    },
  ],
}
