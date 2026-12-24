import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 12 — Ride sharing.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const driverApp: FlowNode = { id: 'driver', name: 'Drivers', sub: 'every 4 s', tone: 'violet' }
const gateway: FlowNode = { id: 'gw', name: 'Gateway', sub: 'WebSocket', tone: 'orange' }
const location: FlowNode = { id: 'loc', name: 'Location', tone: 'blue' }
const geo = (holds: string): FlowNode => ({ id: 'geo', name: 'Geo index', sub: 'per city', holds, tone: 'green' })
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'history', tone: 'paper' }
const match = (n: number): FlowNode => ({ id: `m${n}`, name: `Matcher ${n}`, tone: 'blue' })
const status = (holds: string): FlowNode => ({ id: 'status', name: 'Driver 7', sub: 'status', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  firehose: {
    title: 'The location firehose',
    nodes: [driverApp, gateway, location, geo('cells'), kafka],
    arrows: [
      { from: 'driver', to: 'gw', label: '500k pings/s' },
      { from: 'gw', to: 'loc', label: 'batched' },
      { from: 'loc', to: 'geo', label: 'overwrite, TTL' },
      { from: 'loc', to: 'kafka', label: 'persist async', later: true },
    ],
    caption: 'Locations are ephemeral: kept in memory, sharded by city, persisted to Kafka for history.',
  },
  'double-assign': {
    title: 'Never double-assign',
    nodes: [match(1), status('OFFERED'), match(2)],
    arrows: [
      { from: 'm1', to: 'status', label: 'CAS AVAILABLE→OFFERED' },
      { from: 'm2', to: 'status', label: 'CAS AVAILABLE→OFFERED' },
      { from: 'status', to: 'm1', label: 'won', tone: 'green' },
      { from: 'status', to: 'm2', label: 'lost: next driver', tone: 'rose' },
    ],
    caption: 'The offer is an atomic compare-and-set on the driver’s status; only one matcher wins.',
  },
  flow: {
    title: 'Request and match',
    nodes: [
      { id: 'rider', name: 'Rider', tone: 'violet' },
      { id: 'trip', name: 'Trip', holds: 'REQ', tone: 'blue' },
      { id: 'match', name: 'Matching', sub: 'rank by ETA', tone: 'orange' },
      { id: 'driver', name: 'Driver', holds: 'OFFERED', tone: 'green' },
    ],
    arrows: [
      { from: 'rider', to: 'trip', label: 'POST /trips' },
      { from: 'trip', to: 'match', label: 'find drivers' },
      { from: 'match', to: 'driver', label: 'offer: 15 s' },
      { from: 'driver', to: 'trip', label: 'accept: atomic', tone: 'green' },
    ],
    caption: 'Rank by road ETA, offer to the best; on decline or timeout, the next. Fare comes from the real route.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Writes vs rides',
    scale: 'log',
    bars: [
      { id: 'locations', name: 'Location pings', value: 500000, label: '500k/s', tone: 'orange' },
      { id: 'rides', name: 'Ride requests', value: 230, label: '230/s', tone: 'green' },
    ],
    caption: 'Locations: write-heavy and ephemeral, in memory. Trips and payments: low volume, strongly consistent.',
  },
})

const timeline = timelineVisual({
  'trip-state': {
    title: 'Trip state machine',
    events: [
      { id: 'req', at: 0.02, label: 'REQUESTED', tone: 'blue' },
      { id: 'match', at: 0.2, label: 'MATCHING', tone: 'blue' },
      { id: 'assigned', at: 0.4, label: 'ASSIGNED', tone: 'violet' },
      { id: 'arrived', at: 0.58, label: 'ARRIVED', tone: 'violet' },
      { id: 'progress', at: 0.78, label: 'IN_PROGRESS', tone: 'orange' },
      { id: 'done', at: 0.98, label: 'COMPLETED', tone: 'green' },
    ],
    caption: 'Every transition is a conditional update on the current state. CANCELLED and NO_DRIVERS are exits.',
  },
})

const board = boardVisual({
  'geo-index': {
    title: 'Geospatial indexes',
    items: [
      { id: 'geohash', name: 'Geohash', detail: 'Shared prefix ≈ nearby; check edges', tone: 'blue' },
      { id: 'quadtree', name: 'Quadtree', detail: 'Splits dense areas', tone: 'violet' },
      { id: 'h3', name: 'H3 hexagons', detail: 'Equal neighbour distance; surge cells', tone: 'orange' },
      { id: 'redis', name: 'Redis GEO', detail: 'GEOSEARCH by radius: often enough', tone: 'green' },
    ],
    caption: 'Query the rider’s cell plus neighbours, keep AVAILABLE drivers, rank by routing ETA.',
  },
  surge: {
    title: 'Surge, ETA, failures',
    items: [
      { id: 'surge', name: 'Surge per H3 cell', detail: 'Demand vs supply, smoothed, locked in', tone: 'orange' },
      { id: 'eta', name: 'ETA', detail: 'Road routing + live traffic + ML', tone: 'blue' },
      { id: 'geo', name: 'Geo node fails', detail: 'Rebuilt in seconds from pings', tone: 'green' },
      { id: 'signal', name: 'Driver loses signal', detail: 'Trip state lives on the server', tone: 'violet' },
      { id: 'payment', name: 'Payment fails', detail: 'Trip still done; retry async', tone: 'rose' },
    ],
    caption: 'Mistakes: pings in a relational DB, scanning all drivers, straight-line matching, offers without TTL.',
  },
})

export const rideSharing: TechnicalTopic = {
  kind: 'technical',
  id: 'ride-sharing',
  title: 'Ride Sharing',
  summary: 'A location firehose, fast nearest-driver search, never double-assigning a driver, and a strict trip state machine.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Drivers stream location; riders see nearby cars, ETA and fare, then request; the trip is offered to a nearby driver who accepts or declines; live tracking; completion, surge pricing, payment, ratings. Match within seconds; locations visible within ~1–2 s; **a driver is never assigned two trips at once**.\n\n2M online drivers pinging every 4 s ≈ **500k location writes/s**. 20M rides a day ≈ 230/s (2k peak). Tens of thousands of nearby-driver queries/s.',
      callout: {
        kind: 'key-idea',
        text: 'Locations: write-heavy and ephemeral, in memory. Trips and payments: low volume, strongly consistent.',
      },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'trip-state',
      heading: 'API and the trip state machine',
      explanation:
        'Persistent connections (WebSocket or gRPC stream) for live updates; REST for requests (`POST /trips` with an idempotency key, then accept, arrived, start, complete, cancel).\n\n`REQUESTED → MATCHING → DRIVER_ASSIGNED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED → PAID`, with `CANCELLED` and `NO_DRIVERS` exits. **Every transition is a conditional update on the current state.**\n\nLive locations in an in-memory geo index (Redis GEO) with TTL; driver status in Redis; trips in a relational DB sharded by city; location history via Kafka.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'firehose',
      heading: 'Location ingestion',
      explanation:
        '500k writes/s is fine in memory if partitioned: shard the geo index **by city or region**, since cities are natural, independent partitions. Clients batch and compress pings; the server drops updates that barely moved.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'flow',
      heading: 'Request and match',
      explanation:
        '1 The trip service creates `REQUESTED` and calls matching. 2 Matching finds available drivers within a radius, **ranks by ETA** (road distance, not straight-line), and offers to the best, marking them `OFFERED`. 3 ~15 s to accept; on decline or timeout, the next. 4 On accept, atomically set the driver `ON_TRIP` and the trip `DRIVER_ASSIGNED`. 5 At completion, the fare comes from the actual route.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'geo-index',
      heading: 'Deep dive: geospatial indexing',
      explanation:
        'You can’t scan 2M drivers. Divide the map into cells. **Geohash**: interleaved lat/lng bits; shared prefix ≈ nearby; rectangles; check neighbours at edges. **Quadtree**: splits dense areas; adapts to density. **H3** (Uber’s hexagons): equal distance to all neighbours; good for surge per cell. **Redis GEO**: `GEOSEARCH` by radius; good enough for many designs.\n\nQuery the rider’s cell plus neighbours (an H3 k-ring), keep `AVAILABLE` drivers, then rank by ETA from a routing engine.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'double-assign',
      heading: 'Deep dive: never double-assign',
      explanation:
        'Two riders’ matching both pick the same driver. Make the offer an **atomic compare-and-set** on driver status (`AVAILABLE → OFFERED` only if still `AVAILABLE`), with a Redis Lua script or a conditional DB write. Offers carry a **TTL**, so a crashed matcher’s offer reverts the driver to `AVAILABLE`.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'surge',
      heading: 'Surge, ETA, failures',
      explanation:
        '**Surge**: stream demand (requests) and supply (available drivers) per H3 cell over a short window, compute a multiplier, smooth it to avoid flapping, and **lock the quoted price** into the estimate. **ETA**: road routing (OSRM, Valhalla) with live traffic and ML correction.\n\nGeo node fails → rebuilt in seconds from the next pings. Driver loses signal → trip state is on the server; app resyncs. Payment fails → trip is complete regardless; retry asynchronously.\n\n**Common mistakes**: every ping in a relational DB; scanning all drivers; straight-line matching only; no TTL on offers.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-ride-writes',
      prompt: 'About how many location writes per second do 2M drivers pinging every 4 s make?',
      options: ['About 500k', 'About 50M', 'About 2M', 'About 8k'],
      answer: 'About 500k',
      explanation: '2M ÷ 4 = 500k.',
      stepId: 'requirements',
    },
    {
      id: 'di-ride-store',
      prompt: 'Where should live driver locations live?',
      options: [
        'The rider’s phone',
        'An in-memory geo index sharded by city, with TTL',
        'S3',
        'A relational table with one row per ping',
      ],
      answer: 'An in-memory geo index sharded by city, with TTL',
      explanation: 'They’re ephemeral and overwritten every few seconds; history goes through Kafka.',
      stepId: 'firehose',
    },
    {
      id: 'di-ride-transition',
      prompt: 'How is each trip state transition made safe?',
      options: ['Last write wins', 'A conditional update on the current state', 'Client-side checks', 'A nightly batch'],
      answer: 'A conditional update on the current state',
      explanation: 'The trip is the central, strongly consistent entity.',
      stepId: 'trip-state',
    },
    {
      id: 'di-ride-eta',
      prompt: 'Why rank candidate drivers by ETA rather than straight-line distance?',
      options: ['Straight-line can’t be computed', 'ETA is cheaper', 'Riders prefer far drivers', 'Rivers and one-way streets make straight-line nearest often wrong'],
      answer: 'Rivers and one-way streets make straight-line nearest often wrong',
      explanation: 'Pre-filter to a few candidates, since each ETA is a routing call.',
      stepId: 'flow',
    },
    {
      id: 'di-ride-h3',
      prompt: 'What advantage do H3 hexagons have?',
      options: ['They store routes', 'Equal distance to all neighbours, good for per-cell supply and demand', 'They’re rectangular', 'They need no index'],
      answer: 'Equal distance to all neighbours, good for per-cell supply and demand',
      explanation: 'Query the rider’s cell plus a k-ring of neighbours.',
      stepId: 'geo-index',
    },
    {
      id: 'di-ride-double',
      prompt: 'Two riders request at the same moment and the same driver is closest. What prevents a double assignment?',
      options: [
        'A random tie-break in the app',
        'Nothing; both get the driver',
        'Asking the driver to choose',
        'An atomic compare-and-set of the driver from AVAILABLE to OFFERED',
      ],
      answer: 'An atomic compare-and-set of the driver from AVAILABLE to OFFERED',
      explanation: 'Only the winner proceeds; the other tries the next driver.',
      stepId: 'double-assign',
    },
    {
      id: 'di-ride-offer-ttl',
      prompt: 'The matching service crashes mid-offer. Why isn’t the driver stuck as OFFERED?',
      options: ['The driver must log out', 'An admin resets them', 'They are stuck', 'Offers carry a TTL and revert to AVAILABLE'],
      answer: 'Offers carry a TTL and revert to AVAILABLE',
      explanation: 'The trip then retries matching.',
      stepId: 'double-assign',
    },
    {
      id: 'di-ride-surge',
      prompt: 'How is the surge multiplier kept from flapping, and what does the rider pay?',
      options: [
        'It’s fixed per city',
        'It’s set by drivers',
        'It changes every second and the rider pays the final rate',
        'It’s smoothed over time, and the quoted price is locked into the accepted estimate',
      ],
      answer: 'It’s smoothed over time, and the quoted price is locked into the accepted estimate',
      explanation: 'Computed from supply and demand per H3 cell.',
      stepId: 'surge',
    },
  ],
}
