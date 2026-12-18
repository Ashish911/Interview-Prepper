# System Design Interview 3 — Pastebin

Dec 17, 2026 · @Ashish Dongol

Source Document for the Pastebin Topic (System Design → Design Interviews → Pastebin). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Pastebin lets users upload a block of text and share it via a short URL. It looks like a URL shortener, but the payload is large text, not a URL. That changes the storage design: metadata goes in a database and content goes in object storage.

**Functional requirements**

- Create a paste (text up to, say, 10 MB), get a short URL.
- View a paste; download raw text.
- Optional: expiry (10 minutes, 1 day, never), private/unlisted pastes, syntax highlighting, “burn after reading”.

**Non-functional requirements:** reads are fast and highly available; pastes are durable until expiry; read-heavy (about 10:1); unguessable URLs for unlisted pastes.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| New pastes | 5M per day | \~60 writes/s avg, \~600/s peak |
| Reads | 10× writes | \~600 reads/s avg, \~6,000/s peak |
| Average size | 10 KB (most are small; a few are MBs) | 50 GB per day, \~18 TB per year |
| Metadata per paste | \~200 bytes | \~1 GB per day, tiny |

**Takeaway:** content volume grows quickly and doesn’t belong in a relational database. Put content in S3, keep a small metadata row, and cache popular pastes at the edge.

## API and data model

Separate metadata (small, queried, mutable) from content (large, immutable, read whole). This split is the key insight and applies to images, video and file uploads too.

```http
POST /api/v1/pastes
{ "content": "...", "language": "java", "expiresIn": "1d", "visibility": "unlisted" }
→ 201 { "id": "Xk9aP2Lm", "url": "https://paste.example/Xk9aP2Lm" }

GET /Xk9aP2Lm          → HTML page with highlighting
GET /raw/Xk9aP2Lm      → text/plain content
DELETE /api/v1/pastes/Xk9aP2Lm
```

For large pastes, avoid streaming megabytes through your API: return a **pre-signed S3 upload URL** and let the client upload directly, then confirm.

**Metadata table** (DynamoDB or Postgres)

| Field | Notes |
| --- | --- |
| `id` (PK) | 8 random base62 chars (\~218 trillion combinations), unguessable |
| `owner_id` | Nullable for anonymous pastes |
| `s3_key` | `pastes/Xk/Xk9aP2Lm` |
| `size_bytes`, `language`, `visibility` |  |
| `created_at`, `expires_at` | TTL index for cleanup |
| `content_hash` | SHA-256, optional dedup |
| `burn_after_read` | Boolean |

**Content** goes to S3 as one object per paste, compressed (text compresses roughly 3–10×). Tiny pastes (under \~1 KB) can be stored inline in the metadata row to save an S3 round trip; mention it as an optimisation.

## High-level architecture

A thin API writes metadata to a database and content to S3. Reads are served from a CDN wherever possible, because public paste content never changes after creation.

```mermaid
flowchart LR
    U[User] --> CDN[CDN\ncaches rendered + raw pastes]
    CDN --> API[Paste service\nstateless]
    API --> MD[(Metadata DB)]
    API --> S3[(S3 content\ncompressed objects)]
    API --> RC[(Redis\nhot metadata)]
    U -.->|large upload via pre-signed URL| S3
    CL[Cleanup job / TTL] --> MD
    CL --> S3
```

**Create:** generate a random ID, compress the content, `PUT` it to S3, then write the metadata row. If the metadata write fails, a lifecycle rule or a sweeper removes orphaned objects.

**Read:** check the CDN; on a miss, fetch metadata (Redis, then DB), check it hasn’t expired and the caller may see it, then fetch the content from S3 and render it. Because public content is immutable, cache it with a long TTL. Invalidate on delete.

**Rendering.** Syntax highlighting can happen client-side (highlight.js, Prism), which keeps servers simple and lets the CDN cache raw text.

## Deep dives

Three areas tend to come up: expiry at scale, private pastes and “burn after reading”, and abuse.

**Expiry.** Don’t scan the whole table. Options:

- DynamoDB TTL deletes expired items automatically (within a day or two, so also check `expires_at` on every read).
- S3 lifecycle rules by prefix, for example store 1-day pastes under `ttl-1d/` and expire that prefix after a day.
- A cleanup worker driven by a time-ordered index of `expires_at`.
- Always enforce expiry at read time; physical deletion can lag behind.

**Visibility**

- *Public:* listed, searchable, cached at the CDN.
- *Unlisted:* anyone with the unguessable link can view it; not indexed (`noindex`).
- *Private:* owner only; requires auth on read, so cache privately or not at all, and serve content through short-lived pre-signed URLs.

**Burn after reading.** Must be served exactly once, even with two simultaneous requests. Use an atomic conditional update (`UPDATE ... SET burned = true WHERE id = ? AND burned = false`, or a DynamoDB condition expression). Only the request that wins gets the content; then delete it. Never cache these at the CDN.

**Abuse.** Pastebins attract leaked credentials, malware configurations and spam. Rate-limit creation per IP and account, cap size, scan content for secrets and known malicious patterns, provide reporting and takedown, and consider CAPTCHA for anonymous users.

## Scaling, failures and trade-offs

The design scales almost for free because S3 and a CDN carry the heavy part. The trade-offs are about cost and consistency at the edges.

| Topic | Choice and trade-off |
| --- | --- |
| Storage cost | \~18 TB/year of compressed content. Move old, rarely read pastes to S3 Infrequent Access or Intelligent-Tiering |
| Deduplication | Hash content and store identical pastes once (reference count in metadata). Saves space, but complicates deletion and leaks whether content already exists; often not worth it |
| Hot pastes | A paste linked from a big forum: the CDN absorbs it; keep metadata in Redis |
| S3 consistency | S3 offers strong read-after-write consistency, so a paste is readable right after upload |
| Region outage | S3 cross-region replication + DynamoDB global tables for read availability; creation can fail over later |
| Big uploads | Pre-signed URLs keep API servers small; enforce size limits in the signed policy |
| Search | Optional: index public pastes in OpenSearch asynchronously via an event |

## Interview tips and follow-ups

The winning move is to say early: “Content goes to object storage, metadata to a database, and reads through a CDN.” Then spend time on expiry, visibility and burn-after-reading, which show careful thinking about edge cases.

**Likely follow-ups**

- [ ] Why not store paste content in Postgres?
- [ ] How do you expire 5 million pastes a day efficiently?
- [ ] Guarantee a burn-after-reading paste is shown exactly once.
- [ ] How do you support 1 GB pastes?
- [ ] Someone pastes leaked AWS keys. What can the platform do?
- [ ] How does this differ from the URL shortener design?

**Comparison with the URL shortener:** same ID generation and read-heavy caching, but large payloads (object storage, pre-signed uploads), expiry as a core feature, and access control on reads.

**Related docs:** Interview 1 (URL shortener), Interview 10 (Unique IDs), Masterclass 1 (Databases).
