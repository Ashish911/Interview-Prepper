import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Load Balancing/Load balancing
 * masterclass.md, section "Algorithms" and self-check questions 1 and 4
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const lb: FlowNode = { id: 'lb', name: 'Load balancer', tone: 'orange' }
const target = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({
  id: `t${n}`,
  name: `Target ${n}`,
  holds,
  tone,
})
const app: FlowNode = { id: 'app', name: 'App', tone: 'violet' }
const node = (n: number, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({
  id: `n${n}`,
  name: `Cache ${n}`,
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  'round-robin': {
    title: 'Round robin',
    nodes: [lb, target(1, '5 ms'), target(2, '3 s', 'rose'), target(3, '5 ms')],
    arrows: [
      { from: 'lb', to: 't1', label: 'request 1' },
      { from: 'lb', to: 't2', label: 'request 2', tone: 'rose' },
      { from: 'lb', to: 't3', label: 'request 3' },
      { from: 'lb', to: 't1', label: 'request 4' },
    ],
    caption: 'Each target gets the next request in turn, even one stuck on a 3-second export.',
  },
  'least-outstanding': {
    title: 'Least outstanding',
    nodes: [lb, target(1, '0'), target(2, '4', 'rose'), target(3, '1')],
    arrows: [{ from: 'lb', to: 't1', label: 'fewest in flight', tone: 'green' }],
    caption: 'The next request goes to the target with the fewest requests in flight.',
  },
  'mod-n': {
    title: 'hash(key) % N',
    nodes: [app, node(1, 'moved', 'rose'), node(2, 'moved', 'rose'), node(3, 'moved', 'rose'), node(5, 'new', 'green')],
    arrows: [
      { from: 'app', to: 'n1', label: 'key remapped', tone: 'rose' },
      { from: 'app', to: 'n2', label: 'key remapped', tone: 'rose' },
      { from: 'app', to: 'n5', label: 'N: 4 → 5' },
    ],
    caption: 'Going from 4 to 5 nodes remaps about 80% of keys, so the hit rate collapses.',
  },
  'consistent-hashing': {
    title: 'Consistent hashing',
    nodes: [app, node(1, 'kept'), node(2, 'kept'), node(3, 'kept'), node(5, 'new', 'green')],
    arrows: [{ from: 'app', to: 'n5', label: '~1/N of keys move', tone: 'green' }],
    caption: 'On a ring, the new node takes only the keys next to it. The rest stay where they were.',
  },
  'two-choices': {
    title: 'Two random choices',
    nodes: [
      { id: 'lb', name: 'Balancer', tone: 'orange' },
      { id: 't1', name: 'Target 1', holds: '3', tone: 'green' },
      { id: 't2', name: 'Target 2', holds: '9', tone: 'rose' },
      { id: 't3', name: 'Target 3', holds: '5' },
    ],
    arrows: [
      { from: 'lb', to: 't1', label: 'sample', later: true },
      { from: 'lb', to: 't2', label: 'sample', later: true },
      { from: 'lb', to: 't1', label: 'less loaded', tone: 'green' },
    ],
    caption: 'Pick two at random, send to the lighter. IP hash is simpler stickiness, but a whole NAT lands on one target.',
  },
  'latency-geo': {
    title: 'Nearest Region',
    nodes: [
      { id: 'user', name: 'User', sub: 'Melbourne', tone: 'violet' },
      { id: 'dns', name: 'Route 53', sub: 'latency', tone: 'orange' },
      { id: 'syd', name: 'Sydney', holds: 'near', tone: 'green' },
      { id: 'use1', name: 'US East', holds: 'far', tone: 'paper' },
    ],
    arrows: [
      { from: 'user', to: 'dns', label: 'resolve' },
      { from: 'user', to: 'syd', label: 'connect', tone: 'green' },
    ],
    caption: 'Each client goes to its fastest endpoint, but only as quickly as DNS TTLs and caches allow.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'which-target': {
    title: 'Pick an algorithm',
    items: [
      { id: 'rr', name: 'Round robin', detail: 'Requests cost about the same', mark: 'DEFAULT', tone: 'green', markTone: 'green' },
      { id: 'lor', name: 'Least outstanding', detail: 'Request costs vary', tone: 'blue' },
      { id: 'two', name: 'Two random choices', detail: 'Large fleets, distributed balancers', tone: 'blue' },
      { id: 'hash', name: 'Hashing', detail: 'Affinity: the same key, the same target', tone: 'violet' },
      { id: 'geo', name: 'Latency or geo', detail: 'Across Regions', tone: 'orange' },
    ],
    caption: 'Whatever the algorithm, it only ever chooses among healthy targets.',
  },
})

const bars = barsVisual({
  'mixed-requests': {
    title: 'Mixed request costs',
    scale: 'log',
    bars: [
      { id: 'lookup', name: 'Lookup', value: 5, label: '5 ms', tone: 'green' },
      { id: 'export', name: 'Report export', value: 3000, label: '3 s', tone: 'rose' },
    ],
    caption: 'Round robin queues lookups behind exports. Use least outstanding requests, or move exports to async jobs.',
  },
})

export const loadBalancingAlgorithms: TechnicalTopic = {
  kind: 'technical',
  id: 'load-balancing-algorithms',
  title: 'Load Balancing Algorithms',
  summary: 'Round robin, least outstanding requests, consistent hashing, and when each one fails.',
  steps: [
    {
      id: 'which-target',
      heading: 'Which target next?',
      explanation:
        'The algorithm decides which **healthy** target gets the next request.\n\nRound robin is fine when requests cost about the same. Choose something smarter when they don’t.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'round-robin',
      heading: 'Round robin',
      explanation:
        '**Round robin** picks the next target in turn. It’s the ALB default, and right when requests are similar and instances identical. It’s weak when some requests are 100x heavier, or instances differ in size.\n\n**Weighted round robin** goes in turn, proportional to weight: for mixed instance sizes, or a canary release at 90/10 between versions.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'least-outstanding',
      heading: 'Least outstanding requests',
      explanation:
        '**Least connections** or **least outstanding requests** picks the target with the fewest in-flight requests. Use it when request durations vary widely, or connections are long-lived.\n\nIt tracks slightly more state, and a new instance can be flooded. **Slow start** fixes that: a cold JVM with empty caches and filling pools shouldn’t get a full share at once, so ALB ramps it up over a configured window.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'mixed-requests',
      heading: 'Mixed request costs',
      explanation:
        'Your API mixes 5 ms lookups with 3-second report exports, and round robin gives some instances long queues.\n\nSwitch to **least outstanding requests**. Better still, move exports to an **async job** (queue plus worker, then poll or notify), or give them their own target group with path-based routing.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'two-choices',
      heading: 'Two choices and IP hash',
      explanation:
        '**Random with two choices** picks two targets at random and sends to the less loaded. It suits large fleets and distributed balancers, but needs load information.\n\n**IP hash** (`hash(client IP) % N`) gives simple stickiness without cookies. But clients behind one NAT all land on one target, and the spread is uneven.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'mod-n',
      heading: 'Why % N breaks caches',
      explanation:
        'A cache cluster goes from 4 to 5 nodes and the hit rate collapses. Plain `hash(key) % N` remaps about **80% of keys** when N changes from 4 to 5, so almost every key now lives on a node that doesn’t have it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'consistent-hashing',
      heading: 'Consistent hashing',
      explanation:
        '**Consistent hashing** maps keys onto a ring, and each key goes to the nearest node. Adding a node moves only about **1/N of keys**. It needs **virtual nodes** to spread load evenly.\n\nUse it for cache clusters and sharded state.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'latency-geo',
      heading: 'Latency and geography',
      explanation:
        '**Latency or geo-based** routing sends each client to the fastest or nearest endpoint: multi-Region routing, such as Route 53 latency records.\n\nIt depends on DNS TTLs and caching.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'algo-rr-default',
      prompt: 'What is the ALB’s default algorithm, and when is it right?',
      options: [
        'IP hash, for stickiness',
        'Round robin, when requests are similar and instances identical',
        'Consistent hashing, for caches',
        'Least outstanding requests, when durations vary',
      ],
      answer: 'Round robin, when requests are similar and instances identical',
      explanation: 'It falls down when some requests are far heavier than others.',
      stepId: 'round-robin',
    },
    {
      id: 'algo-canary',
      prompt: 'You want 90% of traffic on v1 and 10% on a v2 canary. Which algorithm?',
      options: ['Random with two choices', 'IP hash', 'Weighted round robin', 'Least connections'],
      answer: 'Weighted round robin',
      explanation: 'Targets get requests in turn, in proportion to their weights.',
      stepId: 'round-robin',
    },
    {
      id: 'algo-mixed',
      prompt: 'An API mixes 5 ms lookups with 3-second exports, and round robin builds long queues. What’s the quickest change?',
      options: [
        'Add sticky sessions',
        'Lower the health check interval',
        'Switch to least outstanding requests',
        'Switch to IP hash',
      ],
      answer: 'Switch to least outstanding requests',
      explanation: 'Busy instances get fewer new requests. Moving exports to an async job is even better.',
      stepId: 'mixed-requests',
    },
    {
      id: 'algo-slow-start',
      prompt: 'A new instance joins under least outstanding requests and is flooded before it warms up. What helps?',
      options: ['Slow start', 'IP hash', 'A deeper health check', 'A shorter deregistration delay'],
      answer: 'Slow start',
      explanation: 'It ramps the new target’s share up over a configured window, while its JVM and caches warm.',
      stepId: 'least-outstanding',
    },
    {
      id: 'algo-nat',
      prompt: 'What’s the weakness of IP hash balancing?',
      options: [
        'It needs cookies',
        'Clients behind one NAT all land on one target',
        'It can’t do stickiness',
        'It needs load information from every target',
      ],
      answer: 'Clients behind one NAT all land on one target',
      explanation: 'They share one public IP, so they hash to the same place, and the spread is uneven.',
      stepId: 'two-choices',
    },
    {
      id: 'algo-mod-n',
      prompt: 'A cache cluster using hash(key) % N grows from 4 to 5 nodes. Roughly how many keys remap?',
      options: ['About 1/N', 'About 20%', 'About 80%', 'None'],
      answer: 'About 80%',
      explanation: 'That’s why the hit rate collapses. Consistent hashing moves only about 1/N.',
      stepId: 'mod-n',
    },
    {
      id: 'algo-consistent',
      prompt: 'What does consistent hashing need to spread load evenly?',
      options: ['Sticky sessions', 'Slow start', 'A larger N', 'Virtual nodes'],
      answer: 'Virtual nodes',
      explanation: 'Each physical node takes many points on the ring, which evens out the gaps.',
      stepId: 'consistent-hashing',
    },
  ],
}
