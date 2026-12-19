# System Design Masterclass 5 — Real-time updates

Dec 17, 2026 · @Ashish Dongol

Source Document for the Real-Time Updates Module (System Design → Real-Time Updates). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Polling, SSE and WebSockets, Scaling Connections, and Fan-Out and Reliability (with the interview playbook).

## The problem: getting the server to speak first

HTTP was built for the client to ask and the server to answer. Real-time features need the opposite: the server must tell the client the moment something changes. Every real-time technique is a different way around that limitation.

**Where real-time shows up:** chat and messaging, live notifications, collaborative editing (Google Docs, Figma), live dashboards and stock tickers, ride and delivery tracking, multiplayer games, live sports scores, and progress updates for long-running jobs.

**Questions to ask before choosing a technique**

- **Direction:** server → client only (feeds, notifications), or both ways (chat, games)?
- **Latency:** sub-100 ms (games, trading), around a second (chat), or tens of seconds (dashboards)?
- **Scale:** how many *concurrent connections*? This is often the binding constraint, not requests per second.
- **Fan-out:** does one update go to one user, a room of 50, or a million followers?
- **Delivery:** can a missed update be dropped (cursor position), or must it arrive (a chat message)?
- **Clients:** browsers, native mobile, IoT devices, behind corporate proxies?

**The core architectural challenge.** Connections are stateful and long-lived, so they break the stateless-server model. A message for user 42 may be produced on server A while user 42 is connected to server B. Scaling real-time is mostly about solving that routing problem.

## Techniques: polling to WebSockets

Use SSE for server-to-client streams, WebSockets for two-way interaction, and short polling only when updates are rare and latency doesn’t matter. Long polling is a fallback, WebRTC is for peer-to-peer media, and mobile push reaches apps that are closed.

**Short polling.** The client asks every N seconds: `GET /orders/42/status`. Trivial to build and cache, and it works everywhere. Most responses say “no change”, which wastes requests, and latency averages N/2.

**Long polling.** The client asks; the server holds the request open until there’s news or about 30 s pass, then the client immediately asks again. Near real-time over plain HTTP. Each wait ties up a connection, and every message costs a full request cycle.

**Server-Sent Events (SSE).** One long-lived HTTP response streams `text/event-stream` messages from server to client. The browser’s `EventSource` reconnects automatically and resends `Last-Event-ID` so the server can replay what was missed. It works through most proxies and over HTTP/2 multiplexing. It’s one-way only, and text only. Ideal for notifications, feeds, progress bars and streaming AI responses.

**WebSockets.** An HTTP request upgrades to a persistent, full-duplex TCP connection (`101 Switching Protocols`). Either side can send binary or text frames at any time with very little overhead. It’s the default for chat, games and collaboration. You build reconnection, heartbeats (ping/pong) and message replay yourself, or use a library (Socket.IO, STOMP over WebSocket in Spring).

**WebRTC.** Peer-to-peer audio, video and data channels between browsers, with servers only for signalling and NAT traversal (STUN/TURN). For calls and screen sharing; large rooms need an SFU media server.

**Mobile and web push.** APNs (iOS) and FCM (Android and web) deliver notifications even when the app is closed. Delivery is best-effort and may be delayed, so treat push as a nudge to open the app and sync, not as the data channel.

|  | Short poll | Long poll | SSE | WebSocket |
| --- | --- | --- | --- | --- |
| Direction | Client pulls | Client pulls | Server → client | Both |
| Latency | Up to the interval | Low | Low | Lowest |
| Server cost | Many wasted requests | One held request per client | One open connection | One open connection |
| Auto-reconnect / resume | N/A | Manual | Built in (`Last-Event-ID`) | Manual |
| Proxy / firewall friendliness | Best | Good | Good | Usually fine; some proxies break it |
| Binary data | Yes | Yes | No | Yes |
| Best for | Rare updates | Legacy fallback | Feeds, notifications, AI streaming | Chat, games, collaboration |

**GraphQL subscriptions and gRPC streaming** are higher-level APIs that usually run over WebSockets and HTTP/2 respectively.

## Scaling connections

Split the system into a thin *connection tier* that only holds sockets and a *backend* that does business logic. Then connect them with a pub/sub layer so any backend can reach any user, whichever gateway server holds their socket.

**Connection tier (gateway) design**

- Use an event-loop server that can hold many idle connections cheaply: Node.js, Go, Netty or Spring WebFlux. A well-tuned server can hold tens to hundreds of thousands of mostly idle connections. Memory per connection and file-descriptor limits are what run out first.
- Keep it stateless apart from the sockets. On connect, authenticate (a JWT in the first message or a query token, since browsers can’t set headers on WebSocket upgrades), then register `userId → gatewayId` in Redis.
- Send heartbeats every 20–30 s so idle-timeout proxies don’t kill connections and dead clients are detected.

**Routing a message to the right connection**

1. **Pub/sub backplane (most common):** every gateway subscribes to channels (`user:42`, `room:abc`) in Redis Pub/Sub, NATS or Kafka. A backend publishes to the channel; whichever gateway holds the subscriber delivers it. Socket.IO’s Redis adapter and Spring’s STOMP broker relay work this way.
2. **Connection registry:** look up `user:42 → gateway-7` in Redis and send directly to that gateway over an internal API. Lower fan-out cost, but more bookkeeping.

*Diagram: Persist first, then publish: any gateway can reach any user (real-time message routing · two gateways joined by a pub/sub backplane)*

The sender and recipient sit on different gateways; the backplane bridges them, and the store lets a reconnecting client fill any gap.

**Load balancing**

- The load balancer must support WebSocket upgrades and long idle timeouts (AWS ALB supports WebSockets; raise its idle timeout). An NLB works for very large connection counts.
- Sticky sessions are only needed for long polling or Socket.IO’s polling fallback.
- Balance by connection count, not request count. A server that has been up longest accumulates the most connections.

**Deploys and reconnect storms.** Restarting a gateway drops every socket on it, and all those clients reconnect at once. Drain gradually (stop accepting, close connections over a few minutes) and have clients reconnect with exponential backoff plus random jitter.

**Managed options.** AWS API Gateway WebSocket APIs (connection IDs managed for you; backend posts to `@connections`), AWS AppSync (GraphQL subscriptions), Pusher, Ably, Firebase Realtime Database, Supabase Realtime. Good for speed to market; watch per-message cost at scale.

## Fan-out and delivery

The cost of a real-time system is set by fan-out: how many connections one update must reach. One-to-one chat is cheap. A celebrity’s post or a live-match score sent to a million viewers needs a different design.

**Fan-out shapes**

| Shape | Example | Approach |
| --- | --- | --- |
| 1 → 1 | Direct message, order status | Route by user channel or registry |
| 1 → small group | Chat room, shared document | Room channel; every gateway with members subscribes |
| 1 → huge audience | Live score, stock ticker, celebrity post | Tiered fan-out; batch and coalesce; edge or CDN streaming |

**Fan-out on write vs on read (feeds).** *Push* (fan-out on write) copies a new post into each follower’s inbox when it’s created: reads are fast, writes cost O(followers). *Pull* (fan-out on read) assembles the feed when a user opens it: cheap writes, slower reads. Twitter-style systems use a hybrid: push for normal accounts, pull for accounts with millions of followers, merged at read time.

**Taming large fan-out**

- **Coalesce:** send the latest state every 100–500 ms instead of every tick. A price that changes 50 times a second doesn’t need 50 messages.
- **Send deltas, not full state.**
- **Subscribe only to what’s on screen** (the visible map tiles, the open chat).
- **Tier it:** backends publish once per region; gateways fan out locally.
- **Shed politely:** for spectators, drop intermediate updates rather than queueing them up behind a slow socket.

**Presence (who’s online).** Track it with heartbeats and TTL keys in Redis (`presence:42` expires 60 s after the last heartbeat). Broadcasting every presence change to everyone is a classic scaling trap: limit it to friends or the current room, and batch updates.

**Typing indicators, cursors and similar.** Ephemeral, high-frequency and droppable. Never store them; throttle on the client; send fire-and-forget.

## Reliability: never trust the socket

A real-time connection is a fast path, not a source of truth. Persist important messages first, push them second, and let clients catch up from storage whenever the socket drops.

**The persist-then-push pattern (chat)**

1. Client sends a message with a client-generated ID.
2. Server stores it (Cassandra or DynamoDB, partitioned by conversation and ordered by a sequence or time ID), then acknowledges with the server sequence number.
3. Server publishes it to the room channel; gateways push to connected members.
4. Offline members get a mobile push notification.
5. On reconnect, each client sends the last sequence it has (`since=1042`) and fetches the gap over REST.

**Ordering and duplicates.** Assign a per-conversation sequence number on the server. Clients sort by it and dedup on message ID. The client-generated ID makes resends after a timeout idempotent.

**Delivery states.** Sent (server acked) → delivered (recipient device acked) → read (recipient opened). Each is a small event flowing back the other way.

**Client resilience checklist**

- Reconnect with exponential backoff and jitter; cap the delay.
- Resume from the last event ID or sequence.
- Queue outgoing messages locally while offline and resend with the same IDs.
- Detect half-open connections with heartbeats and a timeout.
- Fall back from WebSocket to SSE or long polling if the network blocks upgrades.

**Security.** Authenticate on connect and re-check authorisation when joining each room or channel. Validate and rate-limit inbound messages per connection. Use `wss://` only. Check the `Origin` header to block cross-site WebSocket hijacking. Expire long-lived connections when the token expires.

**Metrics to watch:** concurrent connections per gateway, connect and disconnect rate, message end-to-end latency (p99), send-buffer backlog per socket, reconnect storms after deploys, and fan-out lag on the backplane.

## Interview playbook and cheat sheet

In real-time design questions, lead with the routing problem: “the message is produced on one server, the user is connected to another”. Then show the gateway tier, the pub/sub backplane and the catch-up path.

**Questions to practise**

- [ ] Design WhatsApp or Slack messaging: 1:1, groups, delivery receipts, offline users.
- [ ] Design live location tracking for a food delivery app.
- [ ] Design a live scoreboard pushed to 5M concurrent viewers.
- [ ] SSE or WebSockets for a notifications bell? Justify.
- [ ] A deploy causes 300k clients to reconnect at once. What breaks, and how do you prevent it?
- [ ] How do you show who’s online without broadcasting every change to everyone?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Server → client stream | SSE |
| Two-way, low latency | WebSocket (Socket.IO, STOMP) |
| Rare updates, simplest build | Short polling |
| App closed | APNs / FCM push, then sync on open |
| Route to the right server | Redis/NATS pub/sub backplane, or a connection registry |
| Don’t lose messages | Persist first, push second, sequence numbers, catch-up on reconnect |
| Huge fan-out | Coalesce, deltas, tiered fan-out, hybrid push/pull feeds |
| Reconnect storms | Gradual draining, backoff with jitter |
| Serverless on AWS | API Gateway WebSocket APIs or AppSync subscriptions |
