import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 28 — Order matching.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const gw: FlowNode = { id: 'gw', name: 'Gateway', sub: 'validate', tone: 'violet' }
const risk: FlowNode = { id: 'risk', name: 'Risk', sub: 'in memory', tone: 'orange' }
const seq: FlowNode = { id: 'seq', name: 'Sequencer', tone: 'orange' }
const journal = (holds: string): FlowNode => ({ id: 'journal', name: 'Journal', sub: 'replicated', holds, tone: 'green' })
const engine = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'engine', name: 'Engine', sub: 'one thread', holds, tone })
const standby = (holds: string, tone: FlowNode['tone'] = 'paper'): FlowNode => ({ id: 'standby', name: 'Standby', sub: 'same input', holds, tone })

const frames: Record<string, FlowFrame> = {
  pipeline: {
    title: 'Sequence, then match',
    nodes: [gw, risk, seq, journal('#1883k'), engine('books')],
    arrows: [
      { from: 'gw', to: 'risk', label: 'funds? limits?' },
      { from: 'risk', to: 'seq', label: 'approved' },
      { from: 'seq', to: 'journal', label: 'quorum write, then ack' },
      { from: 'journal', to: 'engine', label: 'in order', tone: 'green' },
    ],
    caption: 'One sequencer decides order; the engine is a pure function of the journal it reads.',
  },
  standby: {
    title: 'Hot standby takes over',
    nodes: [journal('#1883k'), engine('crash', 'rose'), standby('same', 'blue')],
    arrows: [
      { from: 'journal', to: 'engine', label: 'replay' },
      { from: 'journal', to: 'standby', label: 'replay' },
      { from: 'standby', to: 'standby', label: 'continue from last seq', tone: 'green' },
    ],
    caption: 'Both replay the same journal into identical state, so failover takes milliseconds.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  requirements: {
    title: 'Price-time priority',
    items: [
      { id: 'b1', name: 'Bid 101.50 · 09:00:01', detail: 'Best price, earliest', mark: 'FIRST', tone: 'green', markTone: 'green' },
      { id: 'b2', name: 'Bid 101.50 · 09:00:03', detail: 'Same price, later', mark: 'SECOND', tone: 'blue', markTone: 'blue' },
      { id: 'b3', name: 'Bid 101.45 · 09:00:00', detail: 'Earlier, but a worse price', mark: 'THIRD', tone: 'paper' },
    ],
    caption: 'Illustrative book. 10,000 symbols, each its own sequential, in-memory book.',
  },
  durability: {
    title: 'Durable, checked, fair',
    items: [
      { id: 'journal', name: 'Ack after the journal', detail: 'In a quorum’s memory', tone: 'blue' },
      { id: 'risk', name: 'Pre-trade risk', detail: 'Before sequencing; reserves funds', tone: 'orange' },
      { id: 'data', name: 'Market data', detail: 'Sequence numbers: detect gaps', tone: 'violet' },
      { id: 'fair', name: 'Fairness', detail: 'One sequencer; speed bumps, auctions', tone: 'green' },
    ],
    caption: 'The replicated journal is the main latency cost: where Aeron and kernel bypass matter.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'shard', name: 'Throughput', detail: 'Shard by instrument', tone: 'blue' },
      { id: 'hot', name: 'One hot symbol', detail: 'Can’t split a book: optimise the loop', tone: 'orange' },
      { id: 'dupes', name: 'Duplicates', detail: 'Dedupe (account, clOrdId)', tone: 'green' },
      { id: 'gc', name: 'Java GC', detail: 'Allocation-free, pools, ZGC', tone: 'violet' },
      { id: 'floats', name: 'Floats for prices', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Mistakes: the book in a database, locked multi-threaded matching, acking before durable.',
  },
})

export const orderMatching: TechnicalTopic = {
  kind: 'technical',
  id: 'order-matching',
  title: 'Order Matching',
  summary: 'An exchange’s matching engine: price-time priority, a sequenced journal, and a deterministic single-threaded core.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Limit and market orders, cancel and amend; match by **price-time priority** (best price first, then earliest); emit fills to both parties and to clearing; publish book depth and trades; pre-trade risk checks. **Deterministic and fair**, no lost or duplicated orders, microsecond to low-millisecond latency, a full audit trail, fast recovery.\n\n10,000 symbols, each its own book; 1M order messages/s at peak (mostly cancels and amends), the busiest symbol 50–100k/s; books of thousands of orders fit in memory.',
      callout: { kind: 'key-idea', text: 'Shard by instrument; within one, process every order sequentially in one thread from an ordered, durable log.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'book',
      heading: 'The order book',
      explanation:
        'Per symbol: **bids** sorted by price descending, **asks** ascending. Each price level is a **FIFO queue** (time priority). A **hash map from order ID to its node** gives O(1) cancels. Price levels in a red-black tree or skip list, or for tick-sized prices an array indexed by price; doubly linked lists per level.\n\nPrices and quantities are **integers** (ticks, cents), never floats. Orders arrive over FIX, or WebSocket/REST for crypto.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{ "type": "NEW", "clOrdId": "c-881", "account": "a_42", "symbol": "BHP", "side": "BUY",
  "orderType": "LIMIT", "price": 4550, "qty": 300, "tif": "GTC" }   // price in cents
{ "type": "FILL", "orderId": "o_9", "tradeId": "t_77", "price": 4549, "qty": 200, "leaves": 100 }`,
      },
    },
    {
      id: 'pipeline',
      heading: 'Architecture and matching',
      explanation:
        'Gateways validate; risk approves; a **sequencer** gives each order a global position in a replicated input journal; the engine (one per symbol group) processes it in order; outputs feed execution reports, market data, clearing and the ledger.\n\n**Buy 300 at 45.50**: walk the asks from the lowest while price ≤ 45.50, filling FIFO, a trade per fill; any remainder rests on the bid side at 45.50, behind earlier orders at that price.\n\n**Why one thread?** Each order’s outcome depends on the book the previous one left. No locks, data in cache, no I/O in the hot loop: millions of events a second, more predictably than threads fighting over locks (the **LMAX Disruptor** insight).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'standby',
      heading: 'Deep dive: determinism and recovery',
      explanation:
        'The state after N events is always the same. So: **recovery** = latest snapshot + replay; a **hot standby** consumes the same journal and takes over in milliseconds; any day can be **replayed** for audit and debugging.\n\nThe engine must avoid non-determinism: **no wall-clock reads** (timestamps come from the sequencer), no random numbers, no iteration over unordered hash maps.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'durability',
      heading: 'Durability, risk, market data, fairness',
      explanation:
        'An order is accepted only once it’s in the replicated journal (a quorum’s memory, disk asynchronously); only then is it acknowledged. That’s the main latency cost, where Aeron and kernel-bypass networking matter.\n\n**Pre-trade risk** runs before sequencing against an in-memory view of balances that reserves funds for open orders. **Market data**: incremental book updates and trades via multicast or WebSocket, with sequence numbers so subscribers detect gaps and request snapshots. **Fairness**: one sequencer decides order; some venues add speed bumps or batch auctions.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'Throughput → shard by instrument. One very hot symbol → you can’t split a book: optimise the hot loop (pre-allocated objects, no GC pauses). Journal node failure → Raft-style quorum (Aeron Cluster). Duplicates → dedupe on `(account, clOrdId)` at the gateway. Slow consumers → the output journal decouples them. **Java GC** → allocation-free hot path, object pools, ZGC, or C++/Rust.\n\nVertical, single-threaded design for determinism and latency; synchronous replication before ack for safety.\n\n**Common mistakes**: the book in a database; floats for prices; multi-threaded matching with locks; acking before durable; wall-clock time in the engine.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-match-priority',
      prompt: 'What is price-time priority?',
      options: [
        'Best price first; at the same price, the earliest order first',
        'Largest order first',
        'Random among equal prices',
        'Newest order first',
      ],
      answer: 'Best price first; at the same price, the earliest order first',
      explanation: 'Each price level is a FIFO queue.',
      stepId: 'requirements',
    },
    {
      id: 'di-match-cancel',
      prompt: 'Which structure gives O(1) cancels?',
      options: ['A hash map from order ID to its node in the price-level list', 'Scanning the book', 'A sorted array of all orders', 'A database index'],
      answer: 'A hash map from order ID to its node in the price-level list',
      explanation: 'Doubly linked lists per level make removal O(1).',
      stepId: 'book',
    },
    {
      id: 'di-match-thread',
      prompt: 'Why is matching within one symbol single-threaded?',
      options: [
        'Each order depends on the book the previous left; one lock-free thread is faster and more predictable',
        'Threads aren’t available',
        'To save memory',
        'Regulators require it',
      ],
      answer: 'Each order depends on the book the previous left; one lock-free thread is faster and more predictable',
      explanation: 'The LMAX Disruptor insight.',
      stepId: 'pipeline',
    },
    {
      id: 'di-match-rest',
      prompt: 'A buy limit at 45.50 for 300 fills 200. What happens to the other 100?',
      options: [
        'It rests on the bid side at 45.50, behind earlier orders at that price',
        'It’s cancelled',
        'It fills at any price',
        'It jumps to the front of the queue',
      ],
      answer: 'It rests on the bid side at 45.50, behind earlier orders at that price',
      explanation: 'Time priority within the price level.',
      stepId: 'pipeline',
    },
    {
      id: 'di-match-clock',
      prompt: 'Why must the engine never read the wall clock?',
      options: [
        'It would break determinism, so replay and the standby could diverge',
        'Clocks are slow',
        'It’s a security risk',
        'Time zones',
      ],
      answer: 'It would break determinism, so replay and the standby could diverge',
      explanation: 'Timestamps come from the sequencer.',
      stepId: 'standby',
    },
    {
      id: 'di-match-crash',
      prompt: 'The engine crashes mid-trade. How do you recover without losing or duplicating fills?',
      options: [
        'A hot standby replaying the same journal continues from the last sequence number',
        'Restart and re-ask traders',
        'Read the book from a database',
        'Cancel all orders',
      ],
      answer: 'A hot standby replaying the same journal continues from the last sequence number',
      explanation: 'Or load a snapshot and replay.',
      stepId: 'standby',
    },
    {
      id: 'di-match-ack',
      prompt: 'When is an order acknowledged?',
      options: ['Once it’s in the replicated input journal', 'When it reaches the gateway', 'When it’s matched', 'At end of day'],
      answer: 'Once it’s in the replicated input journal',
      explanation: 'Acking before durable is a common mistake.',
      stepId: 'durability',
    },
    {
      id: 'di-match-gap',
      prompt: 'How do market data subscribers know they missed an update?',
      options: ['Sequence numbers reveal gaps, and they request a snapshot', 'They can’t', 'They poll the engine', 'Timestamps'],
      answer: 'Sequence numbers reveal gaps, and they request a snapshot',
      explanation: 'Feeds are incremental updates.',
      stepId: 'durability',
    },
  ],
}
