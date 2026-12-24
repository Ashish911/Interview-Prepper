import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 25 — Hotel booking.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const guest = (n: number): FlowNode => ({ id: `g${n}`, name: `Guest ${n}`, tone: 'violet' })
const nights = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'inv', name: 'Jan 10–12', sub: '3 night rows', holds, tone })
const traveller: FlowNode = { id: 'traveller', name: 'Traveller', tone: 'violet' }
const search: FlowNode = { id: 'search', name: 'Search', sub: 'cached', holds: 'stale', tone: 'orange' }
const booking: FlowNode = { id: 'booking', name: 'Booking', tone: 'blue' }
const db: FlowNode = { id: 'db', name: 'Inventory', sub: 'by hotel', tone: 'green' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'CDC', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  split: {
    title: 'Search vs booking',
    nodes: [traveller, search, booking, db, kafka],
    arrows: [
      { from: 'traveller', to: 'search', label: '1,000 searches' },
      { from: 'traveller', to: 'booking', label: '1 booking' },
      { from: 'booking', to: 'db', label: 're-check, hold', tone: 'green' },
      { from: 'kafka', to: 'search', label: 'update index', later: true },
    ],
    caption: 'Search may lag a few seconds; the booking path re-checks the source of truth.',
  },
  'last-room': {
    title: 'Two guests, one last room',
    nodes: [guest(1), nights('held'), guest(2)],
    arrows: [
      { from: 'g1', to: 'inv', label: 'hold all 3 nights' },
      { from: 'g2', to: 'inv', label: 'hold all 3 nights' },
      { from: 'inv', to: 'g1', label: '3 rows: HELD', tone: 'green' },
      { from: 'inv', to: 'g2', label: 'short a night: rollback', tone: 'rose' },
    ],
    caption: 'Row locks serialise the two; the second finds one night full and rolls back every night.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Look to book',
    scale: 'log',
    bars: [
      { id: 'bookings', name: 'Bookings/day', value: 1_000_000, label: '1M', tone: 'green' },
      { id: 'searches', name: 'Searches/day', value: 50_000_000, label: '50M', tone: 'blue' },
      { id: 'rows', name: 'Inventory rows', value: 3_600_000_000, label: '3.6B', tone: 'violet' },
    ],
    caption: 'Searches outnumber real bookings by a huge margin: serve search from a cached index; keep booking strict.',
  },
})

const board = boardVisual({
  'search-detail': {
    title: 'The tricky parts',
    items: [
      { id: 'nights', name: 'Multi-night search', detail: 'Available every night: min over range', tone: 'blue' },
      { id: 'overbook', name: 'Overbooking', detail: 'Deliberate: a revenue rule', tone: 'violet' },
      { id: 'channels', name: 'Many channels', detail: 'Fast sync, buffer, confirm the last rooms', tone: 'orange' },
      { id: 'price', name: 'Price changed', detail: 'Re-quote and tell the user', tone: 'rose' },
    ],
    caption: 'The same rooms sell on many sites, synced with delays.',
  },
})

const compare = compareVisual({
  'trade-offs': {
    title: 'Hotel vs flash sale',
    sides: [{ name: 'Hotel', holds: 'many', tone: 'blue' }, { name: 'Flash sale', holds: 'few', tone: 'rose' }],
    rows: [
      { id: 'inventory', label: 'Inventory', values: ['Vast, spread over dates', 'Tiny'] },
      { id: 'demand', label: 'Demand', values: ['Steady', 'One instant, extreme'] },
      { id: 'hard', label: 'Hard part', values: ['Multi-night atomicity', 'Contention'] },
      { id: 'tool', label: 'Key tool', values: ['Re-check on booking', 'A waiting room'] },
    ],
    caption: 'Expired holds never block sales: an expiry worker plus expiry-aware updates.',
  },
})

export const hotelBooking: TechnicalTopic = {
  kind: 'technical',
  id: 'hotel-booking',
  title: 'Hotel Booking',
  summary: 'Fast, slightly stale availability search, and a strictly correct, atomic multi-night hold on per-night inventory.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Search by city, dates and guests with filters; availability and price per room type for the requested nights; hold, pay, confirm; cancel within policy; hotels manage inventory and rates, often via channel managers. Search under ~500 ms and may be stale; booking strongly consistent.\n\n1M hotels × ~5 room types × 730 nights ≈ **3.6B inventory rows**. 50M searches a day (5,000/s peak) against 1M bookings: a **look-to-book ratio of ~1,000:1**.',
      callout: { kind: 'key-idea', text: 'Serve search from a denormalised, cached index; keep booking small and strictly correct.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'model',
      heading: 'Inventory per room type per night',
      explanation:
        'Model inventory as a **count of available rooms per room type per night**, not individual rooms (`total_rooms`, `booked`, `held`, `overbook_allowance`, `version`). Rates per date and rate plan. Reservations snapshot the price and policy. A three-night booking must change three rows **atomically**.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `UPDATE room_type_inventory
SET held = held + 1
WHERE hotel_id = :h AND room_type_id = :rt
  AND date >= :checkIn AND date < :checkOut
  AND booked + held < total_rooms + overbook_allowance;
-- succeed only if updated rows = number of nights; otherwise roll back`,
      },
    },
    {
      id: 'split',
      heading: 'Search side and booking side',
      explanation:
        '**Search**: a geo + filter query on OpenSearch returns candidates with cached availability summaries; prices for the top results are refreshed from cache. **Booking**: re-check against the source of truth, place an atomic hold across all nights with an expiry, take payment, convert the hold to booked, confirm, and publish so the index and channel managers update. Shard inventory by `hotel_id`, so multi-night holds are single-shard transactions.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'last-room',
      heading: 'Deep dive: one last room',
      explanation:
        'Both requests run the conditional `UPDATE`; row-level locks serialise them; the second finds the condition false on at least one night and rolls back. Alternatives: optimistic locking on `version`, or `SELECT … FOR UPDATE` on the night rows **in date order** to avoid deadlocks. Never hold locks while waiting for payment: the hold, with an expiry, is the lock.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'search-detail',
      heading: 'Multi-night search, overbooking, channels',
      explanation:
        '“Available 10–13 January” means available on **every** night: store per-date availability and price in the index and take the minimum across the range at query time; cache popular destinations and dates.\n\n**Overbooking** is deliberate: hotels accept a few extra bookings for cancellations and no-shows, via `overbook_allowance` set by revenue management. A business rule, not a bug.\n\n**Multi-channel**: the same rooms sell on many sites, synced with delays. Fast two-way sync, a small **buffer** per channel, and confirmation with the hotel for the last few rooms.\n\n**Price changes** between search and checkout: re-quote and tell the user.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'The booking DB sees only real attempts. Stale search → the booking path re-checks; show “just sold out” gracefully. Expired holds never block sales: an expiry worker plus expiry-aware updates. Payment fails → release holds. Channel manager outage → queue updates, shrink buffers, alert the hotel.\n\nVersus a **ticket flash sale**: far more inventory spread across dates, steady demand and multi-night atomicity, against tiny inventory, one instant of extreme contention and a waiting room.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'di-hotel-ratio',
      prompt: 'What does a look-to-book ratio of ~1,000:1 imply?',
      options: [
        'Bookings need more servers than search',
        'Cache bookings',
        'Serve search from a cached index; the booking DB sees only real attempts',
        'Search must be strongly consistent',
      ],
      answer: 'Serve search from a cached index; the booking DB sees only real attempts',
      explanation: 'Search can lag a little; booking can’t.',
      stepId: 'requirements',
    },
    {
      id: 'di-hotel-counts',
      prompt: 'Why store counts per room type per night rather than individual rooms?',
      options: [
        'Individual rooms can’t be stored',
        'It’s simple and scalable; specific rooms are only assigned at check-in',
        'It’s required by channel managers',
        'Counts are encrypted',
      ],
      answer: 'It’s simple and scalable; specific rooms are only assigned at check-in',
      explanation: 'Guests book a type, not a room number.',
      stepId: 'model',
    },
    {
      id: 'di-hotel-atomic',
      prompt: 'How is a three-night booking made atomic?',
      options: [
        'Book the first night, then hope',
        'A nightly batch job',
        'One conditional UPDATE across the nights, succeeding only if all three rows update',
        'Three separate requests',
      ],
      answer: 'One conditional UPDATE across the nights, succeeding only if all three rows update',
      explanation: 'Otherwise the whole transaction rolls back.',
      stepId: 'model',
    },
    {
      id: 'di-hotel-last',
      prompt: 'Two users try to book the last room for overlapping dates. What happens?',
      options: [
        'Neither gets it',
        'Both get the room',
        'The hotel decides by email',
        'Row locks serialise them; the second finds a full night and rolls back',
      ],
      answer: 'Row locks serialise them; the second finds a full night and rolls back',
      explanation: 'Locking night rows in date order avoids deadlocks.',
      stepId: 'last-room',
    },
    {
      id: 'di-hotel-range',
      prompt: 'How do you search “available every night from the 10th to the 13th” quickly?',
      options: [
        'Per-date availability in the index, taking the minimum across the range at query time',
        'Only search one night',
        'Query the inventory DB per hotel',
        'Ask each hotel',
      ],
      answer: 'Per-date availability in the index, taking the minimum across the range at query time',
      explanation: 'Popular ranges are cached too.',
      stepId: 'search-detail',
    },
    {
      id: 'di-hotel-overbook',
      prompt: 'A hotel accepts 102 bookings for 100 rooms. Bug?',
      options: [
        'No: overbooking is a deliberate business rule via overbook_allowance',
        'Only on weekends',
        'Only if guests complain',
        'Yes, always',
      ],
      answer: 'No: overbooking is a deliberate business rule via overbook_allowance',
      explanation: 'Some guests cancel or don’t show.',
      stepId: 'search-detail',
    },
    {
      id: 'di-hotel-channels',
      prompt: 'The same room is sold on three websites. What reduces double booking?',
      options: [
        'Nothing can',
        'Only sell on one site',
        'Last-writer-wins',
        'Fast two-way sync, a small buffer per channel, and confirming the last few rooms with the hotel',
      ],
      answer: 'Fast two-way sync, a small buffer per channel, and confirming the last few rooms with the hotel',
      explanation: 'Channel managers push updates with delays.',
      stepId: 'search-detail',
    },
  ],
}
