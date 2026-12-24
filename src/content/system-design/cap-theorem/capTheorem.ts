import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Cap Theorem/CAP theorem masterclass.md,
 * sections "Why CAP matters" to "Why “pick 2 of 3” is misleading"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const writer: FlowNode = { id: 'writer', name: 'Client 1', tone: 'violet' }
const reader: FlowNode = { id: 'reader', name: 'Client 2', tone: 'violet' }
const replica = (letter: string, holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({
  id: letter.toLowerCase(),
  name: `Node ${letter}`,
  holds,
  tone,
})
const split = [writer, replica('A', 'x = 2'), replica('B', 'x = 2'), replica('C', 'x = 1', 'rose'), reader]

const frames: Record<string, FlowFrame> = {
  'core-idea': {
    title: 'Healthy network',
    nodes: [writer, replica('A', 'x = 2'), replica('B', 'x = 2'), replica('C', 'x = 2')],
    arrows: [
      { from: 'writer', to: 'a', label: 'write x = 2' },
      { from: 'a', to: 'b', label: 'replicate' },
      { from: 'a', to: 'c', label: 'replicate' },
    ],
    caption: 'With a healthy network, every replica sees the write, and you get both C and A.',
  },
  partition: {
    title: 'Partition',
    nodes: split,
    arrows: [
      { from: 'writer', to: 'a', label: 'write x = 2 (acked)' },
      { from: 'a', to: 'b', label: 'replicate' },
      { from: 'a', to: 'c', label: 'replicate: lost', tone: 'rose', later: true },
    ],
    caption: 'The link to C drops. A and B have x = 2; C still has x = 1 and can’t tell.',
  },
  'choose-c': {
    title: 'Choose C: refuse',
    nodes: split,
    arrows: [
      { from: 'reader', to: 'c', label: 'read x' },
      { from: 'c', to: 'reader', label: 'error: try later', tone: 'rose' },
    ],
    caption: 'C refuses. The system stays consistent, but C is unavailable.',
  },
  'choose-a': {
    title: 'Choose A: answer',
    nodes: split,
    arrows: [
      { from: 'reader', to: 'c', label: 'read x' },
      { from: 'c', to: 'reader', label: 'x = 1 (stale)', tone: 'orange' },
    ],
    caption: 'C answers with what it has. The system stays available, but the read is stale.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'why-cap': {
    title: 'One choice per request',
    sides: [{ name: 'Answer now', holds: 'A', tone: 'green' }, { name: 'Refuse', holds: 'C', tone: 'blue' }],
    rows: [
      { id: 'gives', label: 'The replica returns', values: ['What it knows', 'An error, or waits'] },
      { id: 'risk', label: 'The risk', values: ['Stale data', 'Unavailable'] },
      { id: 'seen', label: 'You’ve seen it', values: ['Read replica lag', 'etcd without quorum'] },
      { id: 'dynamo', label: 'DynamoDB reads', values: ['Eventually consistent', 'Strong: costs 2x'] },
    ],
    caption: 'Once data lives on several machines and the network between them fails, every replica must pick.',
  },
  'interview-framing': {
    title: 'The better framing',
    sides: [{ name: 'Partition', holds: 'P', tone: 'rose' }, { name: 'Healthy', holds: 'E', tone: 'green' }],
    rows: [
      { id: 'trade', label: 'The trade', values: ['Availability or C', 'Latency or C'] },
      { id: 'c', label: 'Choosing C means', values: ['Refusing some requests', 'Waiting for replicas'] },
      { id: 'other', label: 'The other choice', values: ['Answer, maybe stale', 'Answer fast, maybe stale'] },
    ],
    caption: 'Partitions are a given; each operation picks a side. Outside one, the trade is latency: PACELC.',
  },
})

const timeline = timelineVisual({
  consistency: {
    title: 'Linearizable',
    events: [
      { id: 'start', at: 0.08, label: 'write v2', detail: 'starts', tone: 'blue' },
      { id: 'done', at: 0.35, label: 'write done', tone: 'green' },
      { id: 'read', at: 0.6, label: 'any read', detail: 'must return v2', tone: 'green' },
      { id: 'later', at: 0.88, label: 'any replica', detail: 'v2 too', tone: 'green' },
    ],
    ranges: [{ id: 'one', from: 0.35, to: 1, label: 'as if one copy', tone: 'blue' }],
    caption: 'Every read returns the latest completed write. Not the C in ACID, which means constraints hold.',
  },
})

const board = boardVisual({
  availability: {
    title: 'A in CAP',
    items: [
      { id: 'answers', name: 'Every live node answers', detail: 'A non-error response, eventually', mark: 'A', tone: 'green', markTone: 'green' },
      { id: 'refuses', name: 'One node refuses', detail: 'Even if the rest answer', mark: 'BREAKS A', tone: 'rose', markTone: 'rose' },
      { id: 'waits', name: 'A node waits forever', mark: 'BREAKS A', tone: 'rose', markTone: 'rose' },
      { id: 'uptime', name: '99.99% uptime', detail: 'A CP system can reach it too', mark: 'NOT A', tone: 'paper', markTone: 'orange' },
    ],
    caption: 'CP gives up availability only on the minority side, only during a partition.',
  },
  'partition-tolerance': {
    title: 'What counts as a partition',
    items: [
      { id: 'cable', name: 'A cut cable', tone: 'rose' },
      { id: 'gc', name: 'A long GC pause', tone: 'orange' },
      { id: 'nic', name: 'An overloaded NIC', tone: 'orange' },
      { id: 'routing', name: 'Asymmetric routing', tone: 'orange' },
      { id: 'slow', name: 'Too slow to reply', detail: 'Past your timeout, it may as well be gone', tone: 'violet' },
    ],
    caption: 'P means working by your rules while messages drop or stall. You can’t opt out of it.',
  },
  'pick-two': {
    title: 'Why “2 of 3” misleads',
    items: [
      { id: 'ca', name: '“CA” systems', detail: 'Only a single node, or a broken promise', mark: 'NOT REAL', tone: 'rose', markTone: 'rose' },
      { id: 'during', name: 'Only during a partition', detail: 'A healthy network gives you both', tone: 'blue' },
      { id: 'per-op', name: 'Per operation', detail: 'DynamoDB read mode, Cassandra levels, Mongo concerns', tone: 'green' },
    ],
    caption: 'Brewer argued against the Venn diagram himself, in “CAP Twelve Years Later” (2012).',
  },
})

export const capTheorem: TechnicalTopic = {
  kind: 'technical',
  id: 'cap-theorem',
  title: 'The CAP Theorem',
  summary: 'C, A and P defined precisely, the partition scenario, and why “pick 2 of 3” misleads.',
  steps: [
    {
      id: 'why-cap',
      heading: 'Answer now, or refuse',
      explanation:
        'Once your data lives on more than one machine, the network between them can fail. Then every replica has one choice per request: **answer now** with what it knows, or **refuse** until it can confirm it has the latest data.\n\nYou’ve seen it already: a read replica returns a value a few hundred milliseconds old; a ZooKeeper or etcd cluster refuses writes when it loses quorum; DynamoDB makes you choose between eventually and strongly consistent reads, and the strong one costs twice as much.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'core-idea',
      heading: 'The core idea',
      explanation:
        'When the network splits, a distributed system **can’t be both always correct and always responsive**. You decide in advance which one to give up, and for which data.\n\nEric Brewer proposed CAP as a conjecture in **2000**. Seth Gilbert and Nancy Lynch proved it formally in **2002**.',
      callout: { kind: 'key-idea', text: 'During a split: correct or responsive, not both. Decide per piece of data.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'consistency',
      heading: 'C: linearizability',
      explanation:
        '**Consistency** in CAP means **linearizability**: every read returns the most recent completed write, as if there were one copy of the data and every operation happened at a single instant.\n\nIt is **not** the C in ACID, which means constraints and invariants hold. A system can be fully ACID on one node and still not be linearizable across replicas.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'availability',
      heading: 'A: every request answered',
      explanation:
        '**Availability** means every request sent to a node that hasn’t crashed gets a **non-error response**. There’s no time limit, but the node must not refuse or wait forever.\n\nIt is **not** “99.99% uptime”. One working node that refuses a request breaks A, and a CP system can still hit 99.99%: it only gives up availability for the minority side during a partition.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'partition-tolerance',
      heading: 'P: not optional',
      explanation:
        '**Partition tolerance** means the system keeps working by its rules even when the network drops or delays any number of messages between nodes. It isn’t something you can opt out of.\n\nA partition isn’t just a cable cut. A node too slow to reply within your timeout is indistinguishable from one that’s cut off: long GC pauses, overloaded NICs and asymmetric routing all count.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'partition',
      heading: 'The scenario',
      explanation:
        'The network splits the replicas apart. A write of x = 2 is acknowledged on one side, while node C still holds x = 1.\n\nA client now asks C for x. Gilbert and Lynch’s proof is this exact scenario.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'choose-c',
      heading: 'Refuse: stay consistent',
      explanation:
        'C can **refuse to answer**. That keeps the system consistent, but makes that node unavailable.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'choose-a',
      heading: 'Answer: stay available',
      explanation:
        'Or C can **answer with what it has**. That keeps it available, but risks returning stale data.\n\nThere’s no third option, because C can’t tell “no new write has happened” apart from “a new write happened and I can’t see it”. CAP also says nothing about latency in normal operation; PACELC covers that.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'pick-two',
      heading: 'Why “pick 2 of 3” misleads',
      explanation:
        '**P isn’t optional**, so “CA” isn’t a real option: a CA system is really a single node, or a cluster that silently breaks its guarantees when the network fails. **The choice applies only during a partition**: on a healthy network a well-built system gives you both. **The choice can be made per operation**, not per database: DynamoDB read mode, Cassandra consistency level, MongoDB read and write concerns.\n\nBrewer himself argued against the Venn diagram in his 2012 article *CAP Twelve Years Later*.',
      callout: { kind: 'watch-out', text: 'Never call a distributed database “CA”. CA only exists on a single node.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'interview-framing',
      heading: 'The better framing',
      explanation:
        '“In a distributed system, partitions are a given. During one, each operation chooses between **refusing to answer (CP)** and **answering with possibly stale data (AP)**. Outside a partition, the real trade-off is **latency against consistency**. That’s PACELC.”',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'cap-c-means',
      prompt: 'What does the C in CAP mean?',
      options: [
        'Every node has the same schema',
        'Linearizability: every read returns the most recent completed write',
        'Replicas converge eventually',
        'Constraints and invariants hold, as in ACID',
      ],
      answer: 'Linearizability: every read returns the most recent completed write',
      explanation: 'It’s not ACID consistency. A system can be fully ACID on one node and still not linearizable across replicas.',
      stepId: 'consistency',
    },
    {
      id: 'cap-a-means',
      prompt: 'Which breaks availability in the CAP sense?',
      options: [
        'One working node refuses a request',
        'A crashed node returns nothing',
        'The system reaches only 99.9% uptime',
        'A response takes two seconds',
      ],
      answer: 'One working node refuses a request',
      explanation: 'A in CAP means every request to a node that hasn’t crashed gets a non-error response, with no time limit.',
      stepId: 'availability',
    },
    {
      id: 'cap-gc-pause',
      prompt: 'A node is stuck in a long GC pause and misses its timeouts. In CAP terms, what is that?',
      options: [
        'A partition: a slow node is indistinguishable from a cut-off one',
        'A crash, so CAP doesn’t apply',
        'A consistency violation',
        'Normal operation',
      ],
      answer: 'A partition: a slow node is indistinguishable from a cut-off one',
      explanation: 'A partition isn’t just a cable cut. Overloaded NICs and asymmetric routing count too.',
      stepId: 'partition-tolerance',
    },
    {
      id: 'cap-no-third',
      prompt: 'During a partition, why can’t node C both stay consistent and answer every read?',
      options: [
        'Reads are always routed to the leader',
        'It can’t tell “no new write happened” apart from “a write happened that I can’t see”',
        'Its clock is wrong',
        'It doesn’t have enough memory',
      ],
      answer: 'It can’t tell “no new write happened” apart from “a write happened that I can’t see”',
      explanation: 'So it must either refuse (C) or answer with what it has (A). There’s no third option.',
      stepId: 'choose-a',
    },
    {
      id: 'cap-proof',
      prompt: 'Who proposed CAP, and who proved it?',
      options: [
        'Abadi proposed it in 2010',
        'Lamport proposed and proved it in 1978',
        'Gilbert proposed it; Brewer proved it',
        'Brewer proposed it in 2000; Gilbert and Lynch proved it in 2002',
      ],
      answer: 'Brewer proposed it in 2000; Gilbert and Lynch proved it in 2002',
      explanation: 'Abadi’s 2010 contribution is PACELC.',
      stepId: 'core-idea',
    },
    {
      id: 'cap-ca',
      prompt: 'A team calls its Postgres primary-plus-replica setup “CA”. What’s wrong?',
      options: [
        'It should be called “AC”',
        'Partitions can happen once there’s a network between them; CA only exists on a single node',
        'Postgres replicas can’t be partitioned',
        'Nothing: Postgres is CA',
      ],
      answer: 'Partitions can happen once there’s a network between them; CA only exists on a single node',
      explanation: '“CA” really just describes the healthy-network case.',
      stepId: 'pick-two',
    },
    {
      id: 'cap-when',
      prompt: 'When does the C-or-A choice actually apply?',
      options: [
        'Only while a partition is happening',
        'All the time',
        'Only for writes',
        'Only during deploys',
      ],
      answer: 'Only while a partition is happening',
      explanation: 'On a healthy network, which is nearly all the time, a well-built system gives you both.',
      stepId: 'pick-two',
    },
    {
      id: 'cap-per-op',
      prompt: 'At what granularity can the CP-or-AP choice be made?',
      options: [
        'Per operation: e.g. DynamoDB read mode or Cassandra consistency level',
        'Only once, at install time',
        'Only per database product',
        'Only per data centre',
      ],
      answer: 'Per operation: e.g. DynamoDB read mode or Cassandra consistency level',
      explanation: 'Real apps mix them: strong writes for payments, eventual reads for a catalogue.',
      stepId: 'pick-two',
    },
  ],
}
