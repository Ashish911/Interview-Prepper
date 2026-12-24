import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 8 — Ticket flash sale.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const fans: FlowNode = { id: 'fans', name: '5M fans', tone: 'violet' }
const cdn: FlowNode = { id: 'cdn', name: 'CDN + WAF', sub: 'static page', tone: 'orange' }
const room = (holds: string): FlowNode => ({ id: 'room', name: 'Waiting room', holds, tone: 'orange' })
const booking: FlowNode = { id: 'booking', name: 'Booking', tone: 'blue' }
const seats = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'seats', name: 'Seat A12', sub: 'Postgres', holds, tone })
const buyer = (n: number): FlowNode => ({ id: `b${n}`, name: `Buyer ${n}`, tone: 'violet' })

const frames: Record<string, FlowFrame> = {
  admission: {
    title: 'Control admission',
    nodes: [fans, cdn, room('queue'), booking],
    arrows: [
      { from: 'fans', to: 'cdn', label: '500k+ req/s' },
      { from: 'cdn', to: 'room', label: 'join, get position' },
      { from: 'room', to: 'booking', label: 'admit 2,000/min', tone: 'green' },
    ],
    caption: 'The waiting room turns an uncontrollable spike into a flow the booking core can handle.',
  },
  'atomic-hold': {
    title: 'Same seat, same millisecond',
    nodes: [buyer(1), seats('HELD'), buyer(2)],
    arrows: [
      { from: 'b1', to: 'seats', label: 'UPDATE … WHERE AVAILABLE' },
      { from: 'b2', to: 'seats', label: 'UPDATE … WHERE AVAILABLE' },
      { from: 'seats', to: 'b1', label: '1 row: 8-min hold', tone: 'green' },
      { from: 'seats', to: 'b2', label: '0 rows: 409', tone: 'rose' },
    ],
    caption: 'A conditional update: exactly one buyer changes the row, so a seat can’t sell twice.',
  },
  expiry: {
    title: 'Hold expires',
    nodes: [buyer(1), seats('FREE'), { id: 'worker', name: 'Expiry', sub: 'every few s', tone: 'paper' }],
    arrows: [
      { from: 'b1', to: 'b1', label: 'payment fails' },
      { from: 'worker', to: 'seats', label: 'release expired hold', later: true },
    ],
    caption: 'A failed or slow payment just lets the hold lapse, and the seat goes back on sale.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Arrivals vs sales',
    scale: 'log',
    bars: [
      { id: 'edge', name: 'Edge requests', value: 500000, label: '500k/s', tone: 'rose' },
      { id: 'purchases', name: 'Purchases', value: 40, label: '40/s', tone: 'green' },
    ],
    caption: '5M fans in a minute, 50,000 seats sold over 20 minutes. Control admission, then make holds atomic.',
  },
})

const board = boardVisual({
  'ga-bots': {
    title: 'GA and bots',
    items: [
      { id: 'decr', name: 'GA counter', detail: 'Redis DECR per tier; reject below 0', tone: 'blue' },
      { id: 'shards', name: 'Inventory shards', detail: 'Split into 500s to spread contention', tone: 'blue' },
      { id: 'captcha', name: 'CAPTCHA, proof-of-work', detail: 'At queue join', tone: 'orange' },
      { id: 'limits', name: 'One spot per account+card', detail: 'Checked with the hold', tone: 'violet' },
      { id: 'random', name: 'Randomised positions', detail: 'Hammering at T+0 buys nothing', tone: 'green' },
    ],
    caption: 'Write the order after the counter, and reconcile.',
  },
})

const compare = compareVisual({
  'trade-offs': {
    title: 'Two halves',
    sides: [{ name: 'Browse', holds: 'map', tone: 'green' }, { name: 'Buy', holds: 'hold', tone: 'rose' }],
    rows: [
      { id: 'what', label: 'What', values: ['Pages, seat map', 'Holds and sales'] },
      { id: 'consistency', label: 'Consistency', values: ['Eventual', 'Strong'] },
      { id: 'scale', label: 'Scales by', values: ['Out, freely', 'Admission control'] },
      { id: 'fail', label: 'Waiting room fails', values: ['—', 'Fail closed: pause'] },
    ],
    caption: 'One event fits one Postgres primary. Mistakes: check-then-write, locks across payment, ignoring bots.',
  },
})

export const ticketFlashSale: TechnicalTopic = {
  kind: 'technical',
  id: 'ticket-flash-sale',
  title: 'Ticket Flash Sale',
  summary: '5 million fans for 50,000 seats: control admission with a waiting room, then never oversell with atomic holds.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Browse the event and seat map, hold seats for a few minutes, pay, get tickets, released holds return to sale, at most 4 tickets each. **Never sell one seat twice** (hard requirement), fair to fans, resistant to bots, and no meltdown at T+0. Payment is slow and can fail.\n\n5M fans in the first minute ≈ 80k arrivals/s, **500k+ requests/s** at the edge with refreshes. But 50,000 seats sold over ~20 minutes is only **~40 purchases/s**.',
      callout: { kind: 'key-idea', text: 'Control admission first, then make the seat reservation atomic.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'model',
      heading: 'Seats as a state machine',
      explanation:
        '`AVAILABLE → HELD (holdId, expiresAt) → SOLD`, or `HELD → AVAILABLE` on expiry or cancellation. Tables: `seats` keyed by (event, seat) with status, hold, order and version; `holds`; `orders`; and `user_limits` enforcing the max of 4.\n\nAPI: join the queue and poll for admission; read the cached seat map; `POST /holds` (needs the access token) returns 201 or **409 seats taken**; `POST /orders` with an idempotency key.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `UPDATE seats
SET status = 'HELD', hold_id = :holdId, hold_expires_at = now() + interval '8 minutes'
WHERE event_id = :eventId AND seat_id = ANY(:seatIds)
  AND (status = 'AVAILABLE' OR (status = 'HELD' AND hold_expires_at < now()));
-- succeed only if rows updated = seats requested; otherwise roll back`,
      },
    },
    {
      id: 'admission',
      heading: 'The waiting room',
      explanation:
        'Fans load a static page from the CDN and join. Positions are **random among everyone who joined before the start**, then first-come. The room admits at a rate tuned to the booking system’s measured capacity, issuing a **signed, short-lived access token** bound to the session. Managed (Queue-it, Cloudflare Waiting Room) or custom (a Redis sorted set of queue tokens).\n\nIt’s the most important component.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'atomic-hold',
      heading: 'Deep dive: never oversell',
      explanation:
        '**Read, then write** races: both see AVAILABLE. **`SELECT … FOR UPDATE`** is correct, if locks last only for the transaction. **Conditional update** (`WHERE status = \'AVAILABLE\'`, check rows affected): correct, simple, fast; **preferred**. **Redis Lua**: very fast, needs reconciliation with the DB of record. **Single-writer queue per event**: correct and fair, throughput limited.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'watch-out', text: 'Never hold a database lock while waiting for payment. The hold, with an expiry, is the business lock.' },
    },
    {
      id: 'expiry',
      heading: 'Holds, payment and expiry',
      explanation:
        'On payment success, seats become `SOLD`; on failure or timeout, the 8-minute hold expires. A worker releases expired holds every few seconds, and the atomic update also treats expired holds as available, so a **delayed worker never blocks sales**. Seat-map changes are pushed to Redis and clients (SSE).\n\nPaid but hold expired (a rare race): refund automatically, or extend holds while a payment is in flight.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ga-bots',
      heading: 'General admission and bots',
      explanation:
        '**General admission**: a counter per tier with Redis `DECR` (reject below zero), or inventory pre-split into shards of 500 to spread contention; write the order afterwards and reconcile.\n\n**Bots**: CAPTCHA or proof-of-work at queue join, verified accounts, one position per account and card, limits checked in the same transaction as the hold, device fingerprinting. Randomised early positions remove the advantage of hammering at T+0.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'Split a **read-heavy, eventually consistent** part (pages, seat map) that scales out freely from a **small, strongly consistent** part (holds and sales) that is protected. One event’s seats fit one Postgres primary; shard by `event_id` across events. Booking is stateless; holds live in the DB. Waiting room fails → **fail closed** (pause sales).\n\nTrade-offs: strong consistency at the cost of throughput (fine at ~40/s); a slightly stale map; fairness at the cost of 30+ minute waits.\n\n**Common mistakes**: check-then-write races; DB locks across payment; scaling the booking DB instead of controlling admission; ignoring bots.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'di-tix-rate',
      prompt: 'Roughly how many actual purchases per second does the sale need?',
      options: ['About 5 million', 'About 40', 'About 500,000', 'About 80,000'],
      answer: 'About 40',
      explanation: '50,000 seats over ~20 minutes. The challenge is the 5M people, not the writes.',
      stepId: 'requirements',
    },
    {
      id: 'di-tix-race',
      prompt: 'Why is “SELECT the status, then UPDATE” wrong?',
      options: [
        'It needs Redis',
        'Two buyers can both read AVAILABLE and both buy',
        'It’s too slow',
        'SELECT can’t read status',
      ],
      answer: 'Two buyers can both read AVAILABLE and both buy',
      explanation: 'Use a conditional update and check the rows affected.',
      stepId: 'atomic-hold',
    },
    {
      id: 'di-tix-conditional',
      prompt: 'Two buyers click seat A12 in the same millisecond. With a conditional update, what happens?',
      options: [
        'One updates the row and gets a hold; the other updates 0 rows and gets 409',
        'Neither gets it',
        'The database crashes',
        'Both get the seat',
      ],
      answer: 'One updates the row and gets a hold; the other updates 0 rows and gets 409',
      explanation: 'The WHERE clause is the guard.',
      stepId: 'atomic-hold',
    },
    {
      id: 'di-tix-lock-payment',
      prompt: 'Why not lock the seat row until payment completes?',
      options: [
        'Payment takes seconds and can fail; the hold with an expiry is the business lock',
        'It’s faster to lock',
        'It would oversell',
        'Locks are illegal in Postgres',
      ],
      answer: 'Payment takes seconds and can fail; the hold with an expiry is the business lock',
      explanation: 'Database locks should last only for a short transaction.',
      stepId: 'atomic-hold',
    },
    {
      id: 'di-tix-room',
      prompt: 'What is the waiting room’s job?',
      options: [
        'Admit fans at the rate the booking system can handle',
        'Process payments',
        'Sell tickets faster',
        'Cache the seat map',
      ],
      answer: 'Admit fans at the rate the booking system can handle',
      explanation: 'It issues signed, short-lived access tokens.',
      stepId: 'admission',
    },
    {
      id: 'di-tix-fair',
      prompt: 'How does the waiting room remove the advantage of hammering at exactly T+0?',
      options: [
        'It blocks everyone at T+0',
        'Positions are random among everyone who joined before the start',
        'It lets the fastest connection in first',
        'It sells to the highest bidder',
      ],
      answer: 'Positions are random among everyone who joined before the start',
      explanation: 'Then first-come after that.',
      stepId: 'admission',
    },
    {
      id: 'di-tix-worker-late',
      prompt: 'The expiry worker is delayed. Are expired seats stuck?',
      options: [
        'Yes, forever',
        'Only for VIP seats',
        'Yes, until the worker runs',
        'No: the atomic update treats expired holds as available',
      ],
      answer: 'No: the atomic update treats expired holds as available',
      explanation: 'A delayed worker never blocks sales.',
      stepId: 'expiry',
    },
    {
      id: 'di-tix-room-fail',
      prompt: 'The waiting room fails. What should happen?',
      options: ['Fail closed: pause sales', 'Let everyone straight through', 'Restart the database', 'Sell randomly'],
      answer: 'Fail closed: pause sales',
      explanation: 'Letting the flood through would melt the booking core.',
      stepId: 'trade-offs',
    },
  ],
}
