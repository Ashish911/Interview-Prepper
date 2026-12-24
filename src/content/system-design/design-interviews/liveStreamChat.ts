import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 26 — Live stream chat.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const sender: FlowNode = { id: 'sender', name: 'Senders', sub: '5,000/s', tone: 'violet' }
const ingest: FlowNode = { id: 'ingest', name: 'Ingest', sub: 'moderate', tone: 'orange' }
const agg = (holds: string): FlowNode => ({ id: 'agg', name: 'Batcher', sub: '200 ms', holds, tone: 'blue' })
const relay: FlowNode = { id: 'relay', name: 'Relay', sub: 'fan-out', tone: 'orange' }
const edge = (holds?: string): FlowNode => ({ id: 'edge', name: 'Edges', sub: '~100k each', holds, tone: 'green' })
const mod: FlowNode = { id: 'mod', name: 'Moderator', tone: 'violet' }

const frames: Record<string, FlowFrame> = {
  fanout: {
    title: 'Batch, sample, relay',
    nodes: [sender, ingest, agg('sample'), relay, edge()],
    arrows: [
      { from: 'sender', to: 'ingest', label: 'send' },
      { from: 'ingest', to: 'agg', label: 'room bus' },
      { from: 'agg', to: 'relay', label: '~5 batches/s' },
      { from: 'relay', to: 'edge', label: 'one serialised batch', tone: 'green' },
    ],
    caption: 'Each edge writes the same bytes to all its sockets: work scales with its own viewers.',
  },
  delete: {
    title: 'Delete for everyone',
    nodes: [mod, ingest, relay, edge('gone')],
    arrows: [
      { from: 'mod', to: 'ingest', label: 'delete m_77' },
      { from: 'ingest', to: 'relay', label: 'delete event' },
      { from: 'relay', to: 'edge', label: 'remove instantly', tone: 'green' },
    ],
    caption: 'Moderator actions are broadcast as events, so every edge removes the message at once.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'The arithmetic',
    scale: 'log',
    bars: [
      { id: 'read', name: 'A person reads', value: 10, label: '5–10/s', tone: 'green' },
      { id: 'sent', name: 'Messages sent', value: 5000, label: '5,000/s', tone: 'blue' },
      { id: 'naive', name: 'Naive deliveries', value: 5_000_000_000, label: '5B/s', tone: 'rose' },
    ],
    caption: 'Don’t deliver every message to everyone. Batch, sample and rate-limit to what a human can read.',
  },
})

const board = boardVisual({
  sampling: {
    title: 'Sampling under load',
    items: [
      { id: 'mods', name: 'Moderators', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
      { id: 'broadcaster', name: 'Broadcaster', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
      { id: 'paid', name: 'Paid highlights', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
      { id: 'own', name: 'Your own messages', detail: 'Echoed locally', mark: 'ALWAYS', tone: 'green', markTone: 'green' },
      { id: 'rest', name: 'Everything else', detail: 'Random or by priority: “312 hidden”', mark: 'SAMPLED', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Slow mode lets broadcasters cut the rate at the source.',
  },
  more: {
    title: 'Hot rooms, spoilers',
    items: [
      { id: 'shard', name: 'Shard the room', detail: '~50k-viewer sub-rooms, sampled', tone: 'blue' },
      { id: 'order', name: 'Ordering', detail: 'Approximate, by receive time', tone: 'paper' },
      { id: 'spoilers', name: 'Spoilers', detail: 'Delay chat to each viewer’s playback', tone: 'rose' },
    ],
    caption: 'Video lags the live event by seconds, so chat can spoil the goal.',
  },
  'trade-offs': {
    title: 'Failures and trade-offs',
    items: [
      { id: 'slow', name: 'Slow clients', detail: 'Skip batches; no backlog', tone: 'orange' },
      { id: 'edge', name: 'Edge crash', detail: 'Reconnect with jitter, load recent', tone: 'blue' },
      { id: 'raids', name: 'Raids', detail: 'Slow, follower-only, sub-only modes', tone: 'rose' },
      { id: 'atmost', name: 'At-most-once', detail: 'Fine for ephemeral chat', tone: 'green' },
    ],
    caption: 'Sampling is a feature. Mistakes: per-message delivery, durable hot path, strict order.',
  },
})

export const liveStreamChat: TechnicalTopic = {
  kind: 'technical',
  id: 'live-stream-chat',
  title: 'Live Stream Chat',
  summary: 'A million viewers in one room: batching, a relay tree, sampling what humans can read, and fast moderation.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and the arithmetic',
      explanation:
        'Hundreds of thousands of viewers in one room, thousands of messages a second at big moments, shown within ~1–2 s. Moderation (banned words, timeouts, slow mode, sub-only, deletes), emotes and badges, replay of recent messages for late joiners. Ephemeral and **best-effort**: an occasional lost message is fine.\n\n1M viewers and 5,000 messages/s naively means **5 billion deliveries a second**: impossible to show and pointless to send, since a person reads maybe 5–10 messages a second.',
      callout: { kind: 'key-idea', text: 'Don’t deliver every message to everyone. Batch, sample and rate-limit to what a human can read.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'protocol',
      heading: 'Protocol and storage',
      explanation:
        'Viewers hold a WebSocket (or **SSE** for read-only viewers, which is cheaper). The server sends **batches** every ~200 ms, with a count of dropped messages. Storage is minimal: a capped Redis list of ~200 recent messages per room for late joiners, an archive via Kafka for moderation and VODs, room settings, and bans in Redis with TTL checked on every send.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{ "type": "batch", "room": "stream_881", "messages": [
   { "id": "m_1", "user": "ana", "badges": ["sub"], "text": "WHAT A GOAL" }, ... ],
  "dropped": 312 }
{ "type": "delete", "room": "stream_881", "messageIds": ["m_77"] }`,
      },
    },
    {
      id: 'fanout',
      heading: 'Batching and the relay tier',
      explanation:
        'Ingest (auth, rate limits, slow mode) → moderation → a room bus (Kafka or NATS, by room) → an **aggregator** that turns 5,000 messages/s into ~5 batches/s → a **relay tier** fanning each batch out to 10–20 edges → each edge pushes one pre-serialised batch to all its viewers. Late joiners get the last ~100 messages from the recent buffer.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sampling',
      heading: 'Deep dive: sampling under load',
      explanation:
        'When a room produces more than anyone can read, the aggregator keeps a subset per window: **always** moderators, the broadcaster, paid highlights, and the viewer’s own messages (their edge echoes them locally); the rest sampled randomly or by priority. Report “312 hidden” or speed up the scroll. Broadcasters can enable **slow mode**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'delete',
      heading: 'Deep dive: moderation at speed',
      explanation:
        'Inline checks in milliseconds: bans and timeouts in Redis; blocked terms with a precompiled **Aho–Corasick** matcher per room; per-user token buckets and duplicate detection. ML spam and toxicity scoring runs **asynchronously**; if a message is flagged after delivery, a `delete` event removes it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'more',
      heading: 'Hot rooms, ordering, spoilers',
      explanation:
        'The room bus handles input fine; the relay tree handles output. For huge events, **shard the room** into sub-rooms of ~50k viewers each showing a sampled view. Approximate ordering by receive time is enough. Video lags the live event by seconds, so chat can **spoil the goal**: some platforms delay chat to each viewer’s playback position using stream timestamps.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Failures and trade-offs',
      explanation:
        'Slow clients → bounded send buffers; **skip batches** rather than building a backlog. Edge crash → reconnect with jitter, load the recent buffer. Raids → slow, follower-only or sub-only mode, raid detection. Reconnect storms → admission limits; SSE for anonymous viewers.\n\nSampling is a feature, not a bug. At-most-once is fine for ephemeral chat, unlike messaging apps. Fast checks inline, deep ML async with retroactive deletes.\n\n**Common mistakes**: per-message delivery to every socket; durable storage on the hot path; strict ordering; moderation as an afterthought.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-live-math',
      prompt: '5,000 messages a second to 1M viewers naively means how many deliveries a second?',
      options: ['1 million', '5,000', '5 billion', '5 million'],
      answer: '5 billion',
      explanation: 'Impossible to show and pointless: a person reads 5–10 a second.',
      stepId: 'requirements',
    },
    {
      id: 'di-live-batch',
      prompt: 'What does the aggregator do?',
      options: [
        'Translates messages',
        'Authenticates viewers',
        'Turns thousands of messages a second into a few batches a second, sampling if busy',
        'Stores every message durably',
      ],
      answer: 'Turns thousands of messages a second into a few batches a second, sampling if busy',
      explanation: 'Roughly every 200 ms per room.',
      stepId: 'fanout',
    },
    {
      id: 'di-live-edge',
      prompt: 'Why does the relay tier send one pre-serialised batch per edge?',
      options: [
        'Because WebSockets need it',
        'Each edge’s work then scales with its own viewers, not the global audience',
        'So edges can reorder messages',
        'To encrypt it',
      ],
      answer: 'Each edge’s work then scales with its own viewers, not the global audience',
      explanation: 'The edge writes the same bytes to all its sockets.',
      stepId: 'fanout',
    },
    {
      id: 'di-live-keep',
      prompt: 'When sampling, which messages are always kept?',
      options: [
        'The oldest ones',
        'The longest ones',
        'Random ones only',
        'Moderators’, the broadcaster’s, paid highlights, and the viewer’s own',
      ],
      answer: 'Moderators’, the broadcaster’s, paid highlights, and the viewer’s own',
      explanation: 'The rest are sampled randomly or by priority.',
      stepId: 'sampling',
    },
    {
      id: 'di-live-ml',
      prompt: 'Where does ML toxicity scoring run?',
      options: [
        'In the viewer’s browser',
        'Nightly',
        'Asynchronously, with a delete event if a delivered message is flagged',
        'Inline, blocking every message for seconds',
      ],
      answer: 'Asynchronously, with a delete event if a delivered message is flagged',
      explanation: 'Only fast checks run inline.',
      stepId: 'delete',
    },
    {
      id: 'di-live-slow',
      prompt: 'A viewer on a slow network can’t keep up. What happens?',
      options: ['The room slows for everyone', 'They’re banned', 'The edge buffers forever', 'Their edge skips batches rather than building a backlog'],
      answer: 'Their edge skips batches rather than building a backlog',
      explanation: 'Per-socket send buffers are bounded.',
      stepId: 'trade-offs',
    },
    {
      id: 'di-live-vs-whatsapp',
      prompt: 'How does live stream chat differ from WhatsApp group chat?',
      options: [
        'It’s ephemeral and best-effort; WhatsApp must never lose a message',
        'They’re the same',
        'It needs stronger ordering',
        'It stores more history',
      ],
      answer: 'It’s ephemeral and best-effort; WhatsApp must never lose a message',
      explanation: 'At-most-once is fine here.',
      stepId: 'trade-offs',
    },
  ],
}
