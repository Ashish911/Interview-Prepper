import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/CDN/CDN masterclass.md, section
 * "Invalidation and versioned assets" and self-check question 1 (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const browser: FlowNode = { id: 'browser', name: 'Browser', tone: 'violet' }
const deploy: FlowNode = { id: 'deploy', name: 'Deploy', sub: 'CI', tone: 'paper' }
const edge = (holds?: string): FlowNode => ({ id: 'edge', name: 'Edge', holds, tone: 'orange' })
const bucket = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({
  id: 'bucket',
  name: 'Origin',
  sub: 'S3',
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  'never-invalidate': {
    title: 'Versioned URLs',
    nodes: [browser, edge('both'), bucket('both')],
    arrows: [
      { from: 'browser', to: 'edge', label: 'GET / (short TTL)' },
      { from: 'edge', to: 'browser', label: 'HTML → main.4d1e.css' },
      { from: 'browser', to: 'edge', label: 'GET main.4d1e.css' },
      { from: 'edge', to: 'browser', label: 'cached forever', tone: 'green' },
    ],
    caption: 'A change makes a new file name. The short-lived HTML points at it, so nothing needs purging.',
  },
  'deploy-order-wrong': {
    title: 'HTML first: broken',
    nodes: [browser, edge('HTML v2'), bucket('v1 only', 'rose')],
    arrows: [
      { from: 'edge', to: 'browser', label: 'HTML → main.abc.js' },
      { from: 'browser', to: 'edge', label: 'GET main.abc.js' },
      { from: 'edge', to: 'bucket', label: 'not uploaded yet', tone: 'rose' },
      { from: 'edge', to: 'browser', label: '404: blank page', tone: 'rose' },
    ],
    caption: 'The HTML went live before the hashed assets it points to existed.',
  },
  'deploy-order-right': {
    title: 'Assets first, HTML last',
    nodes: [deploy, bucket('v1 + v2'), edge()],
    arrows: [
      { from: 'deploy', to: 'bucket', label: 'upload new assets first' },
      { from: 'deploy', to: 'bucket', label: 'then publish HTML' },
      { from: 'edge', to: 'bucket', label: 'fetch new HTML', later: true },
    ],
    caption: 'Old assets stay for a while, so cached HTML that still points at them keeps working.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'versioned-swr': {
    title: 'No purge needed',
    sides: [{ name: 'Versioned URL', holds: '1', tone: 'green' }, { name: 'Short TTL + SWR', holds: '2', tone: 'blue' }],
    rows: [
      { id: 'how', label: 'How', values: ['Build hashes file names', 'Expire fast, refetch quietly'] },
      { id: 'deploy', label: 'On deploy', values: ['New name: no purge', 'Updates within seconds'] },
      { id: 'rollback', label: 'Rollback', values: ['Instant', 'Within the TTL'], win: 0 },
      { id: 'for', label: 'Use for', values: ['JS, CSS, images', 'Stable URLs'] },
    ],
    caption: 'Vite, webpack and Next.js hash file names for you. Reach for purges last.',
  },
})

export const cdnInvalidation: TechnicalTopic = {
  kind: 'technical',
  id: 'cdn-invalidation',
  title: 'Invalidation and Versioned Assets',
  summary: 'Versioned URLs, purges from best to worst, and the deploy order that avoids blank pages.',
  steps: [
    {
      id: 'never-invalidate',
      heading: 'The best invalidation',
      explanation:
        'The best invalidation is one you never have to do. Put a **content hash in the filename** (`main.3f9c2a.css`) so every change produces a new URL.\n\nCache it forever, and let the HTML, which has a short TTL, point to the new name.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'versioned-swr',
      heading: 'Best: versions, then short TTLs',
      explanation:
        '1 **Versioned URLs.** Vite, webpack and Next.js hash file names automatically. A deploy needs no purge, and rolling back is instant.\n\n2 **A short TTL plus `stale-while-revalidate`.** Content updates within seconds without any purge calls.',
      callout: { kind: 'key-idea', text: 'Versioned URLs: no purge on deploy, instant rollback.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'purges',
      heading: 'Then: purges',
      explanation:
        '3 **Tag-based purge** (surrogate keys in Fastly and Cloudflare Enterprise) purges every object tagged `product-123` when that product changes, without knowing every URL.\n\n4 **Path invalidation** works, but propagation isn’t instant, it costs money beyond a free tier, and if you rely on it you’ll eventually forget a path.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `# Path invalidation: the last resort
aws cloudfront create-invalidation \\
  --distribution-id EDFDVBD6EXAMPLE \\
  --paths "/index.html" "/images/*"`,
      },
    },
    {
      id: 'deploy-order-wrong',
      heading: 'Deploy order matters',
      explanation:
        'After a deploy, some users get a blank page for 10 minutes: the HTML references `main.abc.js`, which returns 404.\n\nThe HTML went live before the new hashed assets were uploaded, or the old assets were deleted while cached HTML still pointed to them.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'deploy-order-right',
      heading: 'Assets first, HTML last',
      explanation:
        '**Upload new hashed assets first, then publish the HTML** that references them. And keep old assets for a while after each deploy, for HTML that is still cached.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'inv-best',
      prompt: 'What is the best way to invalidate a CDN-cached CSS file?',
      options: [
        'Path invalidation on every deploy',
        'Never invalidate it: put a content hash in the filename so each change gets a new URL',
        'A short TTL on the CSS',
        'Vary on the deploy version header',
      ],
      answer: 'Never invalidate it: put a content hash in the filename so each change gets a new URL',
      explanation: 'Cache the hashed file forever; the short-TTL HTML points to the new name.',
      stepId: 'never-invalidate',
    },
    {
      id: 'inv-rollback',
      prompt: 'Which approach makes rolling back a deploy instant?',
      options: ['Versioned URLs', 'Tag-based purge', 'Path invalidation', 'A 1-year TTL on HTML'],
      answer: 'Versioned URLs',
      explanation: 'Each version’s files have their own names, so the old HTML points straight back at the old files.',
      stepId: 'versioned-swr',
    },
    {
      id: 'inv-swr',
      prompt: 'Which option updates content within seconds without any purge calls?',
      options: [
        'A short TTL plus stale-while-revalidate',
        'A 1-year TTL with immutable',
        'no-store on everything',
        'Path invalidation',
      ],
      answer: 'A short TTL plus stale-while-revalidate',
      explanation: 'It suits anything with a stable URL, like HTML.',
      stepId: 'versioned-swr',
    },
    {
      id: 'inv-tag',
      prompt: 'Product 123 changes, and you want to purge every cached object about it without listing their URLs. What do you use?',
      options: ['Tag-based purge (surrogate keys)', 'Path invalidation on /*', 'Origin Shield', 'A shorter max-age'],
      answer: 'Tag-based purge (surrogate keys)',
      explanation: 'Fastly and Cloudflare Enterprise purge everything tagged product-123.',
      stepId: 'purges',
    },
    {
      id: 'inv-path-cons',
      prompt: 'Why is path invalidation last on the list?',
      options: [
        'It disables caching for an hour',
        'It doesn’t work on CloudFront',
        'It deletes the origin’s files',
        'Propagation isn’t instant, it costs beyond a free tier, and you’ll eventually forget a path',
      ],
      answer: 'Propagation isn’t instant, it costs beyond a free tier, and you’ll eventually forget a path',
      explanation: 'It works, but relying on it for every deploy is fragile.',
      stepId: 'purges',
    },
    {
      id: 'inv-blank-page',
      prompt: 'After a deploy, the HTML references main.abc.js, which returns 404. How do you prevent it?',
      options: [
        'Give HTML a 1-year TTL',
        'Serve assets with no-store',
        'Invalidate /* after every deploy',
        'Upload assets first, publish HTML last, and keep old assets for a while',
      ],
      answer: 'Upload assets first, publish HTML last, and keep old assets for a while',
      explanation: 'The HTML went live before the files it points to existed, or old files were deleted too soon.',
      stepId: 'deploy-order-right',
    },
  ],
}
