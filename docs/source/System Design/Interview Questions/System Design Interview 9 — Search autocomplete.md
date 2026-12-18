# System Design Interview 9 — Search autocomplete

Dec 17, 2026 · @Ashish Dongol

Source Document for the Search Autocomplete Topic (System Design → Design Interviews → Search Autocomplete). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

As a user types in a search box, show the top 5–10 suggestions for the prefix, ranked by popularity. It must feel instant: suggestions have to arrive before the next keystroke, so the serving path is precomputed lookups, never searching at query time.

**Functional requirements**

- Return the top 10 completions for a prefix, ranked by popularity (and optionally freshness and personalisation).
- Suggestions update as trends change (hours, not weeks).
- Filter offensive or blocked terms.
- Optional: typo tolerance, multiple languages, personal recent searches.

**Non-functional requirements:** p99 under \~50–100 ms end to end; very high availability; read-dominated; suggestions can be minutes to hours stale.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Searches | 5B per day | \~58k searches/s |
| Keystroke requests | \~6 per search (after debouncing) | \~350k requests/s avg, \~1M/s peak |
| Distinct queries tracked | Top 100M queries | Index of prefixes → top-10 lists |
| Index size | Prefixes up to 20 chars, top 10 IDs each | Tens of GB: fits in memory across a cluster |

**Takeaway:** an extreme read rate, a modest dataset and relaxed freshness. Precompute prefix → top-K lists offline, serve them from memory, and cache aggressively at every layer.

## API and data model

The API is a single cacheable GET. The data structure is a trie, or more practically a precomputed map from every prefix to its top-K completions, built offline from search logs.

```http
GET /api/v1/suggest?q=new%20y&locale=en-AU&limit=10
→ 200  Cache-Control: public, max-age=300
{ "q": "new y", "suggestions": ["new york", "new year's eve", "new york times", "new year fireworks sydney"] }
```

**Trie with top-K stored at each node.** A trie maps each prefix to a node. Finding all completions under a node and sorting them at query time is too slow. Instead, store the precomputed top 10 at every node, so a lookup is O(length of prefix).

**Flattened prefix table (easier to shard and cache)**

| Key (prefix) | Value (top 10, with scores) |
| --- | --- |
| `n` | new york 9.1M, netflix 8.7M, news 6.2M, … |
| `ne` | new york, netflix, news, … |
| `new y` | new york, new year’s eve, new york times, … |

Store it in a KV store or in-memory service (Redis, a custom in-memory server, or Elasticsearch’s completion suggester for smaller scale). Limit prefix length (for example 20 characters) and only index queries above a popularity threshold to control size.

**Query log record** (input to the offline job): `query, timestamp, locale, user_id (hashed), result_clicked`.

## High-level architecture

Two separate paths: an offline data path that turns search logs into a prefix index, and an online serving path that answers lookups from memory, behind several layers of cache.

```mermaid
flowchart LR
    subgraph Serving
      B[Browser\ndebounce + local cache] --> CDN[CDN / edge cache\nshort prefixes]
      CDN --> SS[Suggest service\nin-memory prefix index]
    end
    subgraph Data pipeline
      SL[Search logs] --> K[(Kafka)]
      K --> AGG[Aggregation\nSpark hourly / Flink for trends]
      AGG --> BLD[Index builder\nprefix → top-K, filters]
      BLD --> S3[(Index snapshots on S3)]
    end
    S3 -->|load new version, swap| SS
```

**Serving.** The client debounces (sends only after \~100–150 ms without typing) and caches results locally, so backspacing is free. Short prefixes (1–3 characters) are the same for everyone and extremely hot, so the CDN caches them. The suggest service holds the whole index (or its shard) in memory and answers in microseconds.

**Building.** Aggregate query counts over a sliding window (for example the last 7 days, with exponential decay so recent searches count more). Drop rare queries, apply the block list, compute top-K for every prefix, write an immutable versioned snapshot. Servers load the new snapshot and atomically swap it in, so there’s no downtime and easy rollback.

## Deep dives

**1. Ranking score.** Start with frequency over a window. Improve with time decay (`score = Σ count × e^(−age/τ)`), click-through rate on the suggestion, and freshness boosts. Personalisation (your own recent searches, location) is blended in at serve time from a small per-user store, since it can’t be precomputed for every user and prefix.

**2. Trending queries.** A daily batch misses breaking news. Add a streaming path: Flink counts queries in 5-minute windows, detects spikes relative to the baseline, and writes a small “trending overlay” that the suggest service merges with the batch index. This is a Lambda-architecture pattern applied to search.

**3. Sharding the index.** Options:

- **Replicate the whole index on every node** if it fits in memory. Simplest, and best for latency.
- **Shard by prefix range** (a–f, g–m, …). Uneven, because some letters are far more common; split by measured traffic instead.
- **Shard by hash of the prefix.** Even, and each lookup still hits exactly one shard because the full prefix is the key.

**4. Filtering.** Apply block lists (offensive terms, legal takedowns, personal data like phone numbers) when building the index, and keep a hot-reloadable deny list at serve time for urgent removals.

**5. Typos and languages.** Typo tolerance with edit-distance lookups or a spelling-correction step (“did you mean”) on longer prefixes. Separate indexes per locale; normalise case, accents and Unicode.

## Scaling, failures and trade-offs

Because the index is immutable and versioned, the serving tier is simple to scale and very hard to break. Most trade-offs are freshness against cost and complexity.

| Concern | Approach |
| --- | --- |
| 1M requests/s | Client debouncing and caching cut requests sharply; CDN serves short prefixes; stateless replicas serve the rest from memory |
| Hot short prefixes | Edge cached; identical for all users |
| Index rebuild fails | Keep serving the previous version; alert |
| Bad index (offensive suggestion) | Instant rollback to the previous snapshot + serve-time deny list |
| Region failure | Index snapshots replicated; every region serves independently |
| Freshness vs cost | Hourly batch + streaming trending overlay, instead of rebuilding constantly |
| Personalisation vs caching | Personalised results can’t be CDN-cached; merge a small personal list client-side or at the service |

**Latency budget example:** debounce 100 ms (felt as instant), network \~20–40 ms, service lookup under 1 ms. Every layer of caching removes the network round trip entirely.

## Interview tips and follow-ups

Say early that suggestions are precomputed offline and served from memory, with caching at the client, CDN and service. Then discuss ranking, trending and sharding. Avoid designing query-time search over all queries.

**Likely follow-ups**

- [ ] Why store the top-K at every trie node instead of computing it on lookup?
- [ ] How do breaking-news queries show up within minutes?
- [ ] How do you shard the index, and does a lookup ever hit two shards?
- [ ] An offensive suggestion appears. How fast can you remove it?
- [ ] How would you add personalisation without losing CDN caching?
- [ ] How many requests does debouncing save?

**Common mistakes:** querying a database with `LIKE 'prefix%'` per keystroke; no client-side debouncing; rebuilding the index in place instead of versioned swaps; ignoring content filtering.

**Related docs:** Masterclass 12 (Batch and stream processing), Interview 13 (Web crawler), Masterclass 1 (Caching).
