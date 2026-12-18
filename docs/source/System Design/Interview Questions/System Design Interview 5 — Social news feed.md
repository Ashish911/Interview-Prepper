# System Design Interview 5 — Social news feed

Dec 17, 2026 · @Ashish Dongol

Source Document for the Social News Feed Topic (System Design → Design Interviews → Social News Feed). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

A news feed (Twitter/X home timeline, Facebook, Instagram, LinkedIn) shows each user recent posts from accounts they follow, usually ranked. The central problem is fan-out: one post must appear in many followers’ feeds, and some accounts have tens of millions of followers.

**Functional requirements**

- Create a post (text, images).
- Follow and unfollow users.
- View a home feed of followed accounts’ posts, newest or ranked, with infinite scroll.
- Out of scope unless asked: comments, likes (mention them as counters), ads, search.

**Non-functional requirements:** feed loads in under \~200 ms p99; highly available (stale beats unavailable); new posts appear in feeds within seconds (eventual consistency is fine).

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Daily active users | 200M | — |
| Posts | 1 per user per day on average | \~2,300 posts/s avg, \~10k/s peak |
| Feed reads | 10 per user per day | \~23k reads/s avg, \~100k/s peak |
| Followers | Average 200; celebrities up to 100M | Average fan-out \~460k feed inserts/s |
| Feed cache | 200M users × 500 post IDs × 8 bytes | \~800 GB of IDs in Redis (only active users needed) |

**Takeaway:** reads outnumber writes \~10:1, and fan-out multiplies writes by follower count. Pre-compute feeds for most users, but not for celebrities.

## API and data model

Posts, the follow graph and the feed are three separate data sets with very different access patterns. Store each in what fits it.

```http
POST /api/v1/posts            { "text": "...", "mediaIds": ["m_81"] }
POST /api/v1/users/{id}/follow
DELETE /api/v1/users/{id}/follow
GET  /api/v1/feed?cursor=<opaque>&limit=20
→ { "items": [ {post, author, counts} ], "nextCursor": "..." }
```

Use cursor pagination (the cursor encodes the last post’s time and ID), since new posts constantly shift offsets.

| Data | Store | Key design |
| --- | --- | --- |
| Posts | Cassandra / DynamoDB (write-heavy, by ID) + S3 for media | PK `post_id` (time-sortable Snowflake ID); a per-author index `(author_id, post_id DESC)` |
| Follow graph | Sharded MySQL/Postgres or a graph-friendly KV store | `followers(user_id → follower_id)` and `following(user_id → followee_id)`, both directions stored |
| Home feed (materialised) | Redis sorted set per user, or a wide-column table | `feed:{user_id}` → post IDs scored by time, capped at \~500–1,000 |
| Counters (likes, replies) | Sharded counters in Redis, batched to DB | `post_id → like_count` |
| User profiles | Relational DB + cache | `user_id` |

The feed stores **only post IDs**, not post contents. Hydrate IDs into full posts at read time from a post cache. That keeps feeds small and means an edited or deleted post is fixed in one place.

## High-level architecture

Writing a post triggers asynchronous fan-out into followers’ feed caches. Reading a feed is a fast lookup of pre-computed IDs, merged with celebrity posts fetched on demand, then hydrated and ranked.

```mermaid
flowchart LR
    A[Author] --> PS[Post service]
    PS --> PDB[(Posts DB)]
    PS -->|PostCreated| K[(Kafka)]
    K --> FO[Fan-out workers]
    FO --> G[(Follow graph)]
    FO -->|push post ID| FC[(Feed cache\nRedis sorted sets)]
    R[Reader] --> FS[Feed service]
    FS --> FC
    FS -->|celebrity accounts followed| PDB
    FS --> H[Hydrate: post + user caches]
    H --> RK[Ranking service]
    RK --> R
```

**Write path.** Save the post, publish `PostCreated`, return to the author immediately. Fan-out workers page through the author’s followers and push the post ID into each *active* follower’s feed. Skip followers who haven’t logged in for 30 days; build theirs on demand.

**Read path.** Fetch the top N IDs from `feed:{user}`. Fetch recent posts from any celebrities the user follows (pull). Merge, hydrate from caches, apply ranking, return a page with a cursor.

## Deep dives

**1. Fan-out on write vs on read: the core trade-off**

|  | Push (fan-out on write) | Pull (fan-out on read) | Hybrid |
| --- | --- | --- | --- |
| How | Copy post ID into every follower’s feed at post time | Gather followees’ recent posts at read time | Push for normal accounts, pull for celebrities |
| Read cost | O(1): one cache read | O(followees): many queries + merge | Small merge |
| Write cost | O(followers) | O(1) | Bounded |
| Celebrity with 100M followers | 100M writes per post: too slow and wasteful | Fine | Pulled at read time |
| Inactive users | Wasted work | No waste | Skip inactive in push |

The hybrid is the standard answer. Pick a threshold, for example over 100k followers counts as “celebrity”.

**2. Ranking.** Chronological is simple. Ranked feeds score candidates on recency, relationship strength (how often you interact with the author), engagement predictions and content type. A typical pipeline: candidate generation (a few hundred posts) → lightweight scoring → heavier ML ranking of the top candidates → diversity and policy filters. Mention it; don’t design the ML model unless asked.

**3. Counters (likes, views).** Millions of increments per second on hot posts. Buffer increments in memory or Redis and flush in batches; shard a hot counter into N sub-counters summed on read. Approximate counts are acceptable in the UI.

**4. Media.** Upload images and video directly to S3 with pre-signed URLs, process them asynchronously (thumbnails, transcoding), and serve them from a CDN. Posts reference media IDs.

**5. New follow / unfollow.** On follow, backfill a few recent posts from that account into the feed. On unfollow, filter at read time and clean up lazily.

## Scaling, failures and trade-offs

Feeds are a classic case where availability beats consistency: a feed that’s a few seconds stale is fine; a feed that doesn’t load is not.

| Concern | Approach |
| --- | --- |
| Feed cache size | Only keep feeds for active users; cap each at \~800 IDs; rebuild cold users’ feeds on demand |
| Redis scale | Shard by user ID across a Redis Cluster; replicas per shard; multi-AZ |
| Fan-out backlog | Kafka buffers spikes; autoscale workers on lag; prioritise active users’ feeds first |
| Celebrity posts | Pull model + heavy caching of each celebrity’s recent posts |
| Hot posts | Post cache with replicas; local in-process cache in the feed service |
| Cache loss | Rebuild a feed from the follow graph + recent posts per followee (slow path, rate-limited) |
| Deleted posts | Remove from the post store; hydration skips missing IDs; lazy cleanup of feed entries |
| Global users | Regional read replicas of posts and feeds; writes replicate asynchronously |
| Ranking service down | Fall back to chronological order |

**Consistency trade-off to state.** “I post and don’t see my own post” feels broken, so insert the author’s own post into their feed synchronously (read-your-writes for the author only), while fan-out to others stays asynchronous.

## Interview tips and follow-ups

The interviewer is waiting for the push vs pull discussion and the celebrity problem. Get to it within the first 15 minutes, propose the hybrid, and give the threshold and the reason.

**Likely follow-ups**

- [ ] A celebrity with 80M followers posts. Walk through exactly what happens.
- [ ] How do you keep feed reads under 200 ms?
- [ ] Someone follows a new account. When do that account’s posts appear?
- [ ] How do you show like counts that update quickly without overloading the DB?
- [ ] How would you add ranking without slowing reads?
- [ ] The feed cache cluster loses a shard. What do users see?

**Common mistakes:** pure push with no celebrity handling; storing full post content in every feed; offset pagination; synchronous fan-out on the post request.

**Related docs:** Masterclass 4 (Events and pub/sub), Masterclass 5 (Real-time updates) for live feed updates, Interview 7 (Notifications), Interview 10 (Unique IDs).
