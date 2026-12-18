import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 6 — Chat messaging.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const sender: FlowNode = { id: 'sender', name: 'Sender', tone: 'violet' }
const gwA: FlowNode = { id: 'gwa', name: 'Gateway A', tone: 'orange' }
const chat: FlowNode = { id: 'chat', name: 'Chat svc', tone: 'blue' }
const store = (holds: string): FlowNode => ({ id: 'store', name: 'Messages', sub: 'Cassandra', holds, tone: 'green' })
const pubsub: FlowNode = { id: 'pubsub', name: 'Pub/sub', tone: 'paper' }
const gwB: FlowNode = { id: 'gwb', name: 'Gateway B', tone: 'orange' }
const recipient: FlowNode = { id: 'recipient', name: 'Recipient', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  persist: {
    title: 'Persist, then ack',
    nodes: [sender, gwA, chat, store('#1043')],
    arrows: [
      { from: 'sender', to: 'gwa', label: 'send c-7f2a' },
      { from: 'gwa', to: 'chat', label: 'forward' },
      { from: 'chat', to: 'store', label: 'assign seq, write' },
      { from: 'chat', to: 'sender', label: 'ack seq 1043 ✓', tone: 'green' },
    ],
    caption: 'The single tick only comes after the message is durable.',
  },
  route: {
    title: 'Route to the recipient',
    nodes: [chat, pubsub, gwB, recipient],
    arrows: [
      { from: 'chat', to: 'pubsub', label: 'publish to channel' },
      { from: 'pubsub', to: 'gwb', label: 'holds their socket' },
      { from: 'gwb', to: 'recipient', label: 'message seq 1043' },
      { from: 'recipient', to: 'chat', label: 'delivered ✓✓', tone: 'green' },
    ],
    caption: 'Sender and recipient are on different gateways; pub/sub routes between them.',
  },
  offline: {
    title: 'Offline, then reconnect',
    nodes: [chat, { id: 'push', name: 'Push', sub: 'APNs / FCM', tone: 'paper' }, recipient, store('1040+')],
    arrows: [
      { from: 'chat', to: 'push', label: 'no live socket' },
      { from: 'push', to: 'recipient', label: 'notification' },
      { from: 'recipient', to: 'store', label: 'GET afterSeq=1040', later: true },
    ],
    caption: 'Push is best-effort; on reconnect the app syncs the gap from the store.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: '500M daily users',
    scale: 'log',
    bars: [
      { id: 'gateways', name: 'Gateways', value: 1500, label: '1,500', tone: 'violet' },
      { id: 'msgs', name: 'Messages', value: 230000, label: '230k/s', tone: 'blue' },
      { id: 'sockets', name: 'WebSockets', value: 150_000_000, label: '150M', tone: 'orange' },
    ],
    caption: 'No message lost once “sent” shows; under 300 ms between online users; ~100k sockets per gateway.',
  },
})

const board = boardVisual({
  ordering: {
    title: 'Order and exactly-once',
    items: [
      { id: 'seq', name: 'Server seq per chat', detail: 'INCR conv:g_991:seq; never client time', holds: '1', tone: 'blue' },
      { id: 'client-id', name: 'Retry same clientMsgId', detail: 'The server dedups', holds: '2', tone: 'green' },
      { id: 'dedup', name: 'Client dedups', detail: 'By msgId and seq', holds: '3', tone: 'green' },
      { id: 'sync', name: 'Sync afterSeq', detail: 'On reconnect: fills gaps', holds: '4', tone: 'violet' },
    ],
    caption: 'At-least-once on the wire, exactly-once for the user.',
  },
  more: {
    title: 'Devices, presence, groups',
    items: [
      { id: 'devices', name: 'Multi-device', detail: 'A connection and last seq per device', tone: 'blue' },
      { id: 'presence', name: 'Presence', detail: '60 s TTL keys; only open chats told', tone: 'green' },
      { id: 'groups', name: 'Groups over ~10k', detail: 'Signal activity; clients pull', tone: 'orange' },
      { id: 'e2ee', name: 'E2EE', detail: 'Server routes ciphertext only', tone: 'violet' },
    ],
    caption: 'End-to-end encryption rules out server-side search and needs per-device keys.',
  },
  failures: {
    title: 'Failure → fix',
    items: [
      { id: 'gateway', name: 'Gateway crash', detail: 'Reconnect with jitter, sync from seq', tone: 'blue' },
      { id: 'pubsub', name: 'Lost pub/sub message', detail: 'Gap detected, resync', tone: 'violet' },
      { id: 'store', name: 'Store write fails', detail: 'No ack; client retries', tone: 'orange' },
      { id: 'hot', name: 'Hot conversation', detail: 'Time-bucket the partition', tone: 'orange' },
      { id: 'region', name: 'Region failure', detail: 'Reconnect elsewhere; small RPO', tone: 'rose' },
    ],
    caption: 'Mistakes: client-time ordering, acking before persisting, push as delivery, global presence.',
  },
})

export const chatMessaging: TechnicalTopic = {
  kind: 'technical',
  id: 'chat-messaging',
  title: 'Chat Messaging',
  summary: 'Millions of live connections, persist-then-push, per-conversation ordering, idempotent resends and offline sync.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        '1:1 and group chats (up to ~500), real-time delivery, offline users get messages on reconnect plus a push, delivery and read receipts, presence, typing, history synced across devices. Delivery under ~300 ms when both are online; **no message lost once the sender sees “sent”**; per-conversation ordering.\n\n500M DAU, ~30% online ≈ **150M WebSockets**. 40 messages each a day ≈ 20B/day ≈ 230k msg/s (1M peak), ~4 TB/day of text. At ~100k connections per server, ~1,500 gateways.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'Protocol and data',
      explanation:
        'A **WebSocket** for live traffic both ways; REST for history, sync and media. Messages are partitioned by conversation (`conv_id`, plus a time bucket for huge chats) and ordered by a per-conversation `seq`, in Cassandra, ScyllaDB or DynamoDB. Presence and the connection registry (`user_id → gateway, device`) live in Redis.\n\nThe client-generated `clientMsgId` makes resends **idempotent**: a resend after a lost ack gets the same `seq`, not a duplicate.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{"type":"send","clientMsgId":"c-7f2a","convId":"g_991","body":"On my way"}
{"type":"ack","clientMsgId":"c-7f2a","msgId":"01JF...","seq":1043}
{"type":"message","convId":"g_991","seq":1043,"from":"u_12","body":"On my way"}
{"type":"delivered","convId":"g_991","upToSeq":1043}`,
      },
    },
    {
      id: 'persist',
      heading: 'Send: persist first',
      explanation:
        '1 The sender’s gateway forwards to the chat service. 2 It checks membership, assigns the next `seq`, and writes the message. 3 It acks the sender: **the single tick**.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'The store is the source of truth; the socket is only a fast path.' },
    },
    {
      id: 'route',
      heading: 'Route and deliver',
      explanation:
        '4 Publish to recipients’ channels; the gateways holding their sockets push it down. 5 Devices ack “delivered”: **the double tick**; read receipts flow the same way. For groups, publish once to the conversation channel and each gateway delivers locally.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'offline',
      heading: 'Offline users',
      explanation:
        '6 With no live connection, send a push notification. Push is best-effort; the app syncs on open regardless, fetching everything after its last `seq`.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ordering',
      heading: 'Deep dive: ordering and exactly-once',
      explanation:
        'Device clocks disagree, so **never order by client time**. Assign a monotonically increasing `seq` per conversation on the server: `INCR conv:g_991:seq` in Redis, or one partition owner per conversation (Kafka partitioned by `conv_id`). Clients sort by `seq` and detect gaps.\n\nThe network gives at-least-once. **Exactly-once for the user** = client retries with the same `clientMsgId` (server dedups) + client dedups by `msgId`/`seq` + reconnect sync by `afterSeq` fills gaps.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'more',
      heading: 'Devices, presence, groups, E2EE',
      explanation:
        '**Multi-device**: each device has its own connection and last-synced `seq`; read state syncs via `last_read_seq`. **Presence**: heartbeats refresh a Redis key with a 60 s TTL; notify only contacts with this chat open, batch changes. **Large groups**: past ~10,000 members, send a “new activity” signal and let clients pull, as Slack does. **E2EE** (Signal protocol): the server routes only ciphertext and distributes public pre-keys; no server-side search, and per-device keys for groups.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'failures',
      heading: 'Failures and trade-offs',
      explanation:
        'Gateway crash → clients reconnect with backoff and jitter and sync from their last `seq`. Lost pub/sub message → gap detected or resync. Store write fails → no ack; client retries. Hot conversation → time-bucket the partition. Region failure → reconnect elsewhere; async replication, small RPO.\n\nCassandra-style stores give huge write throughput but no cross-partition transactions, which is fine: a message belongs to one conversation. A sequence coordinator caps the write rate **per conversation**, not overall.\n\n**Common mistakes**: ordering by client timestamps; acking before persisting; relying on push for delivery; broadcasting presence to everyone.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-chat-ack',
      prompt: 'When should the server acknowledge a message to the sender?',
      options: ['After the message is durably stored', 'As soon as it arrives at the gateway', 'After the recipient reads it', 'After the push notification is sent'],
      answer: 'After the message is durably stored',
      explanation: 'Then no message is ever lost once the sender sees “sent”.',
      stepId: 'persist',
    },
    {
      id: 'di-chat-order',
      prompt: 'How do you order messages so everyone sees the same order?',
      options: ['A server-assigned seq per conversation', 'Client timestamps', 'Arrival order at each gateway', 'Alphabetically'],
      answer: 'A server-assigned seq per conversation',
      explanation: 'Device clocks disagree; clients sort by seq and detect gaps.',
      stepId: 'ordering',
    },
    {
      id: 'di-chat-idem',
      prompt: 'The ack is lost and the client resends. How do you avoid a duplicate?',
      options: [
        'The server recognises the clientMsgId and returns the same seq',
        'The server stores both',
        'The client never resends',
        'The recipient deletes one',
      ],
      answer: 'The server recognises the clientMsgId and returns the same seq',
      explanation: 'Client-generated IDs make resends idempotent.',
      stepId: 'api',
    },
    {
      id: 'di-chat-route',
      prompt: 'Sender and recipient are connected to different gateway servers. How does the message reach the recipient?',
      options: ['Pub/sub routes it to the gateway holding their socket', 'The sender’s gateway opens a socket to the recipient', 'The recipient polls the sender', 'Push notification only'],
      answer: 'Pub/sub routes it to the gateway holding their socket',
      explanation: 'A connection registry records which gateway holds each user.',
      stepId: 'route',
    },
    {
      id: 'di-chat-offline',
      prompt: 'The recipient’s phone is off for three days. How do they get their messages?',
      options: [
        'On reconnect the app fetches everything after its last seq from the store',
        'From the push notifications',
        'They’re lost',
        'The sender resends them',
      ],
      answer: 'On reconnect the app fetches everything after its last seq from the store',
      explanation: 'Push is only a best-effort nudge.',
      stepId: 'offline',
    },
    {
      id: 'di-chat-gateways',
      prompt: 'About how many gateway servers for 150M connections at ~100k each?',
      options: ['About 1,500', 'About 15', 'About 150,000', 'About 15 million'],
      answer: 'About 1,500',
      explanation: '150M ÷ 100k = 1,500.',
      stepId: 'requirements',
    },
    {
      id: 'di-chat-presence',
      prompt: 'How should presence scale?',
      options: [
        'Heartbeats with a TTL; notify only contacts with the chat open, batched',
        'Broadcast every change to every contact',
        'Poll every user every second',
        'Store it in the message table',
      ],
      answer: 'Heartbeats with a TTL; notify only contacts with the chat open, batched',
      explanation: 'Show “last seen” lazily when a chat opens.',
      stepId: 'more',
    },
    {
      id: 'di-chat-e2ee',
      prompt: 'What do you lose with end-to-end encryption?',
      options: ['Server-side search', 'Real-time delivery', 'Read receipts', 'Offline delivery'],
      answer: 'Server-side search',
      explanation: 'The server only sees ciphertext; groups and devices need per-device keys.',
      stepId: 'more',
    },
  ],
}
