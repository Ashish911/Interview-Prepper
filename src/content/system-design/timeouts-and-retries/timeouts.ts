import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Retries & Timeouts/System Design
 * Masterclass 8 — Timeouts and retries.md, sections "Why timeouts and retries
 * matter" and "Timeouts" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

const gateway: FlowNode = { id: 'gateway', name: 'Gateway', tone: 'orange' }
const checkout = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'checkout', name: 'Checkout', sub: '200 threads', holds, tone })
const payments: FlowNode = { id: 'payments', name: 'Payments', sub: 'now 30 s', holds: 'slow', tone: 'rose' }

const frames: Record<string, FlowFrame> = {
  cascade: {
    title: 'One slow dependency',
    nodes: [{ id: 'users', name: 'Users', tone: 'violet' }, gateway, checkout('0 free', 'rose'), payments],
    arrows: [
      { from: 'checkout', to: 'payments', label: 'every thread waits', tone: 'rose' },
      { from: 'gateway', to: 'checkout', label: 'connections pile up', tone: 'rose' },
      { from: 'users', to: 'gateway', label: 'whole site down', tone: 'rose' },
    ],
    caption: 'A slow service holds threads in every caller until they run out, and the slowdown spreads upstream.',
  },
  'timeout-budget': {
    title: 'Shrinking budgets',
    nodes: [{ id: 'users', name: 'User', tone: 'violet' }, { id: 'gateway', name: 'Gateway', sub: 'budget 2 s', tone: 'orange' }, { id: 'svc', name: 'Service', sub: '1.6 s left', tone: 'blue' }, { id: 'db', name: 'Database', sub: '1.2 s left', tone: 'green' }],
    arrows: [
      { from: 'users', to: 'gateway', label: 'request' },
      { from: 'gateway', to: 'svc', label: 'deadline passed on' },
      { from: 'svc', to: 'db', label: 'fits what’s left' },
    ],
    caption: 'Each hop fits within what’s left of one overall budget, so timeouts shrink as you go deeper.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'slow-not-down': {
    title: 'Slow is worse',
    sides: [{ name: 'Down', holds: 'dead', tone: 'paper' }, { name: 'Slow', holds: 'stuck', tone: 'rose' }],
    rows: [
      { id: 'fails', label: 'Callers', values: ['Fail fast', 'Wait'], win: 0 },
      { id: 'holds', label: 'Holds', values: ['Nothing', 'Threads, connections'], win: 0 },
      { id: 'spreads', label: 'Spreads?', values: ['No', 'Until callers run out'], win: 0 },
    ],
    caption: 'A slow dependency drains every caller’s resources. Timeouts turn slow back into fast failures.',
  },
  transient: {
    title: 'Worth retrying?',
    sides: [{ name: 'Transient', holds: 'blip', tone: 'green' }, { name: 'Persistent', holds: 'bug', tone: 'rose' }],
    rows: [
      { id: 'examples', label: 'Examples', values: ['Dropped conn, restart', 'Bug, bad input'] },
      { id: 'more', label: 'Also', values: ['Throttle, election', 'Dependency fully down'] },
      { id: 'retry', label: 'Retry helps?', values: ['Yes', 'No: wasted effort'], win: 0 },
    ],
    caption: 'Much of this topic is telling the two apart.',
  },
})

const board = boardVisual({
  kinds: {
    title: 'Kinds of timeout',
    items: [
      { id: 'connect', name: 'Connect', mark: '1–3 S', tone: 'blue', markTone: 'blue' },
      { id: 'read', name: 'Read / socket', detail: 'From the dependency’s p99.9', tone: 'blue' },
      { id: 'total', name: 'Total', detail: 'The whole call, retries included', tone: 'violet' },
      { id: 'pool', name: 'Pool acquisition', detail: 'HikariCP connectionTimeout', mark: '~1 S', tone: 'orange', markTone: 'orange' },
      { id: 'idle', name: 'Idle / keep-alive', detail: 'Below the server’s idle timeout', tone: 'paper' },
      { id: 'statement', name: 'DB statement', detail: 'Postgres statement_timeout', tone: 'green' },
    ],
    caption: 'Never rely on a default: HttpURLConnection waits forever, and many drivers wait minutes.',
  },
})

const bars = barsVisual({
  choosing: {
    title: 'Latency distribution',
    bars: [
      { id: 'p50', name: 'p50', value: 40, label: 'typical', tone: 'green' },
      { id: 'p99', name: 'p99', value: 180, label: 'tail', tone: 'blue' },
      { id: 'p999', name: 'p99.9', value: 300, label: 'far tail', tone: 'orange' },
      { id: 'timeout', name: 'Timeout', value: 350, label: 'just above', tone: 'violet' },
      { id: 'hang', name: 'Pathological', value: 600, label: 'cut off', tone: 'rose' },
    ],
    caption: 'Illustrative: set the timeout a little above p99 or p99.9, so only the pathological tail is cut.',
  },
})

const timeline = timelineVisual({
  'not-failure': {
    title: 'Timeout = unknown',
    events: [
      { id: 'send', at: 0.05, label: 'charge card', tone: 'blue' },
      { id: 'done', at: 0.45, label: 'server: charged', tone: 'green' },
      { id: 'lost', at: 0.62, label: 'reply lost', tone: 'orange' },
      { id: 'timeout', at: 0.9, label: 'client: timeout', detail: 'retry = charge twice?', tone: 'rose' },
    ],
    caption: 'The operation may have succeeded. That’s why non-idempotent retries are dangerous.',
  },
})

export const timeouts: TechnicalTopic = {
  kind: 'technical',
  id: 'timeouts',
  title: 'Timeouts',
  summary: 'Why slow is worse than down, the kinds of timeout, choosing values, and deadline budgets.',
  steps: [
    {
      id: 'slow-not-down',
      heading: 'Slow is worse than down',
      explanation:
        'The most dangerous failure isn’t a service that’s down. It’s one that’s **slow**. A dead service fails fast. A slow one holds threads, connections and memory in every caller until they run out too.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'cascade',
      heading: 'How it spreads',
      explanation:
        'Payments starts responding in 30 s instead of 200 ms. Checkout’s 200 Tomcat threads all block on it. Checkout can no longer serve **any** request, even ones that don’t touch payments. The gateway’s connections pile up, and the whole site goes down.\n\nTimeouts stop the threads blocking. Circuit breakers and bulkheads stop the spread. Careless retries make it worse.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'transient',
      heading: 'Transient or persistent',
      explanation:
        'Retries only help **transient** failures: a dropped connection, a node restarting, a brief throttle, a leader election. They waste effort on **persistent** ones: a bug, a validation error, a dependency that’s fully down. Much of this topic is telling the two apart.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'kinds',
      heading: 'Kinds of timeout',
      explanation:
        'Every network call needs an explicit timeout: Java’s `HttpURLConnection` defaults to **no timeout**, and many drivers wait minutes. **Connect** (1–3 s). **Read / socket**: based on the dependency’s p99.9. **Total**: the whole call, including retries. **Pool acquisition** (HikariCP `connectionTimeout`, about 1 s). **Idle / keep-alive**: shorter than the server’s or load balancer’s idle timeout. **DB statement**: Postgres `statement_timeout`.',
      callout: { kind: 'watch-out', text: 'Never rely on a client’s default timeout. Many are infinite.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'choosing',
      heading: 'Choosing a value',
      explanation:
        'Measure the dependency’s latency distribution. Set the timeout **a little above its p99 or p99.9** under normal load, so you cut off the pathological tail without failing healthy requests. Revisit it as the dependency changes.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'timeout-budget',
      heading: 'Deadlines and budgets',
      explanation:
        'A user request has one overall budget, say 2 s at the gateway. Each hop must fit within what’s **left**, not a fixed value of its own, or an inner service keeps working on a request the user abandoned. gRPC propagates deadlines; with HTTP, pass a header like `X-Request-Deadline`.\n\nTimeouts get **shorter** as you go deeper: an inner call at 5 s under a 2 s gateway is pointless.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'not-failure',
      heading: 'A timeout isn’t a failure',
      explanation:
        'When a call times out, the operation may still have **succeeded** on the server: a payment captured whose response was lost. That’s why retrying non-idempotent calls is dangerous, and why idempotency keys exist.',
      callout: { kind: 'key-idea', text: 'A timeout means “unknown”, not “failed”.' },
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'to-slow',
      prompt: 'Why is a slow dependency more dangerous than a dead one?',
      options: [
        'It holds threads and connections in every caller until they run out',
        'It returns wrong data',
        'It uses more CPU',
        'It can’t be monitored',
      ],
      answer: 'It holds threads and connections in every caller until they run out',
      explanation: 'A dead service fails fast; a slow one spreads.',
      stepId: 'slow-not-down',
    },
    {
      id: 'to-cascade',
      prompt: 'Payments slows to 30 s. Why can checkout no longer serve requests that don’t touch payments?',
      options: [
        'All its threads are blocked waiting on payments',
        'Payments crashed checkout',
        'The database locked',
        'The load balancer removed it',
      ],
      answer: 'All its threads are blocked waiting on payments',
      explanation: 'A timeout would have released them.',
      stepId: 'cascade',
    },
    {
      id: 'to-transient',
      prompt: 'Which failure is worth retrying?',
      options: ['A dropped connection', 'A validation error', 'A bug that throws every time', 'A dependency that’s fully down'],
      answer: 'A dropped connection',
      explanation: 'Retries only help transient failures.',
      stepId: 'transient',
    },
    {
      id: 'to-default',
      prompt: 'What is Java’s HttpURLConnection default timeout?',
      options: ['None: it can wait forever', '30 seconds', '5 seconds', '60 seconds'],
      answer: 'None: it can wait forever',
      explanation: 'Always set connect, read and total timeouts explicitly.',
      stepId: 'kinds',
    },
    {
      id: 'to-value',
      prompt: 'How do you choose a read timeout?',
      options: [
        'A little above the dependency’s p99 or p99.9 under normal load',
        'Its average latency',
        'As long as possible, to be safe',
        'Always 1 second',
      ],
      answer: 'A little above the dependency’s p99 or p99.9 under normal load',
      explanation: 'It cuts off the pathological tail without failing healthy requests.',
      stepId: 'choosing',
    },
    {
      id: 'to-nesting',
      prompt: 'The gateway times out at 2 s. Is a 5 s timeout on an inner call useful?',
      options: [
        'No: the result arrives after nobody is waiting',
        'Yes: inner calls need more time',
        'Yes, if retries are on',
        'Only for databases',
      ],
      answer: 'No: the result arrives after nobody is waiting',
      explanation: 'Timeouts should shrink as you go deeper.',
      stepId: 'timeout-budget',
    },
    {
      id: 'to-unknown',
      prompt: 'A payment call times out. What do you know?',
      options: [
        'Nothing certain: the payment may have succeeded on the server',
        'The payment failed',
        'The payment succeeded',
        'The provider is down',
      ],
      answer: 'Nothing certain: the payment may have succeeded on the server',
      explanation: 'That’s why non-idempotent retries need idempotency keys.',
      stepId: 'not-failure',
    },
  ],
}
