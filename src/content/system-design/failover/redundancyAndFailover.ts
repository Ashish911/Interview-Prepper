import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Failover/System Design Masterclass 6 —
 * Failover and redundancy.md, sections "Redundancy patterns" and "Failover
 * mechanics" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const node = (id: string, name: string, holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id, name, holds, tone })
const storage: FlowNode = { id: 'storage', name: 'Storage', sub: 'checks epoch', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'detect-decide-redirect': {
    title: 'Detect, decide, redirect',
    nodes: [node('client', 'Clients', undefined, 'violet'), node('old', 'Old primary', 'dead', 'muted'), node('voters', 'Quorum', 'n = 3', 'paper'), node('new', 'New primary', 'leader')],
    arrows: [
      { from: 'voters', to: 'old', label: 'detect: heartbeats missed', tone: 'rose' },
      { from: 'voters', to: 'new', label: 'decide: elect a leader' },
      { from: 'client', to: 'new', label: 'redirect: DNS, LB, driver', tone: 'green' },
    ],
    caption: 'Every failover detects the failure, decides who takes over, then redirects traffic.',
  },
  'split-brain': {
    title: 'Split brain',
    nodes: [node('a', 'Node A', 'primary', 'rose'), node('b', 'Node B', 'primary', 'rose'), storage],
    arrows: [
      { from: 'a', to: 'storage', label: 'writes', tone: 'rose' },
      { from: 'b', to: 'storage', label: 'different writes', tone: 'rose' },
    ],
    caption: 'A partition lets two nodes each believe they’re primary, and the data diverges.',
  },
  fencing: {
    title: 'Fencing tokens',
    nodes: [node('a', 'Old leader', 'epoch 6', 'muted'), node('b', 'New leader', 'epoch 7'), storage],
    arrows: [
      { from: 'b', to: 'storage', label: 'write, epoch 7', tone: 'green' },
      { from: 'a', to: 'storage', label: 'write, epoch 6: rejected', tone: 'rose' },
    ],
    caption: 'Each new leader gets a higher epoch, and storage rejects writes from older epochs.',
  },
}

const flow = cacheFlowVisual(frames)

export const redundancyAndFailover: TechnicalTopic = {
  kind: 'technical',
  id: 'redundancy-and-failover',
  title: 'Redundancy and Failover Mechanics',
  summary: 'Active–active vs standbys, N+1, detect–decide–redirect, quorum, and preventing split brain.',
  steps: [
    {
      id: 'patterns',
      heading: 'Active or waiting',
      explanation:
        '**Active–active**: every copy serves, and the load balancer drops a failed one in seconds; needs spare headroom and shared or replicated state. **Hot standby**: kept in sync and ready in seconds to a minute; you pay for an idle copy. **Warm standby**: a scaled-down copy scaled up on failover, in minutes. **Cold standby / backup and restore**: built when needed, in hours; cheapest, with a long RTO.',
    },
    {
      id: 'n-plus-one',
      heading: 'N+1 and spreading zones',
      explanation:
        'If you need N instances for peak load, run **N+1** so losing one is harmless, or **N+2** so you can lose one during a deploy. Across three AZs, size each to survive losing another: run at about **67%** of total capacity or less.\n\nRules: independent failure domains (spread across AZs at minimum); stateless where possible; redundant data, not just compute; no single config service, DNS provider, NAT gateway or secrets store hiding behind it all.',
    },
    {
      id: 'detect',
      heading: 'Detect',
      explanation:
        '**Liveness**: is the process alive? Restart it if not. **Readiness**: can it serve now? Stop routing to it if not; keep it cheap. **Heartbeats**: missing N marks a node dead.\n\nThe trade-off: aggressive timeouts fail over fast but false-alarm on a GC pause; conservative ones are stable but slow. Typical: several missed checks over **10–30 s**.',
    },
    {
      id: 'detect-decide-redirect',
      heading: 'Decide, then redirect',
      explanation:
        '**Decide**: only one node may be primary, so use consensus (etcd, ZooKeeper, Consul, Raft) or a managed service (RDS Multi-AZ, Aurora). A **majority** must agree, so use an odd number of voters: 3 tolerate 1 failure, 5 tolerate 2.\n\n**Redirect**: the load balancer drops the target (seconds); DNS repoints the name (short TTLs, and clients, including the JVM DNS cache, must respect them); a floating IP moves; or topology-aware drivers reconnect (the AWS JDBC wrapper beats DNS for Aurora).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'split-brain',
      heading: 'Split brain',
      explanation:
        'The scariest failure: a partition makes two nodes each believe they’re primary, both accept writes, and the data diverges.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fencing',
      heading: 'Preventing split brain',
      explanation:
        '**Quorum**: a minority side can’t elect a leader. **Fencing tokens**: each new leader gets a higher epoch, and storage rejects writes from older ones. **STONITH**: cut the old primary off before promoting a new one.\n\n**Failback**: don’t switch straight back when the old primary recovers. It must resync as a replica first; many teams just make it the new standby.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'watch-out', text: 'Use an odd number of voters, and fence the old leader.' },
    },
  ],
  questions: [
    {
      id: 'red-active-active',
      prompt: 'What’s the main challenge of active–active redundancy?',
      options: [
        'Each copy needs spare headroom, and state must be shared or replicated',
        'Failover takes hours',
        'You pay for an idle copy',
        'It has the largest RPO',
      ],
      answer: 'Each copy needs spare headroom, and state must be shared or replicated',
      explanation: 'In return, there are no idle copies and failover takes seconds.',
      stepId: 'patterns',
    },
    {
      id: 'red-cold',
      prompt: 'Which pattern is cheapest, with the longest RTO?',
      options: ['Cold standby / backup and restore', 'Active–active', 'Hot standby', 'Warm standby'],
      answer: 'Cold standby / backup and restore',
      explanation: 'Infrastructure is created and data restored only when needed.',
      stepId: 'patterns',
    },
    {
      id: 'red-67',
      prompt: 'Across 3 AZs, how much of total capacity should you run at so losing one AZ is safe?',
      options: ['About 67% or less', 'About 90%', 'About 33%', '100%'],
      answer: 'About 67% or less',
      explanation: 'The two surviving zones must absorb the third’s load.',
      stepId: 'n-plus-one',
    },
    {
      id: 'red-timeouts',
      prompt: 'What’s the risk of very aggressive failure-detection timeouts?',
      options: [
        'False alarms during a GC pause or network blip',
        'Failover is too slow',
        'Split brain is impossible',
        'Health checks stop running',
      ],
      answer: 'False alarms during a GC pause or network blip',
      explanation: 'Typical: several missed checks over 10–30 s.',
      stepId: 'detect',
    },
    {
      id: 'red-voters',
      prompt: 'How many failures can a 5-voter consensus cluster tolerate?',
      options: ['2', '1', '3', '4'],
      answer: '2',
      explanation: 'A majority (3 of 5) must agree. 3 voters tolerate 1 failure.',
      stepId: 'detect-decide-redirect',
    },
    {
      id: 'red-dns',
      prompt: 'After a DNS-based failover, some clients keep hitting the dead node. Why?',
      options: [
        'They cache DNS beyond the TTL, like a JVM DNS cache',
        'The load balancer is sticky',
        'The new primary is down too',
        'Quorum wasn’t reached',
      ],
      answer: 'They cache DNS beyond the TTL, like a JVM DNS cache',
      explanation: 'Use short TTLs, and make sure clients respect them.',
      stepId: 'detect-decide-redirect',
    },
    {
      id: 'red-split-brain',
      prompt: 'What is split brain?',
      options: [
        'A partition makes two nodes each believe they’re primary, and both accept writes',
        'A node runs out of memory',
        'Two replicas lag differently',
        'A cache and database disagree',
      ],
      answer: 'A partition makes two nodes each believe they’re primary, and both accept writes',
      explanation: 'The data diverges.',
      stepId: 'split-brain',
    },
    {
      id: 'red-fencing',
      prompt: 'How do fencing tokens prevent split brain?',
      options: [
        'Each new leader gets a higher epoch, and storage rejects writes from older epochs',
        'They encrypt writes',
        'They slow down the old leader',
        'They add more voters',
      ],
      answer: 'Each new leader gets a higher epoch, and storage rejects writes from older epochs',
      explanation: 'Quorum and STONITH are the other defences.',
      stepId: 'fencing',
    },
    {
      id: 'red-failback',
      prompt: 'The old primary recovers. What should happen?',
      options: [
        'It resyncs as a replica first, often becoming the new standby',
        'Switch straight back to it',
        'Delete it',
        'Run both as primaries',
      ],
      answer: 'It resyncs as a replica first, often becoming the new standby',
      explanation: 'It missed writes while it was down.',
      stepId: 'fencing',
    },
  ],
}
