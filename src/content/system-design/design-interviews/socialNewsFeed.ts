import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 5 — Social news feed.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const author: FlowNode = { id: 'author', name: 'Author', tone: 'violet' }
const posts: FlowNode = { id: 'posts', name: 'Post svc', tone: 'blue' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', tone: 'orange' }
const fanout: FlowNode = { id: 'fanout', name: 'Fan-out', sub: 'workers', tone: 'blue' }
const feeds = (holds: string): FlowNode => ({ id: 'feeds', name: 'Feeds', sub: 'Redis', holds, tone: 'green' })
const reader: FlowNode = { id: 'reader', name: 'Reader', tone: 'violet' }
const feedSvc: FlowNode = { id: 'feedsvc', name: 'Feed svc', tone: 'blue' }
const celeb: FlowNode = { id: 'celeb', name: 'Celebs', sub: 'cached', tone: 'paper' }
const rank: FlowNode = { id: 'rank', name: 'Ranking', tone: 'orange' }

const frames: Record<string, FlowFrame> = {
  'write-path': {
    title: 'Post: fan-out on write',
    nodes: [author, posts, kafka, fanout, feeds('+id')],
    arrows: [
      { from: 'author', to: 'posts', label: 'post' },
      { from: 'posts', to: 'kafka', label: 'PostCreated' },
      { from: 'kafka', to: 'fanout', label: 'consume', later: true },
      { from: 'fanout', to: 'feeds', label: 'push ID to followers', later: true },
    ],
    caption: 'The author gets an answer at once; workers push the post ID into active followers’ feeds.',
  },
  'read-path': {
    title: 'Read: merge and rank',
    nodes: [reader, feedSvc, feeds('500 ids'), celeb, rank],
    arrows: [
      { from: 'feedsvc', to: 'feeds', label: 'top N IDs' },
      { from: 'feedsvc', to: 'celeb', label: 'pull celebrities' },
      { from: 'feedsvc', to: 'rank', label: 'merge, hydrate, rank' },
      { from: 'feedsvc', to: 'reader', label: 'page + cursor', tone: 'green' },
    ],
    caption: 'Pre-computed IDs plus celebrity posts pulled on demand, hydrated from caches, then ranked.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: '200M daily users',
    scale: 'log',
    bars: [
      { id: 'posts', name: 'Posts', value: 2300, label: '2.3k/s', tone: 'green' },
      { id: 'reads', name: 'Feed reads', value: 23000, label: '23k/s', tone: 'blue' },
      { id: 'inserts', name: 'Feed inserts', value: 460000, label: '460k/s', tone: 'rose' },
    ],
    caption: '200 followers on average multiplies every post. Pre-compute feeds for most users, not celebrities.',
  },
})

const board = boardVisual({
  data: {
    title: 'API and data',
    items: [
      { id: 'posts', name: 'Posts', detail: 'Cassandra/DDB by Snowflake ID; S3 media', tone: 'blue' },
      { id: 'graph', name: 'Follow graph', detail: 'Both directions stored', tone: 'violet' },
      { id: 'feed', name: 'feed:{user_id}', detail: 'Redis sorted set of 500–1,000 post IDs', tone: 'green' },
      { id: 'counters', name: 'Counters', detail: 'Sharded in Redis, batched to the DB', tone: 'orange' },
      { id: 'cursor', name: 'Cursor pagination', detail: 'New posts shift offsets', tone: 'paper' },
    ],
    caption: 'Feeds hold only IDs, hydrated at read time, so an edit or delete is fixed in one place.',
  },
  details: {
    title: 'The rest of the feed',
    items: [
      { id: 'ranking', name: 'Ranking', detail: 'Candidates → light score → ML → filters', tone: 'violet' },
      { id: 'counters', name: 'Counters', detail: 'Buffer, shard hot ones, approximate', tone: 'orange' },
      { id: 'media', name: 'Media', detail: 'Pre-signed upload, async, CDN', tone: 'blue' },
      { id: 'follow', name: 'Follow / unfollow', detail: 'Backfill a few; filter at read time', tone: 'green' },
    ],
    caption: 'Each piece keeps the hot path small.',
  },
  scaling: {
    title: 'Scaling and failures',
    items: [
      { id: 'redis', name: 'Redis by user ID', detail: 'Replicas across AZs', tone: 'blue' },
      { id: 'kafka', name: 'Kafka buffers fan-out', detail: 'Workers on lag; active users first', tone: 'orange' },
      { id: 'celeb', name: 'Celebrity posts', detail: 'Cached heavily', tone: 'violet' },
      { id: 'lost', name: 'Lost cache shard', detail: 'Rebuild from the graph: slow, limited', tone: 'rose' },
    ],
    caption: 'Mistakes: pure push, full posts in feeds, offset paging, synchronous fan-out.',
  },
})

const compare = compareVisual({
  'push-pull': {
    title: 'Push vs pull',
    sides: [{ name: 'Push', holds: 'write', tone: 'blue' }, { name: 'Pull', holds: 'read', tone: 'green' }],
    rows: [
      { id: 'reads', label: 'Reads', values: ['O(1)', 'O(followees) + merge'], win: 0 },
      { id: 'writes', label: 'Writes', values: ['O(followers)', 'O(1)'], win: 1 },
      { id: 'celeb', label: '100M-follower post', values: ['100M writes', 'Cheap'], win: 1 },
      { id: 'hybrid', label: 'Hybrid uses it for', values: ['Normal accounts', 'Over 100k followers'] },
    ],
    caption: 'Push for most, pull for celebrities, merged at read time.',
  },
})

export const socialNewsFeed: TechnicalTopic = {
  kind: 'technical',
  id: 'social-news-feed',
  title: 'Social News Feed',
  summary: 'Fan-out is the problem: push for most accounts, pull for celebrities, and feeds that hold only post IDs.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Create posts, follow and unfollow, and a home feed of followed accounts’ posts, newest or ranked, with infinite scroll. Feed in under ~200 ms p99; **stale beats unavailable**; new posts in feeds within seconds.\n\n200M DAU, 1 post each a day ≈ 2,300 posts/s (10k peak); 10 feed reads each ≈ 23k reads/s (100k peak). Average 200 followers ≈ **460k feed inserts/s**; celebrities have up to 100M. Feeds of 500 IDs × 8 bytes for 200M users ≈ **800 GB** in Redis (only active users needed).',
      callout: { kind: 'key-idea', text: 'Pre-compute feeds for most users, but not for celebrities.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'data',
      heading: 'API and data',
      explanation:
        '`GET /api/v1/feed?cursor=…&limit=20` with **cursor pagination** (last post’s time and ID), since new posts shift offsets.\n\n**Posts**: Cassandra or DynamoDB keyed by a time-sortable Snowflake ID, plus a per-author index; media in S3. **Follow graph**: both directions stored. **Home feed**: a Redis sorted set per user, `feed:{user_id}`, capped at ~500–1,000. **Counters**: sharded in Redis, batched to the DB.\n\nThe feed stores **only post IDs**, hydrated at read time from a post cache, so feeds stay small and an edited or deleted post is fixed in one place.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'write-path',
      heading: 'Write path',
      explanation:
        'Save the post, publish `PostCreated`, return immediately. Fan-out workers page through followers and push the ID into each **active** follower’s feed; skip anyone inactive for 30 days and build theirs on demand.\n\nInsert the author’s own post into their feed **synchronously**: “I posted and can’t see it” feels broken.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'read-path',
      heading: 'Read path',
      explanation:
        'Fetch the top N IDs from `feed:{user}`, fetch recent posts from any celebrities the user follows, merge, hydrate from caches, rank, and return a page with a cursor. If ranking is down, fall back to chronological.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'push-pull',
      heading: 'Deep dive: push vs pull',
      explanation:
        '**Push** (fan-out on write): O(1) reads, O(followers) writes; a 100M-follower celebrity means 100M writes per post, and inactive users waste work. **Pull** (fan-out on read): O(1) writes, O(followees) queries and a merge on every read. **Hybrid**: push for normal accounts, pull for celebrities, with a threshold such as over **100k followers**.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'details',
      heading: 'Ranking, counters, media, follows',
      explanation:
        '**Ranking**: candidate generation (a few hundred) → light scoring → heavier ML on the top → diversity and policy filters. **Counters**: buffer increments and flush in batches; shard a hot counter into N sub-counters; approximate counts are fine. **Media**: pre-signed S3 uploads, async processing, served from a CDN. **Follow**: backfill a few recent posts; **unfollow**: filter at read time, clean up lazily.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scaling',
      heading: 'Scaling and failures',
      explanation:
        'Shard Redis by user ID with replicas across AZs. Kafka buffers fan-out spikes; autoscale workers on lag and serve active users first. Cache each celebrity’s recent posts heavily. Lost cache shard → rebuild from the follow graph and followees’ recent posts (slow path, rate-limited). Deleted posts: hydration skips missing IDs.\n\n**Common mistakes**: pure push with no celebrity handling; full post content in every feed; offset pagination; synchronous fan-out on the post request.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-feed-core',
      prompt: 'What is the central problem in a news feed?',
      options: [
        'Fan-out: one post must reach many followers’ feeds',
        'Storing images',
        'Password hashing',
        'Search ranking',
      ],
      answer: 'Fan-out: one post must reach many followers’ feeds',
      explanation: 'And some accounts have tens of millions of followers.',
      stepId: 'requirements',
    },
    {
      id: 'di-feed-ids',
      prompt: 'Why store only post IDs in each feed?',
      options: [
        'Feeds stay small, and an edited or deleted post is fixed in one place',
        'IDs are encrypted',
        'Redis can’t store text',
        'It makes writes slower',
      ],
      answer: 'Feeds stay small, and an edited or deleted post is fixed in one place',
      explanation: 'IDs are hydrated into posts at read time.',
      stepId: 'data',
    },
    {
      id: 'di-feed-cursor',
      prompt: 'Why cursor pagination rather than offsets?',
      options: ['New posts constantly shift offsets', 'Offsets are slower to type', 'Cursors are shorter', 'Redis has no offsets'],
      answer: 'New posts constantly shift offsets',
      explanation: 'Offsets would repeat or skip posts as the feed changes.',
      stepId: 'data',
    },
    {
      id: 'di-feed-celeb',
      prompt: 'A celebrity with 80M followers posts. How does the hybrid handle it?',
      options: [
        'Their post isn’t pushed; followers pull it at read time from a cache',
        '80M feed writes',
        'The post is rejected',
        'Only 1,000 followers see it',
      ],
      answer: 'Their post isn’t pushed; followers pull it at read time from a cache',
      explanation: 'Push for normal accounts, pull for celebrities above a threshold.',
      stepId: 'push-pull',
    },
    {
      id: 'di-feed-inactive',
      prompt: 'How does fan-out avoid wasted work on inactive users?',
      options: ['Skip followers inactive for 30 days and build their feed on demand', 'Push to everyone', 'Delete inactive accounts', 'Pull for everyone'],
      answer: 'Skip followers inactive for 30 days and build their feed on demand',
      explanation: 'Only active users’ feeds are kept in cache.',
      stepId: 'write-path',
    },
    {
      id: 'di-feed-own',
      prompt: 'How do you stop an author not seeing their own new post?',
      options: [
        'Insert it into their own feed synchronously; fan-out to others stays async',
        'Make all fan-out synchronous',
        'Refresh the page',
        'Use strong consistency everywhere',
      ],
      answer: 'Insert it into their own feed synchronously; fan-out to others stays async',
      explanation: 'Read-your-writes for the author only.',
      stepId: 'write-path',
    },
    {
      id: 'di-feed-likes',
      prompt: 'How do you handle millions of like increments a second on hot posts?',
      options: ['Buffer and batch, and shard a hot counter into sub-counters', 'One DB row per like, updated synchronously', 'Lock the post row', 'Don’t count likes'],
      answer: 'Buffer and batch, and shard a hot counter into sub-counters',
      explanation: 'Approximate counts are acceptable in the UI.',
      stepId: 'details',
    },
    {
      id: 'di-feed-ranking-down',
      prompt: 'The ranking service is down. What do users see?',
      options: ['A chronological feed', 'An empty feed', 'An error page', 'Yesterday’s feed'],
      answer: 'A chronological feed',
      explanation: 'Availability beats consistency for feeds.',
      stepId: 'read-path',
    },
  ],
}
