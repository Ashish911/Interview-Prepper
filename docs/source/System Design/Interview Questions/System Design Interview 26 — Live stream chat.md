# System Design Interview 26 — Live stream chat

Dec 18, 2026 · @Ashish Dongol

Source Document for the Live Stream Chat Topic (System Design → Design Interviews → Live Stream Chat). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design the chat beside a live stream (Twitch, YouTube Live, a sports broadcast): hundreds of thousands of viewers in one room, thousands of messages per second during big moments, shown in near real time. Unlike WhatsApp, chat here is ephemeral and best-effort; the challenge is massive fan-out to one room, plus moderation.

**Functional requirements**

- Viewers see recent messages within \~1–2 s; logged-in viewers can send.
- Moderation: banned words, timeouts and bans, slow mode, subscriber-only mode, deleting messages.
- Emotes, badges, pinned messages; optional reactions and donations highlighted.
- Replay of recent messages for viewers who join late (not full history).

**Non-functional requirements:** scale to 1M+ viewers in a single room; sending feels instant; losing an occasional message is acceptable; spam and abuse controlled.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Viewers in the biggest room | 1M concurrent | 1M WebSocket connections across gateways |
| Messages sent | 5,000/s at peak (a goal is scored) | — |
| Naive fan-out | 5,000 msg/s × 1M viewers | 5 billion deliveries/s: impossible to show, pointless to send |
| Human reading rate | A person can read maybe 5–10 messages per second | Sampling is required |

**Takeaway:** at large scale, you don’t deliver every message to everyone. Batch, sample and rate-limit; deliver what a human can actually read.

## API and data model

Viewers hold a WebSocket (or SSE for read-only viewers) to a chat edge. Messages are small JSON frames, batched by the server. Storage is minimal: a short recent buffer per room, plus an archive for moderation and VODs.

```json
// viewer → server
{ "type": "send", "room": "stream_881", "text": "WHAT A GOAL", "clientId": "c-19" }
// server → viewers: batched every ~200 ms
{ "type": "batch", "room": "stream_881", "messages": [
   { "id": "m_1", "user": "ana", "badges": ["sub"], "text": "WHAT A GOAL", "ts": ... }, ... ],
  "dropped": 312 }
// moderation event
{ "type": "delete", "room": "stream_881", "messageIds": ["m_77"] }
```

| Data | Store | Notes |
| --- | --- | --- |
| Recent messages per room | Redis list / stream capped at \~200 | For late joiners |
| Message archive | Kafka → object storage / Cassandra | Moderation review, VOD replay, analytics |
| Room settings | DB + cache | Slow mode, sub-only, blocked terms |
| Bans and timeouts | Redis with TTL + DB | Checked on every send |
| User badges / roles | Cache | Moderator, subscriber, VIP |

## High-level architecture

Messages go through an ingest path (auth, rate limits, moderation), then to a per-room message bus. A tiered fan-out layer sends batches to thousands of edge servers, and each edge pushes one batch to all its local viewers.

```mermaid
flowchart LR
    S[Sender] --> IN[Chat ingest\nauth, rate limit, slow mode]
    IN --> MOD[Moderation\nblocklists, ML spam filter, bans]
    MOD --> RB[(Room bus\nKafka / NATS, partition by room)]
    RB --> AG[Room aggregator\nbatch every 200 ms, sample if busy]
    AG --> RL[Relay tier\nfan out to edges]
    RL --> E1[Edge 1\n~100k viewers]
    RL --> E2[Edge 2]
    RL --> EN[Edge N]
    E1 --> V[Viewers]
    AG --> RC[(Recent buffer\nRedis)]
    RB --> AR[(Archive)]
```

**Why batching and tiers.** Sending 5,000 individual messages per second to each of 1M sockets is wasteful. The aggregator turns them into \~5 batches per second per room; the relay tier fans each batch out to perhaps 10–20 edge servers; each edge writes the same pre-serialised bytes to all its sockets. The work per edge is proportional to its own viewers, not to the global audience.

**Late joiners** receive the last \~100 messages from the recent buffer, then the live stream.

## Deep dives

**1. Sampling under load.** When a room produces more messages than anyone can read, the aggregator keeps a subset per batch window: always keep messages from moderators, the broadcaster, paid highlights and the viewer’s own messages (the sender’s edge echoes them locally); sample the rest randomly or by priority. Report “312 messages hidden” or switch the UI to a faster scroll. Twitch-style apps also let broadcasters enable slow mode (one message per user every N seconds).

**2. Moderation at speed.** Checks must run on the send path in a few milliseconds:

- Ban and timeout lookups in Redis.
- Blocked terms via a precompiled matcher (Aho–Corasick) per room.
- Per-user rate limits (token bucket) and duplicate-message detection.
- ML spam and toxicity scoring asynchronously: if a message is flagged after delivery, send a `delete` event.
- Moderator actions (ban, delete) broadcast as events so all edges remove messages instantly.

**3. Hot room partitioning.** One huge room can’t live on one machine’s network card. The room bus partition handles input (thousands/s, fine); the relay tree handles output. For very large events, shard the room into sub-rooms (shards of \~50k viewers) that each show a sampled view; viewers rarely notice.

**4. Ordering.** Approximate ordering by server receive time is fine. Strict global ordering across shards isn’t worth the cost for ephemeral chat.

**5. Synchronising with the video.** Video playback lags the live event by several seconds (and varies by viewer), so chat can “spoil” the goal. Some platforms delay chat to match each viewer’s playback position using stream timestamps.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| 1M sockets in one room | Many edge servers; relay tree; one serialised batch per edge |
| Burst at a big moment | Aggregator samples; edges drop rather than queue for slow sockets |
| Slow clients | Bounded per-socket send buffer; skip batches for laggards instead of building a backlog |
| Edge crash | Clients reconnect with jitter to another edge and load the recent buffer |
| Spam waves / raids | Slow mode, follower-only or sub-only mode, automatic raid detection |
| Reconnect storm when a stream starts | Admission rate limits; read-only SSE for anonymous viewers is cheaper |
| Archive pipeline lag | Off the critical path; Kafka buffers |

**Trade-offs to state:** delivering everything vs delivering what humans can read (sampling is a feature, not a bug); at-most-once delivery is fine for ephemeral chat, unlike messaging apps; moderation latency vs thoroughness (fast checks inline, deep ML checks async with retroactive deletion).

## Interview tips and follow-ups

Do the fan-out arithmetic early (messages per second × viewers) to show why naive broadcast fails. Then present batching, the relay tree, sampling, and fast inline moderation. Contrast it with private chat: ephemeral, best-effort, and read-dominated.

**Likely follow-ups**

- [ ] 5,000 messages per second, 1M viewers. What does each viewer actually receive?
- [ ] How do moderators delete a message for everyone instantly?
- [ ] How do you stop a bot raid of 10,000 accounts spamming the room?
- [ ] A viewer on a slow phone network can’t keep up. What happens?
- [ ] How is this different from WhatsApp group chat?
- [ ] How do you keep chat from spoiling events for viewers whose video lags?

**Common mistakes:** per-message delivery to every socket; storing every message durably on the hot path; strict ordering guarantees; moderation as an afterthought.

**Related docs:** Interview 6 (Chat messaging), Masterclass 5 (Real-time updates), Interview 11 (Video streaming), Masterclass 7 (Rate limiting).
