# System Design Interview 1 — URL shortener

Dec 17, 2026 · @Ashish Dongol

Source Document for the URL Shortener Topic (System Design → Design Interviews → URL Shortener). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

A URL shortener (like bit.ly) maps a long URL to a short code and redirects anyone who visits the code. It’s a read-heavy key–value problem. The interesting parts are generating unique short codes and serving redirects at very low latency.

**Functional requirements**

- Create a short link for a long URL, optionally with a custom alias and an expiry date.
- Redirect `https://sho.rt/aZ3kP9q` to the long URL.
- Basic click analytics (count, referrer, country) per link.
- Out of scope unless asked: user accounts, editing links, QR codes.

**Non-functional requirements**

- Redirects are fast (p99 under \~50 ms at the edge) and highly available (99.99%); a broken link is very visible.
- Codes are unique, short and hard to guess or enumerate.
- Links last for years.

**Back-of-envelope estimates (state your assumptions)**

| Item | Assumption | Result |
| --- | --- | --- |
| New links | 100M per month | \~40 writes/s average, \~400/s peak |
| Read:write ratio | 100:1 | \~4,000 redirects/s average, \~40,000/s peak |
| Storage per link | \~500 bytes (URL, code, metadata) | 100M × 12 × 5 years × 500 B ≈ 3 TB |
| Code space | 7 characters of base62 | 62⁷ ≈ 3.5 trillion codes, ample for decades |

**Takeaway to say aloud:** writes are trivial, reads are high-volume and cacheable, storage is modest. Optimise the redirect path.

## API and data model

Two endpoints carry the whole product. The data model is a single key–value lookup from code to URL, which is why it scales so easily.

```http
POST /api/v1/links
Authorization: Bearer <token>
Idempotency-Key: 3f1c...
{ "url": "https://example.com/very/long/path?x=1", "alias": "sale26", "expiresAt": "2027-06-30T00:00:00Z" }
→ 201 Created
{ "code": "sale26", "shortUrl": "https://sho.rt/sale26" }

GET /{code}
→ 302 Found
Location: https://example.com/very/long/path?x=1
```

**301 or 302?** A 301 (permanent) is cached by browsers, so repeat visits never reach you: cheaper, but you lose click analytics and can’t change the target. A 302 (or 307) keeps every click flowing through you. Most commercial shorteners use 302 for analytics; mention the trade-off.

**Data model**

| Table | Key | Fields |
| --- | --- | --- |
| `links` | `code` (partition key) | `long_url`, `owner_id`, `created_at`, `expires_at` |
| `links_by_owner` (index) | `owner_id`, `created_at` | `code` |
| `click_events` (stream → analytics store) | — | `code`, `ts`, `referrer`, `country`, `user_agent` |

**Database choice.** Access is always by exact key, and there are no joins, so DynamoDB or Cassandra fit naturally and shard by `code` for free. Postgres also works well at this size (3 TB, 400 writes/s) with a primary key on `code` and read replicas. Either is defensible; give the reason.

## High-level architecture

Split the system into a small write path and a heavily cached read path. Click analytics leave the redirect path asynchronously, so they never slow it down.

```mermaid
flowchart LR
    U[Browser] --> CDN[CDN / edge\ncaches hot redirects]
    CDN --> LB[Load balancer]
    LB --> R[Redirect service\nstateless]
    R --> C[(Redis cache\ncode → url)]
    R -->|cache miss| DB[(Links DB\nDynamoDB / Postgres)]
    R -->|click event, async| K[(Kafka / Kinesis)]
    K --> AN[Analytics consumers] --> OLAP[(ClickHouse / Redshift)]
    API[Create-link API] --> IDG[ID generator\nrange allocator]
    API --> DB
```

**Write path.** Validate the URL (scheme, length, malware/phishing check via Google Safe Browsing), get a unique code, write `code → url`, return it. With an idempotency key, retries don’t create duplicates.

**Read path.** Edge cache → Redis → database. With a skewed popularity distribution, a large share of redirects can be answered from cache. On a miss, read the DB and populate Redis with a TTL. Cache “not found” briefly too, so invalid codes don’t hammer the DB.

**Analytics path.** The redirect service emits a click event to a stream and returns immediately. Consumers aggregate counts and write to an analytics store. If analytics breaks, redirects keep working.

## Deep dive: generating the short code

This is the core of the interview. You need codes that are unique, short and not guessable, generated without a single bottleneck. Compare the options, then pick one.

| Approach | How | Pros | Cons |
| --- | --- | --- | --- |
| Hash the URL | `base62(first 43 bits of SHA-256(url))` | Same URL gives same code; stateless | Collisions must be detected and retried; dedup may not be wanted (different users, different analytics) |
| Random code | 7 random base62 characters | Unguessable, stateless | Check for collisions on insert (conditional write); collision odds rise as space fills |
| Counter + base62 | Global counter 1, 2, 3… encoded | Never collides, shortest codes | Sequential codes are guessable; one counter is a bottleneck and SPOF |
| Range allocation | Each app server leases a block of 1M IDs from a coordinator (DB row, ZooKeeper, DynamoDB atomic counter), then encodes locally | No per-request coordination, never collides | Lost blocks on crash (harmless gaps); still sequential unless shuffled |
| Pre-generated key pool | Background job fills a table of unused random codes; servers claim batches | Fast, unguessable, collision-free at claim time | Another moving part to run |

**A strong answer:** range allocation for uniqueness, then pass the number through a reversible scrambler (for example a format-preserving permutation or a block cipher over the integer) before base62-encoding. Codes look random but are guaranteed unique, with no collision checks. Alternatively, random codes with a conditional insert (`attribute_not_exists(code)`) are simple and fine at this scale: with 3.5 trillion possible codes and a few billion used, collisions are rare and a retry handles them.

**Custom aliases** go through the same conditional insert. Reserve words (`api`, `admin`, `login`) and block offensive aliases.

```java
String encode(long n) {           // base62
  String a = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  StringBuilder sb = new StringBuilder();
  do { sb.append(a.charAt((int) (n % 62))); n /= 62; } while (n > 0);
  return sb.reverse().toString();
}
```

## Scaling, failures and trade-offs

The redirect path must survive almost anything: a database outage, a viral link, a bad deploy. Layered caching and keeping analytics off the critical path do most of the work.

**Scaling**

- **Stateless redirect service** behind a load balancer, autoscaled on CPU and request rate.
- **Hot links:** one viral code can get 100k requests/s. Edge caching (CloudFront with a short TTL on the 302) and a small in-process LRU cache absorb it; Redis replicas spread what’s left.
- **Database:** DynamoDB on-demand scales automatically; for Postgres, add read replicas and later shard by hash of `code`.
- **Multi-region:** replicate links globally (DynamoDB global tables) and serve redirects from the nearest region. Writes can go to a home region, since a short delay before a new link works everywhere is acceptable.

**Failures**

| Failure | Behaviour |
| --- | --- |
| Redis down | Fall through to DB with a concurrency limit; latency rises, service continues |
| DB down | Cached links keep working; creation fails with 503 |
| Analytics stream down | Buffer locally or drop click events; redirects unaffected |
| ID allocator down | Servers still hold leased ranges for a while |

**Abuse and safety.** Rate-limit link creation per user and IP. Scan destination URLs for malware and phishing, and re-scan periodically, since a safe page can turn malicious. Show an interstitial warning page for suspicious links. Have a takedown process.

**Expiry and cleanup.** Use DynamoDB TTL or a nightly job to delete expired links. Don’t reuse codes for a long time, because old links may still be printed or shared.

## Interview tips and follow-ups

Spend about 5 minutes on requirements and numbers, 10 on the API and architecture, and the bulk on code generation and caching. Most of the score comes from justifying the code-generation choice and the 301 vs 302 trade-off.

**Likely follow-ups**

- [ ] How do you avoid two servers generating the same code?
- [ ] Make codes non-sequential so competitors can’t count your links.
- [ ] A link goes viral on a major news site. What happens and what saves you?
- [ ] Same long URL submitted twice: same code or different? Why?
- [ ] How do you serve redirects in under 20 ms worldwide?
- [ ] How do you show a user real-time click counts?
- [ ] How would you detect and block phishing links?

**Common mistakes:** a single auto-increment counter with no plan for its failure; putting analytics writes on the redirect path; forgetting about cache invalidation when a link is deleted or expires; ignoring abuse.

**Related docs:** Databases (caching, sharding), Unique IDs, Rate limiting, URL shortener launch day.
