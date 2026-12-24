import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Real Time/System Design Masterclass 5 —
 * Real-time updates.md, sections "Fan-out and delivery", "Reliability: never
 * trust the socket" and "Interview playbook and cheat sheet" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Sender', tone: 'violet' }
const server: FlowNode = { id: 'server', name: 'Chat service', tone: 'blue' }
const store = (holds: string): FlowNode => ({ id: 'store', name: 'Store', sub: 'per conversation', holds, tone: 'green' })
const room: FlowNode = { id: 'room', name: 'Room channel', tone: 'orange' }

const frames: Record<string, FlowFrame> = {
  'persist-then-push': {
    title: 'Persist, then push',
    nodes: [client, server, store('#1043'), room],
    arrows: [
      { from: 'client', to: 'server', label: 'message, client ID' },
      { from: 'server', to: 'store', label: 'store first' },
      { from: 'server', to: 'client', label: 'ack: seq 1043', tone: 'green' },
      { from: 'server', to: 'room', label: 'then publish' },
    ],
    caption: 'The socket is the fast path. Storage is the source of truth.',
  },
  'catch-up': {
    title: 'Catch up on reconnect',
    nodes: [{ id: 'member', name: 'Member', sub: 'back online', tone: 'violet' }, server, store('…1050')],
    arrows: [
      { from: 'member', to: 'server', label: 'GET since=1042' },
      { from: 'server', to: 'store', label: 'read the gap' },
      { from: 'server', to: 'member', label: 'messages 1043–1050', tone: 'green' },
    ],
    caption: 'The client sends the last sequence it has and fetches the gap over REST.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  'fan-out-shapes': {
    title: 'Fan-out per update',
    scale: 'log',
    bars: [
      { id: 'dm', name: 'Direct message', value: 1, label: '1 → 1', tone: 'green' },
      { id: 'room', name: 'Chat room', value: 50, label: '1 → room', tone: 'blue' },
      { id: 'huge', name: 'Live score', value: 1_000_000, label: '1 → huge', tone: 'rose' },
    ],
    caption: 'Fan-out sets the cost: route by user, by room channel, or tier it with batching and edge streaming.',
  },
})

const compare = compareVisual({
  'push-pull-feeds': {
    title: 'Fan-out on write or read',
    sides: [{ name: 'Push', holds: 'write', tone: 'blue' }, { name: 'Pull', holds: 'read', tone: 'green' }],
    rows: [
      { id: 'how', label: 'On a new post', values: ['Copy to every inbox', 'Nothing yet'] },
      { id: 'reads', label: 'Reads', values: ['Fast', 'Assembled, slower'], win: 0 },
      { id: 'writes', label: 'Writes', values: ['O(followers)', 'Cheap'], win: 1 },
      { id: 'for', label: 'Hybrid uses it for', values: ['Normal accounts', 'Celebrities'] },
    ],
    caption: 'Twitter-style feeds push for most accounts, pull for millions-of-followers ones, and merge on read.',
  },
})

const board = boardVisual({
  taming: {
    title: 'Taming fan-out',
    items: [
      { id: 'coalesce', name: 'Coalesce', detail: 'Latest state every 100–500 ms', tone: 'green' },
      { id: 'deltas', name: 'Send deltas', detail: 'Not full state', tone: 'green' },
      { id: 'screen', name: 'Only what’s on screen', tone: 'blue' },
      { id: 'tier', name: 'Tier it', detail: 'Publish per region, fan out locally', tone: 'violet' },
      { id: 'shed', name: 'Shed politely', detail: 'Drop spectators’ in-between updates', tone: 'orange' },
    ],
    caption: 'A price changing 50 times a second doesn’t need 50 messages.',
  },
  'client-checklist': {
    title: 'Client resilience',
    items: [
      { id: 'reconnect', name: 'Reconnect', detail: 'Backoff + jitter, capped', tone: 'blue' },
      { id: 'resume', name: 'Resume', detail: 'From the last event ID', tone: 'blue' },
      { id: 'queue', name: 'Queue offline', detail: 'Resend with the same IDs', tone: 'green' },
      { id: 'heartbeat', name: 'Heartbeats', detail: 'Find half-open connections', tone: 'green' },
      { id: 'auth', name: 'Re-check auth', detail: 'On every room join', tone: 'rose' },
      { id: 'secure', name: 'wss://, Origin, limits', detail: 'Expire with the token', tone: 'rose' },
    ],
    caption: 'Fall back to SSE or long polling when upgrades are blocked.',
  },
})

const timeline = timelineVisual({
  presence: {
    title: 'presence:42',
    ends: ['online', 'offline'],
    events: [
      { id: 'hb1', at: 0.05, label: 'heartbeat', tone: 'green' },
      { id: 'hb2', at: 0.25, label: 'heartbeat', tone: 'green' },
      { id: 'hb3', at: 0.45, label: 'last beat', tone: 'orange' },
      { id: 'gone', at: 0.95, label: 'key expires', detail: 'shown offline', tone: 'rose' },
    ],
    ranges: [{ id: 'ttl', from: 0.45, to: 0.95, label: '60 s TTL', tone: 'orange' }],
    caption: 'Broadcast presence to friends or the room only, and batch. Typing indicators are never stored.',
  },
})

export const fanOutAndReliability: TechnicalTopic = {
  kind: 'technical',
  id: 'fan-out-and-reliability',
  title: 'Fan-Out and Reliability',
  summary: 'Fan-out shapes, push vs pull feeds, presence, and persist-then-push so no message is lost.',
  steps: [
    {
      id: 'fan-out-shapes',
      heading: 'Fan-out sets the cost',
      explanation:
        'The cost of a real-time system is set by **fan-out**: how many connections one update must reach. **1 → 1** (a direct message): route by user channel or registry. **1 → small group** (a chat room): a room channel that every gateway with members subscribes to. **1 → huge audience** (a live score, a celebrity post): tiered fan-out, batching and coalescing, edge streaming.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'push-pull-feeds',
      heading: 'Fan-out on write or read',
      explanation:
        '**Push** (fan-out on write) copies a new post into each follower’s inbox: fast reads, but writes cost O(followers). **Pull** (fan-out on read) assembles the feed when a user opens it: cheap writes, slower reads.\n\nTwitter-style systems use a **hybrid**: push for normal accounts, pull for accounts with millions of followers, merged at read time.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'taming',
      heading: 'Taming large fan-out',
      explanation:
        '**Coalesce**: send the latest state every 100–500 ms, not every tick; a price changing 50 times a second doesn’t need 50 messages. **Send deltas**, not full state. **Subscribe only to what’s on screen.** **Tier it**: publish once per region, fan out locally. **Shed politely**: drop intermediate updates for spectators rather than queueing them behind a slow socket.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'presence',
      heading: 'Presence and typing',
      explanation:
        'Track **presence** with heartbeats and TTL keys in Redis (`presence:42` expires 60 s after the last heartbeat). Broadcasting every presence change to everyone is a classic scaling trap: limit it to friends or the current room, and batch.\n\n**Typing indicators and cursors** are ephemeral, high-frequency and droppable: never store them, throttle on the client, send fire-and-forget.',
      callout: { kind: 'watch-out', text: 'Never broadcast every presence change to everyone.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'persist-then-push',
      heading: 'Never trust the socket',
      explanation:
        'A real-time connection is a fast path, not a source of truth. **Persist important messages first, push second.** 1 The client sends with a client-generated ID. 2 The server stores it (partitioned by conversation, ordered by sequence) and acks with the server sequence number. 3 It publishes to the room channel. 4 Offline members get a mobile push.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'catch-up',
      heading: 'Catching up',
      explanation:
        '5 On reconnect, each client sends the last sequence it has (`since=1042`) and fetches the gap over REST.\n\nA per-conversation **sequence number** orders messages; clients **dedup on message ID**, and the client-generated ID makes resends idempotent. Delivery states flow back: sent → delivered → read.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'client-checklist',
      heading: 'Client resilience and security',
      explanation:
        'Reconnect with backoff and jitter, and cap the delay. Resume from the last event ID. Queue outgoing messages offline and resend with the same IDs. Detect half-open connections with heartbeats. Fall back to SSE or long polling if upgrades are blocked.\n\nAuthenticate on connect, and **re-check authorisation on each room join**. Rate-limit inbound messages, use `wss://` only, check the `Origin` header against cross-site hijacking, and expire connections when the token does.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'rtf-cost',
      prompt: 'What sets the cost of a real-time system?',
      options: ['Message size', 'The programming language', 'Fan-out: how many connections one update must reach', 'TLS version'],
      answer: 'Fan-out: how many connections one update must reach',
      explanation: 'One-to-one chat is cheap; a live score to a million viewers isn’t.',
      stepId: 'fan-out-shapes',
    },
    {
      id: 'rtf-hybrid',
      prompt: 'How do Twitter-style feeds handle accounts with millions of followers?',
      options: [
        'Limit followers to 10,000',
        'Hybrid: push for normal accounts, pull for huge ones, merged at read time',
        'Push to every follower’s inbox',
        'Pull for everyone',
      ],
      answer: 'Hybrid: push for normal accounts, pull for huge ones, merged at read time',
      explanation: 'Fan-out on write would cost O(followers) per post.',
      stepId: 'push-pull-feeds',
    },
    {
      id: 'rtf-coalesce',
      prompt: 'A price changes 50 times a second. What should you send viewers?',
      options: ['All 50 updates', 'The latest state every 100–500 ms', 'Nothing until it stops changing', 'One update a minute'],
      answer: 'The latest state every 100–500 ms',
      explanation: 'Coalescing, ideally as deltas.',
      stepId: 'taming',
    },
    {
      id: 'rtf-presence',
      prompt: 'How do you show who’s online without broadcasting every change to everyone?',
      options: [
        'Broadcast every change globally',
        'Poll every user every second',
        'Store presence in Postgres',
        'Heartbeats with TTL keys, sharing changes only with friends or the current room, batched',
      ],
      answer: 'Heartbeats with TTL keys, sharing changes only with friends or the current room, batched',
      explanation: 'presence:42 expires 60 s after the last heartbeat.',
      stepId: 'presence',
    },
    {
      id: 'rtf-typing',
      prompt: 'How should typing indicators be handled?',
      options: ['Persisted with sequence numbers', 'Sent by mobile push', 'Never stored, throttled on the client, sent fire-and-forget', 'Queued for guaranteed delivery'],
      answer: 'Never stored, throttled on the client, sent fire-and-forget',
      explanation: 'They’re ephemeral, high-frequency and droppable.',
      stepId: 'presence',
    },
    {
      id: 'rtf-persist',
      prompt: 'In chat, which comes first: storing the message or pushing it?',
      options: ['Push only', 'Store only', 'Push first, then store', 'Store first, then push'],
      answer: 'Store first, then push',
      explanation: 'The socket is a fast path, not a source of truth.',
      stepId: 'persist-then-push',
    },
    {
      id: 'rtf-catch-up',
      prompt: 'A client reconnects after being offline. How does it get what it missed?',
      options: [
        'The server re-sends everything',
        'It sends the last sequence it has (since=1042) and fetches the gap over REST',
        'It can’t',
        'Mobile push carries the full history',
      ],
      answer: 'It sends the last sequence it has (since=1042) and fetches the gap over REST',
      explanation: 'Sequence numbers make the gap easy to find.',
      stepId: 'catch-up',
    },
    {
      id: 'rtf-idempotent-send',
      prompt: 'What makes a resent chat message idempotent?',
      options: ['The JWT', 'The server timestamp', 'The client-generated message ID', 'The room ID'],
      answer: 'The client-generated message ID',
      explanation: 'Clients and the server dedup on it.',
      stepId: 'catch-up',
    },
    {
      id: 'rtf-origin',
      prompt: 'How do you block cross-site WebSocket hijacking?',
      options: ['Use ws:// instead of wss://', 'Use sticky sessions', 'Check the Origin header', 'Turn off heartbeats'],
      answer: 'Check the Origin header',
      explanation: 'And use wss:// only, re-checking authorisation on each room join.',
      stepId: 'client-checklist',
    },
  ],
}
