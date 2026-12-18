# System Design Interview 6 — Chat messaging

Dec 17, 2026 · @Ashish Dongol

Source Document for the Chat Messaging Topic (System Design → Design Interviews → Chat Messaging). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a chat system like WhatsApp, Messenger or Slack DMs: one-to-one and group messages delivered in real time, stored durably, and synced across a user’s devices. The hard parts are holding millions of live connections, delivering in order exactly once from the user’s point of view, and handling offline users.

**Functional requirements**

- 1:1 and group chats (groups up to, say, 500 members).
- Real-time delivery; offline users get messages when they reconnect, plus a push notification.
- Delivery and read receipts; online/last-seen presence; typing indicators.
- Message history, synced across a user’s devices.
- Optional: media attachments, end-to-end encryption.

**Non-functional requirements:** delivery under \~300 ms when both users are online; no message ever lost once the sender sees “sent”; per-conversation ordering; high availability.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Daily active users | 500M | — |
| Concurrent connections at peak | \~30% online | \~150M WebSocket connections |
| Messages | 40 per user per day | 20B per day ≈ 230k msg/s avg, \~1M/s peak |
| Message size | \~200 bytes + metadata | \~4 TB per day of text |
| Gateways | \~100k connections per server (conservative) | \~1,500 gateway servers |

**Takeaway:** connection count and write throughput dominate. Use a stateful gateway tier, a write-optimised message store, and a pub/sub layer for routing.

## API and data model

Use a WebSocket for live traffic in both directions, and plain REST for history, sync and media. Messages are partitioned by conversation and ordered by a per-conversation sequence number.

**WebSocket frames (JSON or protobuf)**

```json
// client → server
{"type":"send","clientMsgId":"c-7f2a","convId":"g_991","body":"On my way"}
// server → sender (ack)
{"type":"ack","clientMsgId":"c-7f2a","msgId":"01JF...","seq":1043}
// server → recipients
{"type":"message","convId":"g_991","seq":1043,"from":"u_12","body":"On my way","ts":"..."}
// recipient → server
{"type":"delivered","convId":"g_991","upToSeq":1043}
```

**REST:** `GET /conversations?since=...`, `GET /conversations/{id}/messages?afterSeq=1040&limit=50`, `POST /media` (pre-signed upload).

**Data model**

| Table | Store | Key |
| --- | --- | --- |
| `messages` | Cassandra / ScyllaDB / DynamoDB | Partition `conv_id` (+ time bucket for huge chats), clustering `seq` |
| `conversations` / `members` | Relational or KV | `conv_id`; `user_id → [conv_id, last_read_seq]` |
| `user_inbox` (per-user sync cursor) | KV | `user_id` → conversations with unread counts |
| Presence | Redis with TTL | `presence:{user_id}` |
| Connection registry | Redis | `user_id → [gateway_id, device_id]` |

The client-generated `clientMsgId` makes resends idempotent: if the ack is lost and the client resends, the server recognises the ID and returns the same `seq` instead of storing a duplicate.

## High-level architecture

A gateway tier holds the WebSockets. A chat service persists each message first, then routes it to recipients’ gateways through pub/sub. Offline recipients get a push notification and fetch the gap when they reconnect.

```mermaid
flowchart LR
    S[Sender device] <-->|WebSocket| GA[Gateway A]
    GA --> CS[Chat service]
    CS -->|1. assign seq, persist| DB[(Message store\nCassandra)]
    CS -->|2. publish conv / user channels| PS[(Pub/sub\nRedis / NATS / Kafka)]
    PS --> GB[Gateway B]
    GB <-->|WebSocket| R[Recipient device]
    CS -->|recipient offline| PN[Push service\nAPNs / FCM]
    CS --> REG[(Connection registry\n+ presence, Redis)]
    R -.->|on reconnect: GET messages afterSeq| API[History API] --> DB
```

**Send flow**

1. Sender’s gateway forwards the message to the chat service.
2. Chat service checks membership, assigns the next `seq` for the conversation, and writes the message (durable before ack).
3. It acks the sender: the single tick.
4. It publishes to recipients’ channels; gateways holding their sockets push it down.
5. Recipient devices ack “delivered”: the double tick. Read receipts flow the same way.
6. For recipients with no live connection, it sends a push notification.

For groups, publish once to the conversation channel; each gateway that holds a member’s socket delivers it locally (see Masterclass 5 for the backplane).

## Deep dives

**1. Ordering.** Wall-clock timestamps from different devices disagree, so never order by client time. Assign a monotonically increasing `seq` per conversation on the server. Ways to do it: a counter per conversation in Redis (`INCR conv:g_991:seq`), or route all writes for one conversation to one partition owner (Kafka partition by `conv_id`) that assigns sequences. Clients sort by `seq` and detect gaps.

**2. Exactly-once from the user’s point of view.** The network gives at-least-once. Combine:

- Client retries with the same `clientMsgId` → server dedups.
- Server delivers possibly twice → client dedups by `msgId`/`seq`.
- Reconnect sync by `afterSeq` fills any gaps.

**3. Multi-device sync.** Each device has its own connection and its own last-synced `seq` per conversation. Messages a user sends from their phone also go to their laptop. Read state syncs across devices via the `last_read_seq` per user per conversation.

**4. Presence at scale.** Heartbeats update a Redis key with a 60 s TTL. Don’t broadcast every change to everyone: notify only contacts who currently have a chat with this user open, batch changes, and show “last seen” lazily when a chat is opened.

**5. Large groups.** A 10,000-member channel makes per-member delivery expensive. Switch to pull-on-open for big channels: deliver a lightweight “new activity” signal and let clients fetch, as Slack does for large channels.

**6. End-to-end encryption.** With E2EE (the Signal protocol), the server stores and routes only ciphertext. Keys live on devices; the server distributes public pre-keys. Consequences: no server-side search, and multi-device and group encryption need per-device keys. Mention it as a trade-off.

## Scaling, failures and trade-offs

The golden rule: the message store is the source of truth, and the socket is only a fast path. As long as messages are persisted before acknowledgement, any other failure is recovered by resync.

| Failure / concern | Handling |
| --- | --- |
| Gateway crashes | Clients reconnect (backoff + jitter) to another gateway and sync from their last `seq` |
| Pub/sub message lost | Recipient notices a `seq` gap or resyncs on reconnect |
| Message store write fails | No ack to the sender; client retries with the same `clientMsgId` |
| Hot conversation | Time-bucket the partition (`conv_id + month`) so one partition doesn’t grow forever |
| Deploy of gateways | Drain gradually; reconnect storms spread with jitter |
| Region failure | Users reconnect to another region; messages replicated across regions (async, small RPO) |
| Storage growth | \~4 TB/day: tiered storage, compress old partitions, per-product retention policies |
| Push notification delays | Push is best-effort; the app syncs on open regardless |

**Trade-offs to name:** Cassandra-style stores give huge write throughput but no cross-partition transactions, which is fine because a message belongs to one conversation. Server-assigned sequence numbers need a coordinator per conversation, which caps the write rate *per conversation*, not overall.

## Interview tips and follow-ups

Lead with the routing problem (the sender and recipient are on different gateway servers) and the persist-then-push rule. Then cover ordering by server sequence, idempotent resends and offline sync. Those four points carry the interview.

**Likely follow-ups**

- [ ] How do you guarantee messages in a conversation appear in the same order for everyone?
- [ ] The recipient’s phone is off for 3 days. What happens to messages, and how are they delivered?
- [ ] How do read receipts work in a 200-person group?
- [ ] How would you add end-to-end encryption, and what do you lose?
- [ ] How many gateway servers do you need for 150M connections, and how do you deploy them safely?
- [ ] How would you implement message search?

**Common mistakes:** ordering by client timestamps; acknowledging before persisting; relying on push notifications for delivery; broadcasting presence to everyone.

**Related docs:** Masterclass 5 (Real-time updates), Interview 7 (Notifications), Interview 26 (Live stream chat).
