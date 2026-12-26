import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 7,
 * with Questions from its interview bank, Q85–98 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  tools: {
    title: 'Pick the right tool',
    items: [
      { id: 'workers', name: 'worker_threads + Piscina', detail: 'CPU work inside a request: resize, PDF', holds: 'WT', tone: 'blue' },
      { id: 'cluster', name: 'cluster or PM2', detail: 'All cores on one VM; no shared memory', holds: 'CL', tone: 'violet' },
      { id: 'replicas', name: 'More replicas', detail: 'One process per container: preferred', mark: 'PREFERRED', markTone: 'green', holds: 'RE', tone: 'green' },
      { id: 'queue', name: 'A queue + workers', detail: 'Long or bursty jobs; the request returns 202', holds: 'Q', tone: 'orange' },
      { id: 'child', name: 'child_process', detail: 'Run another program', holds: 'CP', tone: 'paper' },
    ],
    caption: 'One Node process uses one core for JavaScript. Scale I/O work out; keep CPU work off the loop.',
  },
  diagnose: {
    title: 'Slow or leaking?',
    items: [
      { id: 'delay', name: 'Event loop delay', detail: 'Over ~100 ms means something blocks', tone: 'rose' },
      { id: 'cpu', name: 'CPU profile', detail: 'node --cpu-prof, or Clinic.js flame graphs', tone: 'orange' },
      { id: 'heap', name: 'Heap snapshots', detail: 'Rising heap after GC is a leak', tone: 'violet' },
      { id: 'limit', name: '--max-old-space-size', detail: 'Below the container’s memory limit', tone: 'blue' },
    ],
    caption: 'Leave room under the container’s memory limit for buffers.',
  },
})

const stack = stackVisual({
  stateless: {
    title: 'Where state lives',
    layers: [
      { id: 'stores', name: 'Redis, S3 / GCS', note: 'Sessions, files, shared caches', tone: 'violet' },
      { id: 'instances', name: 'Node instances', note: 'Identical and stateless: any can serve', tone: 'blue', focus: true },
      { id: 'lb', name: 'Load balancer', note: 'Sends each request anywhere', tone: 'green' },
    ],
    caption: 'Push state down to shared stores, and the instances above them become interchangeable.',
  },
  caching: {
    title: 'Caching layers',
    layers: [
      { id: 'http', name: 'HTTP caching', note: 'Cache-Control, ETag: no request at all', tone: 'green' },
      { id: 'shared', name: 'Shared: Redis', note: 'Consistent across instances; a network hop', tone: 'violet' },
      { id: 'process', name: 'In-process LRU', note: 'Microsecond reads; per instance; lost on restart', tone: 'blue', focus: true },
    ],
    caption: 'Each layer trades freshness against speed. Per-instance caches are acceptably stale.',
  },
})

const flow = cacheFlowVisual({
  stampede: {
    title: '100 callers, one query',
    nodes: [
      { id: 'callers', name: 'Callers', sub: '100 at once', tone: 'violet' },
      { id: 'map', name: 'inFlight', sub: 'Map', holds: '1 key', tone: 'orange' },
      { id: 'db', name: 'Database', tone: 'green' },
    ],
    arrows: [
      { from: 'callers', to: 'map', label: 'getProduct(7)' },
      { from: 'map', to: 'db', label: 'one query' },
      { from: 'map', to: 'callers', label: 'same promise', later: true, tone: 'green' },
    ],
    caption: 'On a cold key, every caller shares one in-flight promise instead of stampeding the database.',
  },
  'csv-upload': {
    title: 'One big CSV',
    nodes: [
      { id: 'user', name: 'Uploader', tone: 'orange' },
      { id: 'loop', name: 'Event loop', holds: 'busy', tone: 'rose' },
      { id: 'others', name: 'Everyone', sub: 'else', tone: 'violet' },
    ],
    arrows: [
      { from: 'user', to: 'loop', label: 'parse synchronously', tone: 'rose' },
      { from: 'others', to: 'loop', label: 'requests wait', tone: 'rose' },
    ],
    caption: 'Parsing on the event loop blocks every other request. Stream it, use a worker, or queue it.',
  },
})

export const nodeScaling: TechnicalTopic = {
  kind: 'technical',
  id: 'node-scaling',
  title: 'Scaling Node',
  summary: 'Worker threads, clustering and replicas, statelessness, caching and stampedes, and diagnosis.',
  steps: [
    {
      id: 'tools',
      heading: 'Pick the right tool',
      explanation:
        'Scale **I/O-bound** work by running more processes behind a load balancer. Keep **CPU-bound** work off the event loop with worker threads or a separate service.\n\nIn containers, prefer one process per container and more replicas: let Kubernetes or ECS do the scaling.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'workers',
      heading: 'A worker pool',
      explanation:
        'A worker thread is a separate V8 isolate. You pass data by **message**, and share memory only through `SharedArrayBuffer`. A pool such as **Piscina** reuses workers, so the route just awaits the result and the event loop stays free.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// main.js
import Piscina from 'piscina';
const pool = new Piscina({ filename: new URL('./resize.js', import.meta.url).href });
app.post('/thumbnails', async (req, res) => {
  const thumb = await pool.run({ path: req.body.path, width: 200 });
  res.json(thumb);
});

// resize.js: runs in a worker thread
export default async ({ path, width }) => { /* CPU-heavy work */ };`,
      },
    },
    {
      id: 'stateless',
      heading: 'Statelessness first',
      explanation:
        'Horizontal scaling only works if **any instance can serve any request**. Keep sessions in Redis or a signed token, files in S3 or GCS, and caches either per instance (acceptably stale) or shared (Redis).',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'caching',
      heading: 'Caching in Node',
      explanation:
        'An **in-process** cache (`lru-cache`, or a capped `Map`) gives microsecond reads, but each instance has its own copy and loses it on restart. **Redis** or Valkey is consistent across instances at the cost of a network hop. **HTTP** caching lets CDNs and browsers skip the request entirely.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'stampede',
      heading: 'Stopping a stampede',
      explanation:
        'When a popular key is cold, a hundred concurrent requests can all miss and hit the database. **Deduplicate in-flight requests**: share one promise per key, and remove it when it settles.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'stampede-code',
      heading: 'One promise per key',
      explanation: '`finally` removes the entry whether the load succeeds or fails, so the next miss tries again.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const inFlight = new Map();
function getProduct(id) {
  if (!inFlight.has(id)) {
    inFlight.set(id, loadProduct(id).finally(() => inFlight.delete(id)));
  }
  return inFlight.get(id);   // 100 concurrent callers → 1 query
}`,
      },
    },
    {
      id: 'csv-upload',
      heading: 'One user slows everyone',
      explanation:
        'If latency spikes for **all** users whenever one uploads a large CSV, the CSV is being parsed synchronously on the event loop. Stream it, move parsing to a worker thread, or hand it to a background job.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'diagnose',
      heading: 'Diagnosing a slow or leaking service',
      explanation:
        'Watch event loop delay first. Profile CPU with `--cpu-prof` or Clinic.js. Take heap snapshots with `node --inspect`: a heap that keeps rising after GC is a leak.\n\nSet `--max-old-space-size` (in MB) below the container’s memory limit.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-scale-cpu',
      prompt: 'A request handler must resize an image. How do you keep the event loop free?',
      options: ['Add more await keywords', 'Use cluster mode', 'Run it in a worker thread pool such as Piscina', 'Increase the libuv thread pool'],
      answer: 'Run it in a worker thread pool such as Piscina',
      explanation: 'Worker threads run CPU work in a separate V8 isolate.',
      stepId: 'workers',
    },
    {
      id: 'node-scale-containers',
      prompt: 'How should a containerised Node API use more CPU cores?',
      options: ['Raise UV_THREADPOOL_SIZE', 'cluster mode inside every container', 'One process per container, with more replicas', 'One huge container with PM2'],
      answer: 'One process per container, with more replicas',
      explanation: 'Let Kubernetes or ECS do the scaling.',
      stepId: 'tools',
    },
    {
      id: 'node-scale-202',
      prompt: 'A report takes five minutes to build. What should the API return?',
      options: ['202 Accepted with a job id, and let a queue worker build it', '200 after five minutes', '504', '201 immediately with the report'],
      answer: '202 Accepted with a job id, and let a queue worker build it',
      explanation: 'Workers scale separately from the API.',
      stepId: 'tools',
    },
    {
      id: 'node-scale-stateless',
      prompt: 'What must hold for horizontal scaling to work?',
      options: ['Every instance has its own sessions', 'Instances share memory', 'Requests are pinned to one instance', 'Any instance can serve any request'],
      answer: 'Any instance can serve any request',
      explanation: 'Keep sessions in Redis or a token, and files in object storage.',
      stepId: 'stateless',
    },
    {
      id: 'node-scale-inprocess',
      prompt: 'What is the main drawback of an in-process cache?',
      options: ['It can’t hold objects', 'Each instance has its own copy, lost on restart', 'It needs a network hop', 'It blocks the event loop'],
      answer: 'Each instance has its own copy, lost on restart',
      explanation: 'Redis is consistent across instances but costs a network hop.',
      stepId: 'caching',
    },
    {
      id: 'node-scale-stampede',
      prompt: '100 concurrent requests miss the cache for the same key. How do you avoid 100 database queries?',
      options: ['Share one in-flight promise per key', 'Add a longer TTL', 'Use cluster mode', 'Retry each query'],
      answer: 'Share one in-flight promise per key',
      explanation: 'Every caller awaits the same load.',
      stepId: 'stampede',
    },
    {
      id: 'node-scale-csv',
      prompt: 'Latency spikes for all users whenever one uploads a big CSV. Why?',
      options: ['The disk is full', 'TLS is slow for large bodies', 'The database is locked', 'The CSV is parsed synchronously on the event loop'],
      answer: 'The CSV is parsed synchronously on the event loop',
      explanation: 'Stream it, use a worker thread, or queue it.',
      stepId: 'csv-upload',
    },
    {
      id: 'node-scale-leak',
      prompt: 'What sign in heap snapshots points to a memory leak?',
      options: ['Event loop delay under 10 ms', 'High CPU', 'Many short-lived objects', 'The heap keeps rising after garbage collection'],
      answer: 'The heap keeps rising after garbage collection',
      explanation: 'Unbounded caches and listeners never removed are common causes.',
      stepId: 'diagnose',
    },
  ],
}
