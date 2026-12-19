import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 11 — Video streaming.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const creator: FlowNode = { id: 'creator', name: 'Creator', tone: 'violet' }
const originals: FlowNode = { id: 'orig', name: 'Originals', sub: 'S3', tone: 'green' }
const splitter: FlowNode = { id: 'split', name: 'Splitter', sub: 'keyframes', tone: 'orange' }
const workers: FlowNode = { id: 'tx', name: 'Transcode', sub: 'parallel', holds: '6×', tone: 'blue' }
const renditions = (holds?: string): FlowNode => ({ id: 'rend', name: 'Segments', sub: 'S3', holds, tone: 'green' })
const viewer: FlowNode = { id: 'viewer', name: 'Viewer', sub: 'player', tone: 'violet' }
const cdn = (holds: string): FlowNode => ({ id: 'cdn', name: 'CDN edge', holds, tone: 'orange' })

const frames: Record<string, FlowFrame> = {
  pipeline: {
    title: 'Chunked transcoding',
    nodes: [creator, originals, splitter, workers, renditions('HLS')],
    arrows: [
      { from: 'creator', to: 'orig', label: 'multipart upload' },
      { from: 'orig', to: 'split', label: 'ObjectCreated job' },
      { from: 'split', to: 'tx', label: 'chunk × rendition' },
      { from: 'tx', to: 'rend', label: 'segments + manifests', tone: 'green' },
    ],
    caption: 'Every chunk encodes into every rendition at once: a 2-hour film takes minutes, not hours.',
  },
  abr: {
    title: 'Adaptive bitrate',
    nodes: [viewer, cdn('1080p'), renditions()],
    arrows: [
      { from: 'viewer', to: 'cdn', label: 'master.m3u8' },
      { from: 'viewer', to: 'cdn', label: 'seg 41 @ 1080p' },
      { from: 'viewer', to: 'cdn', label: 'slow: seg 42 @ 480p', tone: 'orange' },
      { from: 'cdn', to: 'rend', label: 'miss: long tail', later: true },
    ],
    caption: 'The player measures throughput and buffer, and picks a quality for each next segment.',
  },
  api: {
    title: 'Upload and play',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'api', name: 'API', holds: '202', tone: 'blue' },
      { id: 's3', name: 'S3', holds: 'source', tone: 'green' },
      { id: 'cdn', name: 'CDN', holds: 'HLS', tone: 'orange' },
    ],
    arrows: [
      { from: 'client', to: 'api', label: 'POST /videos' },
      { from: 'client', to: 's3', label: 'multipart, pre-signed', tone: 'green' },
      { from: 'client', to: 'cdn', label: 'manifest + segments', later: true, tone: 'orange' },
    ],
    caption: 'The API only coordinates. Originals are kept, so videos can be re-encoded with better codecs later.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Where the cost is',
    scale: 'log',
    bars: [
      { id: 'storage', name: 'Stored a day', value: 4.3, label: '4.3 PB', tone: 'blue' },
      { id: 'egress', name: 'Peak egress', value: 300, label: '100s Tbps', tone: 'rose' },
    ],
    caption: 'Not to scale between units: the point is bandwidth dominates, so the design revolves around a CDN.',
  },
})

const board = boardVisual({
  cdn: {
    title: 'CDN, uploads, cost',
    items: [
      { id: 'skew', name: 'Popular at the edge', detail: 'Long tail via an origin shield', tone: 'orange' },
      { id: 'isp', name: 'Caches inside ISPs', detail: 'Pre-positioned overnight; multi-CDN', tone: 'violet' },
      { id: 'resumable', name: 'Resumable uploads', detail: '5–100 MB parts, retry failed ones', tone: 'blue' },
      { id: 'transcode', name: 'Cheaper transcoding', detail: 'Spot, AV1 for hits, per-title encoding', tone: 'green' },
    ],
    caption: 'Cartoons need far fewer bits than sport, so encode per title.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'backlog', name: 'Transcode backlog', detail: 'Idempotent chunk jobs, autoscaled', tone: 'blue' },
      { id: 'viral', name: 'Viral video', detail: 'Shield, collapsing, pre-warming', tone: 'orange' },
      { id: 'cdn', name: 'CDN outage', detail: 'Multi-CDN; players fail over', tone: 'rose' },
      { id: 'live', name: 'Live', detail: 'RTMP/SRT → real-time → LL-HLS', tone: 'violet' },
      { id: 'segments', name: 'Segment length', detail: 'Shorter: less latency, more requests', tone: 'paper' },
    ],
    caption: 'Mistakes: video through app servers, one transcoding box, ignoring egress, video in a database.',
  },
})

export const videoStreaming: TechnicalTopic = {
  kind: 'technical',
  id: 'video-streaming',
  title: 'Video Streaming',
  summary: 'Two problems: a parallel transcoding pipeline for uploads, and CDN-centric adaptive streaming for playback.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Upload multi-GB videos (resumable), transcode into several resolutions and bitrates with thumbnails, stream with adaptive quality, seek and resume. Playback starts within ~2 s and rarely rebuffers; durable; watchable within minutes; global audience.\n\n500 hours uploaded a minute at ~1 GB/hour × ~6 renditions ≈ **4.3 PB a day**. 100M viewers × 30 min at ~3 Mbps puts peak egress in the **hundreds of Tbps**.',
      callout: { kind: 'key-idea', text: 'Bandwidth, not compute, dominates the cost, so the design revolves around a CDN.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API and data',
      explanation:
        'Uploads go straight to S3 via **pre-signed multipart URLs**; the API only coordinates (`POST /videos` returns part URLs; `/complete` returns 202). Playback fetches an **HLS manifest** (or DASH) from the CDN listing segments at every quality.\n\nMetadata (status `UPLOADING → PROCESSING → READY / FAILED`) in a sharded relational DB. **Originals kept** for re-encoding with better codecs later. Segments at `v/{id}/{rendition}/seg_00042.m4s`. Watch progress in a KV store. View counts via a stream.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'pipeline',
      heading: 'Processing pipeline',
      explanation:
        '1 Upload completes; an S3 event enqueues a job. 2 Validate, probe the format, scan for policy violations. 3 Split into chunks of a few seconds, **aligned to keyframes**. 4 Transcode every chunk into every rendition in parallel (240p to 4K; H.264 plus AV1 or HEVC). 5 Package HLS/DASH segments and manifests, DRM, thumbnails. 6 Mark `READY`; optionally pre-warm the CDN.\n\nManaged: MediaConvert, MediaPackage, CloudFront.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'abr',
      heading: 'Deep dive: adaptive bitrate',
      explanation:
        'Segments of a few seconds, each at several bitrates. The player reads the manifest, measures throughput and buffer, and picks the best rendition for each next segment, so a stream **drops in quality instead of freezing**. HLS and MPEG-DASH; **CMAF** lets one set of segments serve both.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cdn',
      heading: 'CDN strategy, uploads, cost',
      explanation:
        'Popularity is extremely skewed: popular content is cached at the edge; the long tail is fetched from origin through an **origin shield**. At large scale, caches inside ISPs (Netflix Open Connect) pre-positioned overnight, and multi-CDN steering.\n\n**Resumable uploads**: parts of 5–100 MB, retry only failed parts, validate the final checksum.\n\n**Transcode cost**: spot instances (jobs are retry-safe), AV1 for popular videos, **per-title encoding** (cartoons need far fewer bits than sport). View counts from heartbeats, deduplicated, reconciled in batch.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'Egress is the biggest bill. Transcode backlog → autoscaled workers, chunk-level retries; chunk jobs are **idempotent**, assembled only when all succeed. Viral video → origin shield, request collapsing, pre-warming. CDN outage → multi-CDN, players fail over. Storage → lifecycle unpopular renditions; regenerate rare ones on demand. **Live**: RTMP/SRT ingest → real-time transcoding → low-latency HLS → CDN, a few seconds behind.\n\nMore renditions: smoother playback, more storage. Shorter segments: lower latency, more requests.\n\n**Common mistakes**: streaming video through app servers; transcoding on one machine; ignoring egress; video in a database.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-video-cost',
      prompt: 'What dominates the cost of a video platform?',
      options: ['Bandwidth (egress)', 'Database CPU', 'Metadata storage', 'Authentication'],
      answer: 'Bandwidth (egress)',
      explanation: 'So the design revolves around a CDN with a high hit ratio.',
      stepId: 'requirements',
    },
    {
      id: 'di-video-upload',
      prompt: 'How should a 10 GB upload reach storage?',
      options: [
        'Direct to S3 via pre-signed multipart URLs, retrying failed parts',
        'Streamed through the API servers',
        'Emailed',
        'Stored in the metadata database',
      ],
      answer: 'Direct to S3 via pre-signed multipart URLs, retrying failed parts',
      explanation: 'The API only coordinates; uploads resume after a drop.',
      stepId: 'api',
    },
    {
      id: 'di-video-originals',
      prompt: 'Why keep the original upload after transcoding?',
      options: ['To re-encode later with better codecs', 'For legal reasons only', 'To stream it directly', 'It’s required by HLS'],
      answer: 'To re-encode later with better codecs',
      explanation: 'Originals live in their own bucket.',
      stepId: 'api',
    },
    {
      id: 'di-video-fast',
      prompt: 'A 3-hour 4K upload must be watchable within 10 minutes. How?',
      options: [
        'Split it into keyframe-aligned chunks and transcode every chunk × rendition in parallel',
        'Use a faster single machine',
        'Skip transcoding',
        'Upload it at lower quality',
      ],
      answer: 'Split it into keyframe-aligned chunks and transcode every chunk × rendition in parallel',
      explanation: 'The work is embarrassingly parallel.',
      stepId: 'pipeline',
    },
    {
      id: 'di-video-abr',
      prompt: 'How does the player decide which quality to play?',
      options: [
        'It measures throughput and buffer level and picks a rendition per segment',
        'The server decides once at start',
        'Always the highest',
        'The user must choose',
      ],
      answer: 'It measures throughput and buffer level and picks a rendition per segment',
      explanation: 'That’s why quality drops instead of the stream freezing.',
      stepId: 'abr',
    },
    {
      id: 'di-video-cmaf',
      prompt: 'What does CMAF allow?',
      options: ['One set of segments to serve both HLS and DASH', 'Live streaming without a CDN', 'DRM-free playback', 'Smaller manifests only'],
      answer: 'One set of segments to serve both HLS and DASH',
      explanation: 'It avoids storing everything twice.',
      stepId: 'abr',
    },
    {
      id: 'di-video-per-title',
      prompt: 'What is per-title encoding?',
      options: [
        'Bitrate ladders tuned to each video’s complexity',
        'One file per title',
        'Encoding only titles, not videos',
        'Encoding each title twice',
      ],
      answer: 'Bitrate ladders tuned to each video’s complexity',
      explanation: 'Cartoons need far fewer bits than sport.',
      stepId: 'cdn',
    },
    {
      id: 'di-video-crash',
      prompt: 'A transcode worker crashes mid-chunk. What happens?',
      options: [
        'The idempotent chunk job reruns; assembly waits for all chunks',
        'The whole video restarts from scratch',
        'The video is published with a gap',
        'The upload is deleted',
      ],
      answer: 'The idempotent chunk job reruns; assembly waits for all chunks',
      explanation: 'Which is also why spot instances are safe here.',
      stepId: 'trade-offs',
    },
  ],
}
