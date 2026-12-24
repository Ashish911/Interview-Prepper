import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Real Time/System Design Masterclass 5 —
 * Real-time updates.md, sections "The problem: getting the server to speak
 * first" and "Techniques: polling to WebSockets" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Browser', tone: 'violet' }
const server = (holds?: string): FlowNode => ({ id: 'server', name: 'Server', holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  'short-polling': {
    title: 'Short polling',
    nodes: [client, server()],
    arrows: [
      { from: 'client', to: 'server', label: 'any news? (every N s)' },
      { from: 'server', to: 'client', label: 'no change' },
      { from: 'client', to: 'server', label: 'any news? again' },
      { from: 'server', to: 'client', label: 'still no change' },
    ],
    caption: 'Trivial and cacheable, but most responses say “no change”, and latency averages N/2.',
  },
  sse: {
    title: 'Server-Sent Events',
    nodes: [client, server('stream')],
    arrows: [
      { from: 'client', to: 'server', label: 'GET text/event-stream' },
      { from: 'server', to: 'client', label: 'event 41', tone: 'green' },
      { from: 'server', to: 'client', label: 'event 42', tone: 'green' },
      { from: 'client', to: 'server', label: 'reconnect: Last-Event-ID 42', later: true },
    ],
    caption: 'One long response streams events; on reconnect the browser asks for what it missed.',
  },
  websocket: {
    title: 'WebSocket',
    nodes: [client, server('socket')],
    arrows: [
      { from: 'client', to: 'server', label: 'HTTP Upgrade' },
      { from: 'server', to: 'client', label: '101 Switching Protocols' },
      { from: 'client', to: 'server', label: 'frame: typing…' },
      { from: 'server', to: 'client', label: 'frame: new message', tone: 'green' },
    ],
    caption: 'A persistent full-duplex connection: either side sends frames at any time.',
  },
  'speak-first': {
    title: 'Wrong server',
    nodes: [
      { id: 'svc', name: 'Chat svc', tone: 'blue' },
      { id: 'a', name: 'Server A', tone: 'orange' },
      { id: 'b', name: 'Server B', holds: 'socket', tone: 'green' },
      { id: 'user', name: 'User 42', tone: 'violet' },
    ],
    arrows: [
      { from: 'svc', to: 'a', label: 'message for 42' },
      { from: 'b', to: 'user', label: 'open socket', later: true, tone: 'green' },
    ],
    caption: 'Connections are stateful and long-lived: the message lands on A while user 42 is connected to B.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  questions: {
    title: 'Ask before choosing',
    items: [
      { id: 'direction', name: 'Direction', detail: 'Server → client only, or both ways?', tone: 'blue' },
      { id: 'latency', name: 'Latency', detail: 'Sub-100 ms, a second, or tens?', tone: 'blue' },
      { id: 'scale', name: 'Concurrent connections', detail: 'Often the real limit, not RPS', tone: 'rose' },
      { id: 'fanout', name: 'Fan-out', detail: 'One user, a room, or a million?', tone: 'orange' },
      { id: 'delivery', name: 'Delivery', detail: 'Droppable cursor or must-arrive chat?', tone: 'violet' },
      { id: 'clients', name: 'Clients', detail: 'Browsers, mobile, IoT, proxies', tone: 'paper' },
    ],
    caption: 'Concurrent connections, not requests per second, is often the binding constraint.',
  },
  choose: {
    title: 'Choosing',
    items: [
      { id: 'sse', name: 'Server → client stream', mark: 'SSE', tone: 'green', markTone: 'green' },
      { id: 'ws', name: 'Two-way interaction', mark: 'WEBSOCKET', tone: 'blue', markTone: 'blue' },
      { id: 'poll', name: 'Rare updates, any latency', mark: 'POLL', tone: 'paper' },
      { id: 'higher', name: 'GraphQL subs, gRPC streams', detail: 'Higher-level, over WS and HTTP/2', tone: 'violet' },
    ],
    caption: 'Pick the simplest channel the direction and latency allow.',
  },
})

const compare = compareVisual({
  'webrtc-push': {
    title: 'WebRTC and push',
    sides: [{ name: 'WebRTC', holds: 'p2p', tone: 'violet' }, { name: 'Push', holds: 'APNs', tone: 'orange' }],
    rows: [
      { id: 'path', label: 'Path', values: ['Browser to browser', 'Via APNs, FCM'] },
      { id: 'servers', label: 'Servers do', values: ['Signalling, STUN/TURN', 'Delivery, best-effort'] },
      { id: 'reaches', label: 'Reaches', values: ['Open sessions', 'Closed apps'], win: 1 },
      { id: 'treat', label: 'Treat it as', values: ['Audio, video, data', 'A nudge to sync'] },
    ],
    caption: 'Push may be delayed: it tells the app to open and sync, it isn’t the data channel.',
  },
})

export const realTimeTechniques: TechnicalTopic = {
  kind: 'technical',
  id: 'real-time-techniques',
  title: 'Polling, SSE and WebSockets',
  summary: 'Getting the server to speak first: the questions to ask, and choosing between the techniques.',
  steps: [
    {
      id: 'speak-first',
      heading: 'The server must speak first',
      explanation:
        'HTTP was built for the client to ask and the server to answer. Real-time features need the opposite: chat, live notifications, collaborative editing, live dashboards, ride tracking, games, progress of long jobs.\n\nThe core challenge: connections are **stateful and long-lived**, which breaks the stateless-server model. A message for user 42 may be produced on server A while user 42 is connected to server B.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'questions',
      heading: 'Ask before choosing',
      explanation:
        '**Direction**: server → client only, or both ways? **Latency**: sub-100 ms, about a second, or tens of seconds? **Scale**: how many **concurrent connections**? Often the binding constraint, not requests per second. **Fan-out**: one user, a room of 50, or a million? **Delivery**: can a missed update be dropped (a cursor), or must it arrive (a chat message)? **Clients**: browsers, mobile, IoT, behind proxies?',
      callout: { kind: 'key-idea', text: 'Concurrent connections, not requests per second, is often the real limit.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'short-polling',
      heading: 'Short and long polling',
      explanation:
        '**Short polling**: ask every N seconds. Works everywhere and caches easily, but wastes requests, and latency averages N/2. Use it only when updates are rare.\n\n**Long polling**: the server holds the request until there’s news or about 30 s pass, then the client asks again. Near real-time over plain HTTP, but each wait ties up a connection. It’s a legacy fallback.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'sse',
      heading: 'Server-Sent Events',
      explanation:
        'One long-lived HTTP response streams `text/event-stream` messages. The browser’s `EventSource` reconnects automatically and resends `Last-Event-ID` so the server can replay what was missed. Works through most proxies and over HTTP/2.\n\nOne-way and text only. Ideal for notifications, feeds, progress bars and **streaming AI responses**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'websocket',
      heading: 'WebSockets',
      explanation:
        'An HTTP request upgrades (`101 Switching Protocols`) to a persistent, **full-duplex** TCP connection. Either side sends binary or text frames at any time, with very little overhead. The default for chat, games and collaboration.\n\nYou build reconnection, heartbeats and replay yourself, or use a library (Socket.IO, STOMP over WebSocket in Spring).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'webrtc-push',
      heading: 'WebRTC and push',
      explanation:
        '**WebRTC**: peer-to-peer audio, video and data between browsers; servers only for signalling and NAT traversal (STUN/TURN), and an SFU for large rooms.\n\n**Mobile and web push** (APNs, FCM) reach apps that are closed. Delivery is best-effort and may be delayed, so treat push as a **nudge to open and sync**, not the data channel.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'choose',
      heading: 'Choosing',
      explanation:
        '**SSE** for server-to-client streams. **WebSockets** for two-way interaction. **Short polling** only when updates are rare and latency doesn’t matter. GraphQL subscriptions and gRPC streaming are higher-level APIs, usually over WebSockets and HTTP/2.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'rt-routing',
      prompt: 'What’s the core architectural challenge of real-time systems?',
      options: [
        'A message is produced on one server while the user is connected to another',
        'Databases can’t store messages',
        'Browsers can’t open connections',
        'HTTP is too slow',
      ],
      answer: 'A message is produced on one server while the user is connected to another',
      explanation: 'Long-lived, stateful connections break the stateless-server model.',
      stepId: 'speak-first',
    },
    {
      id: 'rt-constraint',
      prompt: 'What is often the binding scale constraint for real-time?',
      options: ['CPU clock speed', 'Database size', 'Requests per second', 'Concurrent connections'],
      answer: 'Concurrent connections',
      explanation: 'Each user holds a connection open, whether or not anything is happening.',
      stepId: 'questions',
    },
    {
      id: 'rt-short-poll-latency',
      prompt: 'A client short-polls every 10 seconds. What is the average delay before it sees an update?',
      options: ['About 10 seconds', 'About 5 seconds', 'Near zero', 'About 20 seconds'],
      answer: 'About 5 seconds',
      explanation: 'Latency averages N/2.',
      stepId: 'short-polling',
    },
    {
      id: 'rt-sse-resume',
      prompt: 'How does SSE resume after a dropped connection?',
      options: [
        'EventSource reconnects and sends Last-Event-ID so the server replays what was missed',
        'It can’t; messages are lost',
        'The user must refresh the page',
        'The server opens a WebSocket instead',
      ],
      answer: 'EventSource reconnects and sends Last-Event-ID so the server replays what was missed',
      explanation: 'Reconnect and resume are built in.',
      stepId: 'sse',
    },
    {
      id: 'rt-bell',
      prompt: 'SSE or WebSockets for a notifications bell?',
      options: ['WebSockets: it needs full duplex', 'SSE: it’s server-to-client only', 'WebRTC', 'Long polling'],
      answer: 'SSE: it’s server-to-client only',
      explanation: 'It’s one-way, with built-in reconnect and resume.',
      stepId: 'choose',
    },
    {
      id: 'rt-websocket',
      prompt: 'Which technique suits chat and multiplayer games?',
      options: ['Mobile push', 'Short polling', 'WebSockets', 'SSE'],
      answer: 'WebSockets',
      explanation: 'Full-duplex, low overhead, binary or text frames either way.',
      stepId: 'websocket',
    },
    {
      id: 'rt-push',
      prompt: 'How should you treat APNs and FCM push notifications?',
      options: [
        'As a best-effort nudge to open the app and sync',
        'As a replacement for WebSockets',
        'As the main data channel',
        'As guaranteed, ordered delivery',
      ],
      answer: 'As a best-effort nudge to open the app and sync',
      explanation: 'Delivery is best-effort and may be delayed.',
      stepId: 'webrtc-push',
    },
  ],
}
