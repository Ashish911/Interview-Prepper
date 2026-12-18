# System Design Interview 18 — Game leaderboard

Dec 18, 2026 · @Ashish Dongol

Source Document for the Game Leaderboard Topic (System Design → Design Interviews → Game Leaderboard). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a real-time leaderboard for a mobile game with tens of millions of players: show the global top 100, a player’s own rank, and the players around them, updating as scores change. The core data structure is a sorted set; the scaling challenge is computing exact ranks across hundreds of millions of entries.

**Functional requirements**

- Submit a score at the end of a match.
- Global top N (top 100).
- “My rank” and the 10 players above and below me.
- Friends leaderboard; regional leaderboards.
- Daily, weekly and all-time boards; seasons that reset.

**Non-functional requirements:** reads in under \~100 ms; score updates reflected within seconds; scores must be trustworthy (anti-cheat); high read volume at peak (end of events).

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Players | 100M total, 10M daily active | — |
| Score submissions | 10 matches per DAU per day | 100M/day ≈ 1,200/s avg, \~10k/s peak |
| Leaderboard reads | Viewed after most matches | \~5,000–50,000 reads/s |
| Sorted set memory | \~100 bytes per entry | 100M entries ≈ 10 GB in Redis |

**Takeaway:** a Redis sorted set gives O(log N) updates and rank lookups and fits in memory. Most of the interview is about scaling beyond one node, time-windowed boards, ties and cheating.

## API and data model

The game server, not the client, reports scores, after validating the match. Reads come straight from in-memory sorted sets; a durable database keeps the history needed to rebuild them.

```http
POST /internal/v1/scores        (from game servers only, mTLS)
{ "matchId": "m_881", "playerId": "p_42", "score": 18450, "endedAt": "..." }   Idempotency by matchId

GET /api/v1/leaderboards/{board}/top?limit=100
GET /api/v1/leaderboards/{board}/me              → { rank: 48213, score: 18450 }
GET /api/v1/leaderboards/{board}/around-me?n=10
GET /api/v1/leaderboards/{board}/friends
```

`{board}` examples: `global:alltime`, `global:week:2026-W51`, `au:day:2026-12-18`.

**Redis sorted set commands**

```text
ZADD lb:global:week:2026-W51 GT 18450 p_42       # keep the higher score only
ZREVRANK lb:global:week:2026-W51 p_42            # 0-based rank, highest first
ZREVRANGE lb:global:week:2026-W51 0 99 WITHSCORES   # top 100
ZREVRANGE lb:... (rank-10) (rank+10) WITHSCORES  # around me
```

| Data | Store | Notes |
| --- | --- | --- |
| Live boards | Redis sorted sets (replicated) | One key per board per time window, with TTL after the window ends |
| Score history | DynamoDB / Cassandra / Postgres | `(player_id, match_id)` → score; source of truth for rebuilding and audits |
| Player profiles | DB + cache | Names and avatars for display (hydrate the top 100) |
| Finalised boards | DB / S3 snapshot | Frozen results for past seasons and rewards |

## High-level architecture

Scores flow from trusted game servers through a validation step into a durable store and a stream. A leaderboard updater applies each score to every relevant board. The read API serves ranks from Redis and caches the hot top-100 view.

```mermaid
flowchart LR
    GS[Game servers\nauthoritative match results] --> SI[Score ingest API\nvalidate, anti-cheat, dedupe by matchId]
    SI --> DB[(Score history DB)]
    SI --> K[(Kafka: scores)]
    K --> UP[Leaderboard updaters\nZADD to all boards:\nglobal, region, daily, weekly]
    UP --> R[(Redis sorted sets)]
    C[Game clients] --> RA[Leaderboard read API]
    RA --> TC[Top-100 cache\nrefreshed every few s]
    RA --> R
    RA --> PR[(Profiles cache)]
    SCH[Season scheduler] -->|freeze + snapshot + rewards| R
```

**Write path.** A match ends; the game server submits the result. Ingest validates it (plausible score, match actually happened, player in the match), writes it to the history DB, and publishes it. Updaters apply `ZADD ... GT` to the all-time, weekly, daily and regional boards.

**Read path.** The top 100 is identical for everyone, so cache it for a few seconds and serve millions of reads from memory. “My rank” and “around me” are per-player `ZREVRANK` / `ZREVRANGE` calls, each O(log N).

## Deep dives

**1. Why not a SQL query?** `SELECT COUNT(*) FROM scores WHERE score > :mine` scans or walks a large index for every rank request: fine at 10,000 players, too slow at 100M with thousands of requests per second. A sorted set (Redis implements it as a skip list plus hash) gives O(log N) rank and update.

**2. Scaling beyond one Redis node.** A single sorted set must live on one shard, and one board of 100M entries (\~10 GB) fits on one large node with replicas for reads. If you need more:

- **Score-range partitioning:** shard by score bucket (0–10k, 10k–20k, …). Rank = rank within my bucket + total count of all higher buckets (keep per-bucket counts). Top 100 comes from the highest buckets.
- **Approximate ranks for the long tail:** players outside the top 10,000 see “top 12%” computed from a score histogram. Exact rank matters only near the top.
- **Per-region boards** are naturally separate keys on separate shards.

**3. Ties.** Equal scores need a deterministic order, usually “whoever got it first ranks higher”. Encode it in the score: `composite = score × 10^10 + (MAX_TS − timestamp)`, kept within the precision limits of a double, so earlier achievers sort higher.

**4. Time-windowed boards.** Use one key per window (`lb:day:2026-12-18`). Updaters write to all active windows. When a window ends, freeze it: snapshot to durable storage, distribute rewards, then let the key expire. Avoid computing weekly boards by merging dailies at read time.

**5. Friends leaderboard.** Friend lists are small (hundreds), so fetch friends’ scores with `ZMSCORE` and sort them in the application. Don’t maintain a sorted set per user.

**6. Cheating.** Never accept scores from the client directly. Use server-authoritative game logic or replay validation, plausibility checks (score per second limits), anomaly detection, and a way to remove a cheater from all boards (`ZREM`) and rebuild.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Read spikes at event end | Cache top 100 for a few seconds; read replicas; rate-limit refreshes per client |
| Write spikes | Kafka buffers; updaters batch `ZADD`s with pipelining |
| Redis node loss | Replica promotion; rebuild any lost board from the score history DB (replay) |
| Memory growth | TTL on expired window boards; store only player IDs, hydrate names from a profile cache |
| Cheater detected late | Remove from boards, recompute affected windows from history |
| Season reset | New keys per season; old ones frozen and archived, never reset in place |

**Trade-offs to state:** exact ranks for the top and approximate percentiles for the long tail (huge savings, players rarely notice); eventual consistency of a few seconds between match end and leaderboard update; Redis as a derived, rebuildable view with the database as source of truth.

## Interview tips and follow-ups

Name the Redis sorted set in the first five minutes and give the commands. Then spend the time on what makes it interesting: scaling past one node, ties, time windows, friends boards and anti-cheat.

**Likely follow-ups**

- [ ] Why is `COUNT(*) WHERE score > x` too slow?
- [ ] The board has 500M players and won’t fit on one node. What now?
- [ ] Two players have the same score. Who ranks higher, and how do you implement that?
- [ ] How do you run a weekly leaderboard that resets every Monday?
- [ ] How do you show a friends leaderboard efficiently?
- [ ] Redis loses its data. How do you recover?

**Common mistakes:** accepting scores from the client; recomputing ranks with SQL on every request; forgetting ties and time windows; treating Redis as the only copy.

**Related docs:** Masterclass 1 (Databases: caching), Interview 15 (Metrics pipeline), Interview 30 (New Year’s countdown).
