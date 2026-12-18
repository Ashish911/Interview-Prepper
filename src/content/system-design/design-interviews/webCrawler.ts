import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 13 — Web crawler.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const frontier = (holds?: string): FlowNode => ({ id: 'frontier', name: 'Frontier', sub: 'per host', holds, tone: 'orange' })
const fetcher: FlowNode = { id: 'fetcher', name: 'Fetcher', sub: 'async', tone: 'blue' }
const parser: FlowNode = { id: 'parser', name: 'Parser', tone: 'blue' }
const seen = (holds: string): FlowNode => ({ id: 'seen', name: 'Seen URLs', sub: 'Bloom + KV', holds, tone: 'green' })
const s3: FlowNode = { id: 's3', name: 'S3', sub: 'WARC', tone: 'green' }
const host = (name: string, holds: string, tone: FlowNode['tone'] = 'paper'): FlowNode => ({ id: name, name, sub: 'host queue', holds, tone })

const frames: Record<string, FlowFrame> = {
  loop: {
    title: 'The crawl loop',
    nodes: [frontier(), fetcher, s3, parser, seen('new?')],
    arrows: [
      { from: 'frontier', to: 'fetcher', label: 'next allowed URL' },
      { from: 'fetcher', to: 's3', label: 'raw page' },
      { from: 'parser', to: 'seen', label: 'normalised links' },
      { from: 'seen', to: 'frontier', label: 'only new URLs', tone: 'green' },
    ],
    caption: 'Fetch politely, store, parse, and feed only never-seen URLs back into the frontier.',
  },
  politeness: {
    title: 'Per-host politeness',
    nodes: [host('a.com', 'now', 'green'), host('b.org', '+2 s'), host('c.net', '+1 s'), fetcher],
    arrows: [
      { from: 'fetcher', to: 'a.com', label: 'its time has come', tone: 'green' },
      { from: 'a.com', to: 'a.com', label: 'push next time forward' },
    ],
    caption: 'A heap of next-allowed times per host: thousands of hosts in parallel, none hammered.',
  },
}

const flow = cacheFlowVisual(frames)

export const webCrawler: TechnicalTopic = {
  kind: 'technical',
  id: 'web-crawler',
  title: 'Web Crawler',
  summary: 'Billions of pages, politely: the frontier with per-host queues, URL and content dedup, traps and recrawls.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Crawl from seeds, extract and follow links, store content for indexing, respect `robots.txt` and per-site limits, detect duplicate URLs and content, and recrawl by change rate. Scalable, **polite** (never overload a site), robust against traps and hostile servers.\n\n5B pages a month ≈ **2,000 pages/s**; ~100 KB of HTML each ≈ 500 TB a month. Tens of billions of discovered URLs (so the frontier lives on disk) across tens of millions of hosts.',
      callout: { kind: 'key-idea', text: 'Throughput is limited by politeness and network latency, not CPU.' },
    },
    {
      id: 'data',
      heading: 'Contracts and storage',
      explanation:
        'Stages exchange a **URL task** (url, host, priority, depth, last crawled) and a **crawl result** (status, content hash, SimHash, S3 key, out-links) sent to Kafka for indexers.\n\nFrontier: per-host queues on disk-backed storage with in-memory heads. Seen URLs: **Bloom filter** plus a KV store of normalised URL hashes. Content: compressed **WARC** files on S3. URL metadata in a wide-column store. Host metadata: `robots.txt` cached ~24 h, crawl delay, DNS cache, error rates.',
    },
    {
      id: 'loop',
      heading: 'The loop',
      explanation:
        '1 The frontier hands out the next URL whose host may be fetched now. 2 The fetcher resolves DNS (cached), checks `robots.txt` (cached), downloads with timeouts and a size cap, stores the page. 3 The parser extracts text and links, handling redirects, canonical tags and encodings. 4 Duplicate content is recorded, not re-indexed. 5 Links are **normalised** (lowercase host, drop fragments and tracking parameters), filtered, and checked against the seen set. 6 A recrawl scheduler re-enqueues known URLs by change frequency.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'politeness',
      heading: 'Deep dive: the frontier',
      explanation:
        'The Mercator design has two layers. **Front queues by priority**: URLs go into one of N queues by importance (a PageRank-like score, site quality, freshness need). **Back queues by host**: one per host, with a heap keyed by **next allowed fetch time**, so a host is fetched at most every few seconds (or its `Crawl-delay`).\n\nFetchers take the host whose time has come, fetch one URL, and push that host’s time forward.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dedup',
      heading: 'Deep dive: dedup at billions',
      explanation:
        '**URLs**: a Bloom filter says “definitely new” or “probably seen” in memory, with a small false-positive rate (a few unvisited URLs skipped, which is acceptable), backed by a persistent store of URL hashes. **Normalise first**, or you’ll crawl `?utm_source=` variants forever.\n\n**Content**: SHA-256 of normalised content for exact duplicates; **SimHash or MinHash** for near duplicates (same article, different ads or dates), where similar pages differ in few bits.',
    },
    {
      id: 'traps',
      heading: 'Traps and freshness',
      explanation:
        '**Traps**: infinite calendars, session IDs in URLs, endlessly generated pages. Cap depth and pages per host, limit URL length, detect repeating path segments, and set timeouts and size caps.\n\n**Freshness**: track how often each page changes; recrawl news homepages every few minutes and static pages monthly. Conditional requests (`If-Modified-Since`, `ETag`) save bandwidth; sitemaps reveal changes.',
    },
    {
      id: 'scaling',
      heading: 'Scaling and trade-offs',
      explanation:
        '**Partition the frontier by hash of host**, so one worker group owns each host and politeness stays local. Async I/O, thousands of connections per fetcher. **DNS** is often a surprising bottleneck: local caching resolvers. Crash → durable frontier re-issues unacked URLs. JavaScript-heavy sites → a separate, expensive headless-browser tier only where needed. Identify the bot in the User-Agent with a contact URL; back off on 429/503.\n\nYou scale by crawling **more hosts in parallel**, never by hitting one host harder.\n\n**Common mistakes**: one global FIFO queue; every seen URL in an in-memory hash set; ignoring `robots.txt`; no depth or size limits.',
    },
  ],
  questions: [
    {
      id: 'di-crawl-limit',
      prompt: 'What mostly limits a crawler’s throughput?',
      options: ['Politeness and network latency', 'CPU', 'Disk space', 'The number of parsers'],
      answer: 'Politeness and network latency',
      explanation: 'So throughput comes from many hosts in parallel.',
      stepId: 'requirements',
    },
    {
      id: 'di-crawl-polite',
      prompt: 'How do you never send more than one request per second to any site?',
      options: [
        'Per-host back queues with a heap of next-allowed fetch times',
        'One global FIFO queue',
        'Sleep one second between all fetches',
        'Ask sites to rate-limit you',
      ],
      answer: 'Per-host back queues with a heap of next-allowed fetch times',
      explanation: 'Front queues by priority feed back queues by host.',
      stepId: 'politeness',
    },
    {
      id: 'di-crawl-bloom',
      prompt: 'What does a Bloom filter trade for its tiny memory footprint?',
      options: [
        'A small false-positive rate: a few new URLs are wrongly treated as seen',
        'False negatives: some seen URLs are refetched forever',
        'It can’t be queried',
        'It needs a GPU',
      ],
      answer: 'A small false-positive rate: a few new URLs are wrongly treated as seen',
      explanation: 'Skipping a few unvisited URLs is acceptable.',
      stepId: 'dedup',
    },
    {
      id: 'di-crawl-normalise',
      prompt: 'Why normalise URLs before checking the seen set?',
      options: [
        'Otherwise tracking-parameter and fragment variants look new forever',
        'To shorten storage keys only',
        'Because robots.txt requires it',
        'To speed up DNS',
      ],
      answer: 'Otherwise tracking-parameter and fragment variants look new forever',
      explanation: 'Lowercase the host, drop fragments and tracking parameters, resolve relative paths.',
      stepId: 'loop',
    },
    {
      id: 'di-crawl-simhash',
      prompt: 'Two URLs serve the same article with different ads. What detects it?',
      options: ['SimHash or MinHash fingerprints', 'SHA-256 of the raw HTML', 'Comparing URLs', 'The Bloom filter'],
      answer: 'SimHash or MinHash fingerprints',
      explanation: 'Similar pages have fingerprints that differ in few bits.',
      stepId: 'dedup',
    },
    {
      id: 'di-crawl-trap',
      prompt: 'How do you avoid getting stuck in an infinite calendar?',
      options: [
        'Cap depth and pages per host, and detect repeating path segments',
        'Crawl faster',
        'Ignore robots.txt',
        'Only crawl home pages',
      ],
      answer: 'Cap depth and pages per host, and detect repeating path segments',
      explanation: 'Plus URL length limits, timeouts and size caps.',
      stepId: 'traps',
    },
    {
      id: 'di-crawl-partition',
      prompt: 'How is the frontier partitioned across workers?',
      options: ['By hash of host, so politeness stays local', 'Randomly per URL', 'By file type', 'By page size'],
      answer: 'By hash of host, so politeness stays local',
      explanation: 'One worker group owns each host.',
      stepId: 'scaling',
    },
    {
      id: 'di-crawl-js',
      prompt: 'How do you crawl single-page apps that render with JavaScript?',
      options: [
        'A separate headless-browser tier, only for pages that need it',
        'Render every page in a browser',
        'Skip them',
        'Parse the JavaScript as HTML',
      ],
      answer: 'A separate headless-browser tier, only for pages that need it',
      explanation: 'It’s expensive, so keep it for pages that need it.',
      stepId: 'scaling',
    },
  ],
}
