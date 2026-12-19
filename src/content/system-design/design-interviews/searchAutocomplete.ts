import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 9 — Search autocomplete.md, its Source Document (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const browser = (holds?: string): FlowNode => ({ id: 'browser', name: 'Browser', sub: 'debounce', holds, tone: 'violet' })
const cdn = (holds?: string): FlowNode => ({ id: 'cdn', name: 'CDN', sub: 'short prefixes', holds, tone: 'orange' })
const suggest = (holds: string): FlowNode => ({ id: 'suggest', name: 'Suggest', sub: 'in memory', holds, tone: 'blue' })
const logs: FlowNode = { id: 'logs', name: 'Search logs', sub: 'Kafka', tone: 'paper' }
const agg: FlowNode = { id: 'agg', name: 'Aggregate', sub: 'Spark, Flink', tone: 'blue' }
const s3 = (holds: string): FlowNode => ({ id: 's3', name: 'Snapshots', sub: 'S3', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  serving: {
    title: 'Serving from memory',
    nodes: [browser('cache'), cdn('“n”'), suggest('v41')],
    arrows: [
      { from: 'browser', to: 'cdn', label: 'GET ?q=new y (after pause)' },
      { from: 'cdn', to: 'suggest', label: 'miss: long prefix' },
      { from: 'suggest', to: 'browser', label: 'top 10, under 1 ms', tone: 'green' },
    ],
    caption: 'Debounced, cached in the browser and at the edge, and answered from an in-memory index.',
  },
  building: {
    title: 'Build and swap',
    nodes: [logs, agg, s3('v42'), suggest('v42')],
    arrows: [
      { from: 'logs', to: 'agg', label: 'query counts, decayed' },
      { from: 'agg', to: 's3', label: 'prefix → top-K' },
      { from: 's3', to: 'suggest', label: 'load, swap atomically', tone: 'green' },
    ],
    caption: 'Immutable, versioned snapshots: no downtime, and rollback is loading the previous one.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Keystrokes add up',
    scale: 'log',
    bars: [
      { id: 'searches', name: 'Searches', value: 58000, label: '58k/s', tone: 'green' },
      { id: 'requests', name: 'Suggest calls', value: 350000, label: '350k/s', tone: 'blue' },
      { id: 'peak', name: 'Peak', value: 1000000, label: '1M/s', tone: 'rose' },
    ],
    caption: 'Six requests per search after debouncing. The index is tens of GB: it fits in memory.',
  },
})

const board = boardVisual({
  trie: {
    title: 'Precomputed top-K',
    items: [
      { id: 'ne', name: '“ne”', detail: 'new york, netflix, news…', mark: 'TOP 10', tone: 'blue', markTone: 'blue' },
      { id: 'lookup', name: 'Lookup cost', detail: 'O(length of the prefix)', tone: 'green' },
      { id: 'flatten', name: 'Prefix table', detail: 'A flattened trie in KV or memory', tone: 'violet' },
      { id: 'cap', name: 'Cap and threshold', detail: 'Max prefix length; popular queries only', tone: 'orange' },
      { id: 'api', name: 'GET /suggest?q=', detail: 'Cache-Control: public, max-age=300', tone: 'paper' },
    ],
    caption: 'Sorting a trie’s subtree per keystroke is too slow, so every node stores its top 10.',
  },
  ranking: {
    title: 'Ranking and trends',
    items: [
      { id: 'decay', name: 'Frequency, decayed', detail: 'Σ count × e^(−age/τ)', tone: 'blue' },
      { id: 'ctr', name: 'Click-through, freshness', tone: 'blue' },
      { id: 'personal', name: 'Personalisation', detail: 'Blended in at serve time', tone: 'violet' },
      { id: 'trending', name: 'Trending overlay', detail: 'Flink 5-min windows vs baseline', tone: 'orange' },
    ],
    caption: 'Batch index plus a streaming overlay: a Lambda architecture applied to search.',
  },
  sharding: {
    title: 'Sharding and filtering',
    items: [
      { id: 'replicate', name: 'Replicate everywhere', detail: 'If it fits: simplest and fastest', mark: 'FIRST', tone: 'green', markTone: 'green' },
      { id: 'range', name: 'By prefix range', detail: 'Uneven unless split by traffic', tone: 'orange' },
      { id: 'hash', name: 'By prefix hash', detail: 'Even; still one shard per lookup', tone: 'blue' },
      { id: 'deny', name: 'Deny list', detail: 'Hot-reloadable for urgent removals', tone: 'rose' },
      { id: 'locale', name: 'Per-locale indexes', detail: 'Normalise case, accents, Unicode', tone: 'violet' },
    ],
    caption: 'Typos: edit distance or “did you mean” on longer prefixes.',
  },
  'trade-offs': {
    title: 'Failures',
    items: [
      { id: 'rebuild', name: 'Rebuild fails', detail: 'Serve the previous version, alert', tone: 'orange' },
      { id: 'offensive', name: 'Offensive suggestion', detail: 'Roll back the snapshot + deny list', tone: 'rose' },
      { id: 'regions', name: 'Regions', detail: 'Serve independently from snapshots', tone: 'blue' },
      { id: 'personal', name: 'Personal results', detail: 'Uncacheable: merge client-side', tone: 'violet' },
    ],
    caption: 'Mistakes: LIKE ‘prefix%’ per keystroke, no debouncing, rebuilding in place, no filtering.',
  },
})

export const searchAutocomplete: TechnicalTopic = {
  kind: 'technical',
  id: 'search-autocomplete',
  title: 'Search Autocomplete',
  summary: 'Suggestions before the next keystroke: precomputed prefix → top-K lists, served from memory behind layers of cache.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Top 5–10 completions for a prefix, ranked by popularity, updated as trends change (hours, not weeks), offensive terms filtered. p99 under ~50–100 ms end to end; very high availability; suggestions may be minutes to hours stale.\n\n5B searches a day ≈ 58k/s; ~6 requests per search after debouncing ≈ **350k requests/s, ~1M peak**. Top 100M queries, prefixes up to 20 characters: an index of **tens of GB**, which fits in memory across a cluster.',
      callout: { kind: 'key-idea', text: 'Precompute offline, serve from memory, cache at every layer. Never search at query time.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'trie',
      heading: 'Trie with top-K at every node',
      explanation:
        'A trie maps each prefix to a node, but collecting and sorting everything under a node on each keystroke is too slow. Store the **precomputed top 10 at every node**, so a lookup is O(length of prefix).\n\nMore practically, flatten it into a **prefix table** (`ne` → new york, netflix, news…) in a KV or in-memory store, which is easier to shard and cache. Cap prefix length and only index queries above a popularity threshold. The API is one cacheable `GET /suggest?q=…` with `Cache-Control: public, max-age=300`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'serving',
      heading: 'Serving',
      explanation:
        'The client **debounces** (sends after ~100–150 ms without typing) and caches locally, so backspacing is free. Short prefixes (1–3 characters) are the same for everyone and extremely hot, so the **CDN** caches them. The suggest service holds its shard in memory and answers in microseconds.\n\nBudget: debounce 100 ms (feels instant), network ~20–40 ms, lookup under 1 ms. Every cache layer removes a round trip.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'building',
      heading: 'Building the index',
      explanation:
        'Aggregate query counts over a sliding window (say 7 days) with **exponential decay**, drop rare queries, apply the block list, compute top-K for every prefix, and write an **immutable, versioned snapshot**. Servers load it and swap atomically.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'ranking',
      heading: 'Deep dive: ranking and trends',
      explanation:
        'Score by frequency with time decay (`score = Σ count × e^(−age/τ)`), click-through on the suggestion and freshness. **Personalisation** (your recent searches, location) is blended in at serve time from a small per-user store, since it can’t be precomputed per user and prefix.\n\n**Trending**: a daily batch misses breaking news. Flink counts queries in 5-minute windows, detects spikes against the baseline, and writes a small **trending overlay** merged with the batch index: a Lambda architecture applied to search.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'sharding',
      heading: 'Sharding, filtering, typos',
      explanation:
        '**Replicate the whole index on every node** if it fits: simplest and fastest. **By prefix range**: uneven unless split by measured traffic. **By hash of the prefix**: even, and a lookup still hits exactly one shard, because the full prefix is the key.\n\nBlock lists at build time, plus a **hot-reloadable deny list** at serve time for urgent removals. Typos: edit-distance lookups or “did you mean” on longer prefixes. Separate indexes per locale; normalise case, accents and Unicode.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Failures and trade-offs',
      explanation:
        'Rebuild fails → keep serving the previous version and alert. Offensive suggestion → **instant rollback** to the previous snapshot plus the deny list. Regions serve independently from replicated snapshots. Freshness vs cost: hourly batch plus streaming overlay rather than constant rebuilds. Personalised results can’t be CDN-cached: merge a small personal list client-side or at the service.\n\n**Common mistakes**: `LIKE \'prefix%\'` per keystroke; no debouncing; rebuilding the index in place; no content filtering.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-auto-topk',
      prompt: 'Why store the top-K at every trie node?',
      options: [
        'So a lookup is O(prefix length) instead of collecting and sorting a subtree',
        'To save memory',
        'Because tries can’t be traversed',
        'To support typos',
      ],
      answer: 'So a lookup is O(prefix length) instead of collecting and sorting a subtree',
      explanation: 'Sorting at query time is too slow for every keystroke.',
      stepId: 'trie',
    },
    {
      id: 'di-auto-debounce',
      prompt: 'What does client-side debouncing do?',
      options: [
        'Sends a request only after ~100–150 ms without typing',
        'Sends a request on every keystroke',
        'Encrypts the query',
        'Ranks suggestions',
      ],
      answer: 'Sends a request only after ~100–150 ms without typing',
      explanation: 'It cuts requests sharply, and local caching makes backspacing free.',
      stepId: 'serving',
    },
    {
      id: 'di-auto-cdn',
      prompt: 'Which prefixes can the CDN cache best?',
      options: ['Short ones (1–3 characters), identical for everyone', 'Long, rare ones', 'Personalised ones', 'None'],
      answer: 'Short ones (1–3 characters), identical for everyone',
      explanation: 'They are also the hottest.',
      stepId: 'serving',
    },
    {
      id: 'di-auto-swap',
      prompt: 'How is a new index rolled out?',
      options: [
        'Servers load an immutable, versioned snapshot and swap it in atomically',
        'Rows are updated in place',
        'The service restarts with an empty index',
        'Clients download it',
      ],
      answer: 'Servers load an immutable, versioned snapshot and swap it in atomically',
      explanation: 'No downtime, and rollback is loading the previous version.',
      stepId: 'building',
    },
    {
      id: 'di-auto-trending',
      prompt: 'How do breaking-news queries appear within minutes?',
      options: [
        'A streaming job detects spikes in 5-minute windows and writes a trending overlay',
        'Rebuild the full index every minute',
        'Editors add them by hand',
        'They can’t',
      ],
      answer: 'A streaming job detects spikes in 5-minute windows and writes a trending overlay',
      explanation: 'The suggest service merges it with the batch index.',
      stepId: 'ranking',
    },
    {
      id: 'di-auto-personal',
      prompt: 'How is personalisation added?',
      options: [
        'Blended in at serve time from a small per-user store',
        'Precomputed for every user and prefix',
        'Cached at the CDN per user',
        'It can’t be added',
      ],
      answer: 'Blended in at serve time from a small per-user store',
      explanation: 'It can’t be precomputed for every user and prefix.',
      stepId: 'ranking',
    },
    {
      id: 'di-auto-shard',
      prompt: 'With the index sharded by hash of the prefix, how many shards does a lookup hit?',
      options: ['Exactly one', 'All of them', 'Two', 'It depends on the letter'],
      answer: 'Exactly one',
      explanation: 'The full prefix is the key.',
      stepId: 'sharding',
    },
    {
      id: 'di-auto-offensive',
      prompt: 'An offensive suggestion appears. What removes it fastest?',
      options: [
        'Roll back to the previous snapshot, plus the serve-time deny list',
        'Wait for the next weekly build',
        'Delete the trie',
        'Ask users to ignore it',
      ],
      answer: 'Roll back to the previous snapshot, plus the serve-time deny list',
      explanation: 'The deny list is hot-reloadable for urgent removals.',
      stepId: 'trade-offs',
    },
  ],
}
