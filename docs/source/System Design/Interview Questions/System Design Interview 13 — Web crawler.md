# System Design Interview 13 — Web crawler

Dec 18, 2026 · @Ashish Dongol

Source Document for the Web Crawler Topic (System Design → Design Interviews → Web Crawler). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a crawler that fetches billions of web pages for a search engine (or price monitoring, archiving, AI training data). It starts from seed URLs, downloads pages, extracts links, and keeps going, politely, without fetching duplicates, and while revisiting pages that change.

**Functional requirements**

- Crawl from seed URLs; extract and follow links.
- Store page content and metadata for downstream indexing.
- Respect `robots.txt` and per-site politeness limits.
- Detect duplicate URLs and duplicate content.
- Recrawl pages based on how often they change.

**Non-functional requirements:** scalable to billions of pages; polite (never overload a website); robust against traps, malformed HTML and hostile servers; extensible (new content types, parsers).

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Pages per month | 5B | \~2,000 pages/s average |
| Average page size | \~500 KB including assets fetched (HTML only \~100 KB) | \~100 KB × 5B ≈ 500 TB of HTML per month |
| URL frontier | Tens of billions of discovered URLs | Must live on disk, not only memory |
| Hosts | Tens of millions of domains | Per-host queues and politeness state |

**Takeaway:** throughput is limited mostly by politeness and network latency, not CPU. The key designs are the URL frontier (what to fetch next, per host), deduplication, and politeness.

## API and data model

A crawler is mostly an internal pipeline, so its “API” is the contracts between stages: a URL task going in, a fetched document coming out.

```json
// URL task in the frontier
{ "url": "https://example.com/products/42", "host": "example.com", "priority": 0.82,
  "depth": 3, "discoveredFrom": "https://example.com/products", "lastCrawled": "2026-11-02" }

// Crawl result event (to Kafka → indexers)
{ "url": "...", "status": 200, "fetchedAt": "...", "contentHash": "sha256:...",
  "simhash": "0x9f3a...", "s3Key": "crawl/2026/12/18/ab/cd/...", "outLinks": 143, "lang": "en" }
```

| Data | Store | Notes |
| --- | --- | --- |
| URL frontier | Per-host queues on disk-backed storage (Kafka partitions, RocksDB, or a DB) + in-memory heads | Priority + politeness scheduling |
| Seen URLs | Bloom filter (fast “probably seen”) + KV store of normalised URL hashes | Billions of entries |
| Page content | S3 / object storage, compressed WARC files | Raw HTML for indexing and reprocessing |
| URL metadata | Wide-column store (Bigtable/Cassandra) | Last crawl time, status, content hash, change frequency |
| Host metadata | KV | `robots.txt` (cached \~24 h), crawl delay, DNS cache, error rates |
| Content fingerprints | KV of SimHash values | Near-duplicate detection |

## High-level architecture

A loop of stages connected by queues: the frontier decides what to fetch next, fetchers download politely, parsers extract content and links, and new links go through deduplication back into the frontier.

```mermaid
flowchart LR
    SEED[Seed URLs] --> FR[URL frontier\npriority queues → per-host queues]
    FR --> FE[Fetchers\nasync HTTP, DNS cache, robots.txt]
    FE --> S3[(Raw pages\nS3 / WARC)]
    FE --> P[Parsers\nextract text + links]
    P --> CD{Content seen?\nhash / SimHash}
    CD -->|new| OUT[(Kafka → indexing)]
    P --> UN[URL normaliser + filters]
    UN --> UD{URL seen?\nBloom filter + KV}
    UD -->|new| FR
    RS[Recrawl scheduler] --> FR
```

**The loop**

1. The frontier hands a fetcher the next URL whose host is allowed to be fetched now.
2. The fetcher resolves DNS (cached), checks `robots.txt` (cached), downloads with timeouts and a size limit, and stores the raw page.
3. The parser extracts text, metadata and links; handles redirects, canonical tags and encodings.
4. Content dedup: identical or near-identical pages are recorded but not re-indexed.
5. Each link is normalised (lowercase host, remove fragments and tracking parameters, resolve relative paths), filtered (allowed domains, file types, depth), and checked against the seen-URL set. New URLs go to the frontier with a priority.
6. The recrawl scheduler re-enqueues known URLs according to their observed change frequency.

## Deep dives

**1. The URL frontier: priority and politeness together.** A common design (from the Mercator crawler) uses two layers:

- **Front queues by priority:** URLs are placed in one of N queues by importance (PageRank-like score, site quality, freshness need).
- **Back queues by host:** each back queue holds URLs for one host. A heap keyed by “next allowed fetch time” per host ensures one host is fetched at most every few seconds (or its `Crawl-delay`).

Fetchers take the host whose time has come, fetch one URL, then push that host’s next time forward. This keeps thousands of hosts busy in parallel without hammering any one of them.

**2. URL deduplication at billions.** A Bloom filter answers “definitely new” or “probably seen” in memory with a small false-positive rate (a few unvisited URLs get skipped, which is acceptable). Back it with a persistent store of URL hashes for exact checks and restarts. Normalise URLs first, or you’ll crawl `?utm_source=` variants forever.

**3. Content deduplication.** Exact duplicates: SHA-256 of the normalised content. Near duplicates (same article with different ads or dates): SimHash or MinHash fingerprints, where similar documents have fingerprints differing in few bits.

**4. Crawler traps and hostile sites.** Infinite calendars, session IDs in URLs, endlessly generated pages. Defences: maximum depth and maximum pages per host, URL length limits, pattern detection for repeating path segments, timeouts and response size caps.

**5. Freshness.** Track how often each page changes; recrawl news homepages every few minutes and static pages monthly. Use conditional requests (`If-Modified-Since`, `ETag`) to save bandwidth, and sitemaps to discover changes.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Distributing work | Partition the frontier by hash of host, so one worker group owns each host and politeness stays local |
| Fetch throughput | Async I/O (thousands of concurrent connections per fetcher); latency-bound, not CPU-bound |
| DNS bottleneck | Local caching resolvers; DNS lookups are often a surprising bottleneck |
| Worker crash | Frontier is durable; unacknowledged URLs are re-issued; fetching is idempotent |
| JavaScript-heavy sites | A separate, expensive headless-browser tier (Playwright / Chromium) only for pages that need it |
| Storage | Compressed WARC files on S3; content-addressed to avoid storing duplicates |
| Bad behaviour | Identify the bot clearly in the User-Agent with a contact URL; back off on 429/503; honour `robots.txt` |
| Geographic spread | Fetchers in several regions closer to target servers |

**Trade-offs to state:** breadth-first discovers many sites but slowly refreshes important ones, so prioritise; Bloom filters trade a tiny miss rate for huge memory savings; aggressive crawling gets you blocked, while politeness caps throughput per host, so you scale by crawling more hosts in parallel.

## Interview tips and follow-ups

The frontier with per-host politeness queues is the centrepiece. Pair it with URL normalisation plus Bloom-filter dedup, and trap defences. Mention that throughput comes from crawling many hosts concurrently, not from hitting one host harder.

**Likely follow-ups**

- [ ] How do you make sure you never send more than one request per second to any site?
- [ ] How do you know you’ve already seen a URL among 20 billion?
- [ ] Two different URLs return the same page. How do you detect it?
- [ ] How do you avoid getting stuck in an infinite calendar?
- [ ] How do you decide when to recrawl a page?
- [ ] How would you crawl single-page apps that render content with JavaScript?

**Common mistakes:** one global FIFO queue (no politeness); keeping every seen URL in a hash set in memory; ignoring `robots.txt`; no limits on depth and page size.

**Related docs:** Interview 9 (Search autocomplete), Masterclass 3 (Message queues), Masterclass 12 (Batch and stream processing).
