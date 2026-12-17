import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Failover/System Design Masterclass 6 —
 * Failover and redundancy.md, sections "Pitfalls and testing" and "Interview
 * playbook and cheat sheet" (ADR-0001). Nothing here may contradict it; new
 * facts go back into it.
 */

const lb: FlowNode = { id: 'lb', name: 'Load balancer', tone: 'orange' }
const node = (n: number, holds: string, tone: FlowNode['tone']): FlowNode => ({ id: `n${n}`, name: `Node ${n}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  cascade: {
    title: 'Cascading failure',
    nodes: [lb, node(1, 'dead', 'muted'), node(2, '150%', 'rose'), node(3, '150%', 'rose')],
    arrows: [
      { from: 'lb', to: 'n2', label: 'its share + half of 1’s', tone: 'rose' },
      { from: 'lb', to: 'n3', label: 'its share + half of 1’s', tone: 'rose' },
    ],
    caption: 'The survivors absorb the dead node’s traffic, overload, and die too. N+1 headroom prevents it.',
  },
}

const flow = cacheFlowVisual(frames)

export const failoverPitfallsAndTesting: TechnicalTopic = {
  kind: 'technical',
  id: 'failover-pitfalls-and-testing',
  title: 'Failover Pitfalls and Testing',
  summary: 'Why redundant systems still go down, and game days, chaos and restore drills to prove they won’t.',
  steps: [
    {
      id: 'untested',
      heading: 'An untested failover is a hope',
      explanation:
        'Most real outages involving redundancy happen because the **failover path itself** was broken, too slow, or set off a cascade.',
    },
    {
      id: 'cascade',
      heading: 'Cascades, storms and herds',
      explanation:
        '**Cascading failure**: one of three nodes dies, the other two absorb its traffic, overload and die too. Fix with N+1 headroom, load shedding and rate limits. **Retry storms**: every client retries at once against the new primary; use backoff, jitter and retry budgets. **Thundering herd on recovery**: cold caches and pools reconnecting all at once; warm up gradually.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hidden-pitfalls',
      heading: 'Hidden pitfalls',
      explanation:
        '**Stale DNS** keeps clients on a dead endpoint. **Health checks that lie**: a deep one takes every instance out when a dependency is slow; a shallow one keeps routing to a process that can’t serve. **Hidden shared dependencies**: both paths use the same auth service or the same expired credential. **Correlated deploys**: the same bad config to every AZ at once; deploy one AZ or cell at a time, with automatic rollback.',
    },
    {
      id: 'bimodal',
      heading: 'Bimodal behaviour',
      explanation:
        'A system that behaves differently in failure mode runs a **cold path** that’s rarely executed, so it’s the path most likely to be broken.\n\nPrefer designs where the failure path is **exercised constantly**, as in active–active.',
      callout: { kind: 'key-idea', text: 'Prefer designs whose failure path runs every day.' },
    },
    {
      id: 'testing',
      heading: 'How to test',
      explanation:
        '1 **Game days**: deliberately fail something and watch the response. 2 **Chaos engineering**: controlled failure injection, ideally in production with a small blast radius (AWS Fault Injection Service, Chaos Monkey, Gremlin, LitmusChaos). 3 **Database failover drills**: RDS “reboot with failover”, measuring the RTO the app really sees. 4 **Regional evacuation tests.** 5 **Restore tests** on a schedule.\n\nRecord the measured RTO and RPO from each drill against the targets.',
    },
    {
      id: 'failover-playbook',
      heading: 'In the interview',
      explanation:
        'State the target (nines, RTO, RPO), walk the request path layer by layer naming each SPOF and its fix, then say how you’d prove it works.\n\nInstance failure → stateless app, N+1, health checks. AZ failure → spread across 3 AZs, size to lose one. DB failure → Multi-AZ or Aurora replicas. Region failure → pilot light, warm standby or active–active by RTO and RPO. Split brain → quorum and fencing.',
    },
  ],
  questions: [
    {
      id: 'fot-cascade',
      prompt: 'One of three nodes dies, and the other two overload and die too. What prevents this?',
      options: ['N+1 headroom, load shedding and rate limits', 'A shorter DNS TTL', 'More retries', 'Deeper health checks'],
      answer: 'N+1 headroom, load shedding and rate limits',
      explanation: 'That’s a cascading failure.',
      stepId: 'cascade',
    },
    {
      id: 'fot-retry-storm',
      prompt: 'During failover, every client retries at once against the new primary. What helps?',
      options: ['Backoff, jitter and retry budgets', 'Retrying faster', 'Sticky sessions', 'A larger standby'],
      answer: 'Backoff, jitter and retry budgets',
      explanation: 'The Timeouts and Retries Module covers this in depth.',
      stepId: 'cascade',
    },
    {
      id: 'fot-shared-dep',
      prompt: 'Both “redundant” paths fail together because they share one auth service. What is this?',
      options: ['A hidden shared dependency', 'Split brain', 'A cold standby', 'Replication lag'],
      answer: 'A hidden shared dependency',
      explanation: 'Look for shared config, DNS, certificates and credentials too.',
      stepId: 'hidden-pitfalls',
    },
    {
      id: 'fot-correlated',
      prompt: 'How do you stop one bad config from hitting every AZ at once?',
      options: ['Deploy one AZ or cell at a time, with automatic rollback', 'Deploy faster', 'Use more AZs', 'Turn off health checks during deploys'],
      answer: 'Deploy one AZ or cell at a time, with automatic rollback',
      explanation: 'Correlated deploys defeat redundancy.',
      stepId: 'hidden-pitfalls',
    },
    {
      id: 'fot-bimodal',
      prompt: 'Why prefer designs where the failure path runs constantly, as in active–active?',
      options: [
        'A rarely executed cold path is the one most likely to be broken when you need it',
        'They’re cheaper',
        'They need no monitoring',
        'They have no SPOFs by definition',
      ],
      answer: 'A rarely executed cold path is the one most likely to be broken when you need it',
      explanation: 'That’s bimodal behaviour.',
      stepId: 'bimodal',
    },
    {
      id: 'fot-drill',
      prompt: 'How do you find the real RTO of an RDS failover?',
      options: [
        'Run a “reboot with failover” drill and measure what the app sees, including reconnects',
        'Read the AWS documentation',
        'Assume 30 seconds',
        'Wait for a real outage',
      ],
      answer: 'Run a “reboot with failover” drill and measure what the app sees, including reconnects',
      explanation: 'Record the measured RTO and RPO against the targets.',
      stepId: 'testing',
    },
    {
      id: 'fot-chaos',
      prompt: 'What is chaos engineering?',
      options: [
        'Injecting failures in a controlled way, ideally in production with a small blast radius',
        'Deploying without tests',
        'Randomly deleting backups',
        'Load testing at 10x traffic',
      ],
      answer: 'Injecting failures in a controlled way, ideally in production with a small blast radius',
      explanation: 'AWS Fault Injection Service, Chaos Monkey, Gremlin, LitmusChaos.',
      stepId: 'testing',
    },
  ],
}
