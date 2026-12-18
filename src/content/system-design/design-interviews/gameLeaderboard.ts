import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 18 — Game leaderboard.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const game: FlowNode = { id: 'game', name: 'Game', sub: 'server', tone: 'violet' }
const ingest: FlowNode = { id: 'ingest', name: 'Ingest', sub: 'validate', tone: 'orange' }
const history: FlowNode = { id: 'history', name: 'History', sub: 'truth', tone: 'green' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', tone: 'paper' }
const redis = (holds: string): FlowNode => ({ id: 'redis', name: 'Redis', sub: 'ZSETs', holds, tone: 'blue' })
const client: FlowNode = { id: 'client', name: 'Players', tone: 'violet' }
const readApi: FlowNode = { id: 'read', name: 'Read API', tone: 'orange' }
const topCache: FlowNode = { id: 'top', name: 'Top 100', sub: 'cached few s', holds: 'top', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'write-path': {
    title: 'Write path',
    nodes: [game, ingest, history, kafka, redis('ZADD')],
    arrows: [
      { from: 'game', to: 'ingest', label: 'match result' },
      { from: 'ingest', to: 'history', label: 'store, dedupe' },
      { from: 'ingest', to: 'kafka', label: 'publish' },
      { from: 'kafka', to: 'redis', label: 'ZADD GT to all boards', later: true },
    ],
    caption: 'Only trusted game servers report scores; Redis is a derived view of the history DB.',
  },
  'read-path': {
    title: 'Read path',
    nodes: [client, readApi, topCache, redis('ranks')],
    arrows: [
      { from: 'client', to: 'read', label: 'top 100, my rank' },
      { from: 'read', to: 'top', label: 'same for everyone' },
      { from: 'read', to: 'redis', label: 'ZREVRANK, O(log N)' },
    ],
    caption: 'The top 100 is cached for a few seconds; per-player ranks are logarithmic lookups.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: '100M players',
    scale: 'log',
    bars: [
      { id: 'writes', name: 'Submissions', value: 1200, label: '1,200/s', tone: 'green' },
      { id: 'reads', name: 'Reads', value: 50000, label: '≤ 50k/s', tone: 'blue' },
      { id: 'memory', name: 'Redis memory', value: 10000, label: '10 GB', tone: 'violet' },
    ],
    caption: 'Different units, one point: a Redis sorted set gives O(log N) ranks, and it all fits in memory.',
  },
})

const stack = stackVisual({
  'scaling-out': {
    title: 'Score-range buckets',
    layers: [
      { id: 'low', name: 'Bucket: 0–1k', note: 'Long tail: “top 12%”', tone: 'paper' },
      { id: 'mid', name: 'Bucket: 1k–5k', note: 'Rank = own + higher counts', tone: 'blue' },
      { id: 'high', name: 'Bucket: 5k–10k', tone: 'violet' },
      { id: 'top', name: 'Bucket: 10k+', note: 'Top 100 read from here', tone: 'green', focus: true },
    ],
    caption: 'Past one node: partition by score range. Exact ranks only matter near the top.',
  },
})

const board = boardVisual({
  'ties-windows': {
    title: 'Ties, windows, cheats',
    items: [
      { id: 'ties', name: 'Ties', detail: 'score × 10¹⁰ + (MAX_TS − ts)', tone: 'blue' },
      { id: 'windows', name: 'Windows', detail: 'One key each; freeze, reward, expire', tone: 'violet' },
      { id: 'friends', name: 'Friends', detail: 'ZMSCORE a small list, sort in app', tone: 'green' },
      { id: 'cheating', name: 'Client scores', detail: 'Server-authoritative only', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Earlier achievers rank higher on ties. Don’t merge dailies into weeklies at read time.',
  },
  'trade-offs': {
    title: 'Failures',
    items: [
      { id: 'reads', name: 'Read spikes at event end', detail: 'Cached top 100, replicas', tone: 'blue' },
      { id: 'writes', name: 'Write spikes', detail: 'Kafka, pipelined ZADDs', tone: 'orange' },
      { id: 'lost', name: 'Redis loses data', detail: 'Rebuild from the history DB', tone: 'rose' },
      { id: 'seasons', name: 'Seasons', detail: 'New keys; never reset in place', tone: 'violet' },
    ],
    caption: 'Redis is a rebuildable view, never the only copy.',
  },
})

export const gameLeaderboard: TechnicalTopic = {
  kind: 'technical',
  id: 'game-leaderboard',
  title: 'Game Leaderboard',
  summary: 'Exact ranks over 100M players with Redis sorted sets, then scaling, ties, time windows, friends and cheating.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Submit a score at match end; global top 100; my rank with the 10 above and below; friends and regional boards; daily, weekly and all-time; seasons that reset. Reads under ~100 ms; updates within seconds; trustworthy scores.\n\n100M players, 10M DAU × 10 matches ≈ 1,200 submissions/s (10k peak). 5,000–50,000 reads/s. ~100 bytes an entry × 100M ≈ **10 GB** in Redis.',
      callout: { kind: 'key-idea', text: 'A Redis sorted set gives O(log N) updates and ranks, and fits in memory.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API and commands',
      explanation:
        'The **game server**, not the client, reports scores after validating the match, idempotent by `matchId`, over mTLS. Boards are keyed per window: `global:alltime`, `global:week:2026-W51`, `au:day:2026-12-18`.\n\nLive boards in Redis with TTL after their window; score history in a durable DB as the source of truth for rebuilding and audits; profiles cached for hydrating names; finalised boards snapshotted.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `ZADD lb:global:week:2026-W51 GT 18450 p_42      # keep the higher score only
ZREVRANK lb:global:week:2026-W51 p_42           # 0-based rank, highest first
ZREVRANGE lb:global:week:2026-W51 0 99 WITHSCORES   # top 100
ZREVRANGE lb:... (rank-10) (rank+10) WITHSCORES # around me`,
      },
    },
    {
      id: 'write-path',
      heading: 'Write path',
      explanation:
        'A match ends; ingest validates it (plausible score, the match happened, the player was in it), writes history, and publishes. Updaters apply `ZADD … GT` to every relevant board: all-time, weekly, daily, regional.\n\n`COUNT(*) WHERE score > mine` is fine at 10,000 players and far too slow at 100M with thousands of requests a second. Redis implements a sorted set as a **skip list plus hash**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-path',
      heading: 'Read path',
      explanation:
        'The top 100 is identical for everyone, so cache it for a few seconds and serve millions of reads from memory. “My rank” and “around me” are per-player `ZREVRANK` / `ZREVRANGE` calls.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scaling-out',
      heading: 'Deep dive: beyond one node',
      explanation:
        'A sorted set lives on one shard; 100M entries fits one large node with read replicas. Beyond that: **score-range partitioning** (rank = rank within my bucket + counts of all higher buckets; top 100 from the highest buckets), **approximate ranks for the long tail** (“top 12%” from a score histogram; exact rank only matters near the top), and per-region boards as separate keys.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'ties-windows',
      heading: 'Ties, windows, friends, cheating',
      explanation:
        '**Ties**: earlier achiever ranks higher: `composite = score × 10^10 + (MAX_TS − timestamp)`, within double precision.\n\n**Windows**: one key per window; updaters write all active ones. At the end, freeze: snapshot, distribute rewards, let the key expire. Don’t merge dailies into weeklies at read time.\n\n**Friends**: lists are small, so `ZMSCORE` their scores and sort in the app; no sorted set per user.\n\n**Cheating**: never accept client scores; server-authoritative logic or replay validation, plausibility checks, anomaly detection, and `ZREM` plus rebuild.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Failures and trade-offs',
      explanation:
        'Read spikes at event end → cached top 100, replicas, per-client refresh limits. Write spikes → Kafka, pipelined `ZADD`s. **Redis loses data → rebuild from the history DB.** Memory → TTL on old windows, IDs only. Seasons → new keys, old ones frozen, never reset in place.\n\nExact ranks for the top, approximate for the tail; a few seconds of lag; Redis as a rebuildable view.\n\n**Common mistakes**: client-submitted scores; SQL ranks per request; forgetting ties and windows; Redis as the only copy.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-lb-count',
      prompt: 'Why is COUNT(*) WHERE score > x too slow for ranks?',
      options: [
        'It scans or walks a large index per request; at 100M players and thousands of reads a second it can’t keep up',
        'SQL can’t count',
        'It returns the wrong rank',
        'It needs a GPU',
      ],
      answer: 'It scans or walks a large index per request; at 100M players and thousands of reads a second it can’t keep up',
      explanation: 'A sorted set gives O(log N) rank.',
      stepId: 'write-path',
    },
    {
      id: 'di-lb-gt',
      prompt: 'What does ZADD … GT do?',
      options: ['Keeps the higher of the old and new score', 'Always overwrites', 'Adds the scores together', 'Rejects all updates'],
      answer: 'Keeps the higher of the old and new score',
      explanation: 'A worse match never lowers a player’s best.',
      stepId: 'api',
    },
    {
      id: 'di-lb-source',
      prompt: 'Who submits scores?',
      options: ['Authoritative game servers, after validating the match', 'The game client', 'Players by hand', 'The leaderboard API'],
      answer: 'Authoritative game servers, after validating the match',
      explanation: 'Client-submitted scores invite cheating.',
      stepId: 'api',
    },
    {
      id: 'di-lb-top',
      prompt: 'How is the top 100 served to millions of readers?',
      options: ['Cached for a few seconds, since it’s the same for everyone', 'One ZREVRANGE per reader', 'From the history DB', 'Computed in each client'],
      answer: 'Cached for a few seconds, since it’s the same for everyone',
      explanation: 'Per-player ranks still go to Redis.',
      stepId: 'read-path',
    },
    {
      id: 'di-lb-500m',
      prompt: 'The board has 500M players and won’t fit on one node. Which approach helps?',
      options: [
        'Score-range partitioning with per-bucket counts, and approximate ranks for the long tail',
        'Hash players across shards and sum ZREVRANKs',
        'A bigger TTL',
        'SQL instead',
      ],
      answer: 'Score-range partitioning with per-bucket counts, and approximate ranks for the long tail',
      explanation: 'Rank = rank in my bucket + counts of all higher buckets.',
      stepId: 'scaling-out',
    },
    {
      id: 'di-lb-ties',
      prompt: 'Two players have the same score. How does “earlier ranks higher” get implemented?',
      options: [
        'Encode time into a composite score: score × 10^10 + (MAX_TS − timestamp)',
        'Sort alphabetically',
        'Random order',
        'Store two sorted sets',
      ],
      answer: 'Encode time into a composite score: score × 10^10 + (MAX_TS − timestamp)',
      explanation: 'Kept within the precision limits of a double.',
      stepId: 'ties-windows',
    },
    {
      id: 'di-lb-friends',
      prompt: 'How do you show a friends leaderboard efficiently?',
      options: [
        'Fetch friends’ scores with ZMSCORE and sort in the app',
        'Maintain a sorted set per user',
        'Scan the global board',
        'Ask friends for their scores',
      ],
      answer: 'Fetch friends’ scores with ZMSCORE and sort in the app',
      explanation: 'Friend lists are only hundreds long.',
      stepId: 'ties-windows',
    },
    {
      id: 'di-lb-recover',
      prompt: 'Redis loses its data. How do you recover?',
      options: ['Rebuild the boards by replaying the score history DB', 'Ask players to replay', 'Start from zero', 'Restore from the CDN'],
      answer: 'Rebuild the boards by replaying the score history DB',
      explanation: 'Redis is a derived, rebuildable view.',
      stepId: 'trade-offs',
    },
  ],
}
