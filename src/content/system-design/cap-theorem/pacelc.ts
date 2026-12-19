import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Cap Theorem/CAP theorem masterclass.md,
 * sections "PACELC" and "The consistency spectrum", and self-check question 6
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'Author', tone: 'violet' }
const leader = (holds?: string): FlowNode => ({ id: 'leader', name: 'Leader', holds, tone: 'green' })
const follower = (holds?: string, sub = 'replica'): FlowNode => ({ id: 'follower', name: 'Follower', sub, holds, tone: 'paper' })

const frames: Record<string, FlowFrame> = {
  'latency-cost': {
    title: 'A strongly consistent write',
    nodes: [{ id: 'client', name: 'Client', tone: 'violet' }, leader(), follower(undefined, 'other Region')],
    arrows: [
      { from: 'client', to: 'leader', label: 'write' },
      { from: 'leader', to: 'follower', label: 'wait for quorum' },
      { from: 'follower', to: 'leader', label: 'ack, cross-Region' },
      { from: 'leader', to: 'client', label: 'done: ~80 ms', tone: 'orange' },
    ],
    caption: 'No partition, yet the write waits on a cross-Region round trip. That’s the E in PACELC.',
  },
  'read-your-writes': {
    title: 'Read-your-writes',
    nodes: [user, leader('new bio'), follower('old bio'), { id: 'other', name: 'Other user', tone: 'violet' }],
    arrows: [
      { from: 'user', to: 'leader', label: 'edit profile' },
      { from: 'user', to: 'leader', label: 'read own profile', tone: 'green' },
      { from: 'other', to: 'follower', label: 'old bio for a second' },
    ],
    caption: 'The author must see the edit. Everyone else can see it a second later.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  pacelc: {
    title: 'PACELC',
    sides: [{ name: 'If Partition', holds: 'P', tone: 'rose' }, { name: 'Else', holds: 'E', tone: 'green' }],
    rows: [
      { id: 'one', label: 'Choose', values: ['A: answer anyway', 'L: answer fast'] },
      { id: 'two', label: 'or', values: ['C: refuse', 'C: wait to agree'] },
      { id: 'when', label: 'How often', values: ['Rarely', 'Every request'] },
    ],
    caption: 'Daniel Abadi proposed it in 2010, extending CAP to normal operation.',
  },
})

const bars = barsVisual({
  'else-half': {
    title: 'How often you pay',
    bars: [
      { id: 'p', name: 'Partition trade', value: 2, label: 'rare', tone: 'rose' },
      { id: 'e', name: 'Latency trade', value: 100, label: 'every req', tone: 'green' },
    ],
    caption: 'Illustrative, not measured: partitions are rare, but consistency’s latency cost lands on every request.',
  },
})

const board = boardVisual({
  classifications: {
    title: 'Classifying systems',
    items: [
      { id: 'cassandra', name: 'Cassandra at ONE', detail: 'Available in a partition, fast otherwise', mark: 'PA/EL', tone: 'green', markTone: 'green' },
      { id: 'etcd', name: 'etcd', detail: 'Consistent always, pays latency for it', mark: 'PC/EC', tone: 'blue', markTone: 'blue' },
      { id: 'mongo', name: 'MongoDB (Abadi)', detail: 'Mixes the halves', mark: 'PA/EC', tone: 'violet', markTone: 'violet' },
      { id: 'dynamo', name: 'DynamoDB MRSC', detail: 'Global tables in strong mode', mark: 'PC/EC', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'Each system gets two letters for each half: what it does in a partition, and what it does else.',
  },
})

const stack = stackVisual({
  spectrum: {
    title: 'A spectrum',
    layers: [
      { id: 'eventual', name: 'Eventual', tone: 'paper' },
      { id: 'monotonic', name: 'Monotonic reads', tone: 'paper' },
      { id: 'ryw', name: 'Read-your-writes', tone: 'green' },
      { id: 'causal', name: 'Causal', tone: 'green' },
      { id: 'sequential', name: 'Sequential', tone: 'blue' },
      { id: 'linearizable', name: 'Linearizable', note: 'Costs the most latency', tone: 'violet' },
    ],
    caption: 'Most features need a level in between, not full linearizability. Stronger costs latency and availability.',
  },
})

export const pacelc: TechnicalTopic = {
  kind: 'technical',
  id: 'pacelc-and-consistency',
  title: 'PACELC and the Consistency Spectrum',
  summary: 'The latency-vs-consistency trade you pay every day, and the levels between strong and eventual.',
  steps: [
    {
      id: 'pacelc',
      heading: 'PACELC',
      explanation:
        'PACELC extends CAP to normal operation: if there’s a **P**artition, choose **A**vailability or **C**onsistency; **E**lse choose **L**atency or **C**onsistency.\n\nDaniel Abadi proposed it in 2010 and published it in IEEE Computer in 2012.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'else-half',
      heading: 'The everyday half',
      explanation:
        'Partitions are rare, but you pay the latency cost of consistency on **every request**. So in practice the **E half drives most design decisions**.',
      callout: { kind: 'key-idea', text: 'Partitions are rare; latency is the everyday trade-off.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'latency-cost',
      heading: 'Why strong costs latency',
      explanation:
        'A strongly consistent write has to wait for a quorum or the leader, often across availability zones or Regions. A **1 ms local read can become an 80 ms cross-Region round trip**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'classifications',
      heading: 'Classifying systems',
      explanation:
        '**Cassandra at ONE** is **PA/EL**: available during a partition, low latency otherwise. **etcd** is **PC/EC**: consistent during a partition, and it accepts extra latency to stay consistent otherwise.\n\nSome systems mix the halves: Abadi classed **MongoDB as PA/EC**, and DynamoDB global tables in **MRSC** mode behave as **PC/EC**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'spectrum',
      heading: 'A spectrum, not a switch',
      explanation:
        'Consistency isn’t a switch between “strong” and “eventual”. There are well-defined levels in between, and **most features need one of those** rather than full linearizability.\n\nStronger guarantees cost latency and availability.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'read-your-writes',
      heading: 'Read-your-writes',
      explanation:
        'The level users notice most is **read-your-writes**, part of session consistency. After someone edits their profile they must see the change, even if other users see it a second later.\n\nGet it by routing that user’s reads to the **leader for a short window**, by **sticky sessions**, or with **session tokens** such as MongoDB causal sessions or Cosmos DB session consistency.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'pacelc-expand',
      prompt: 'What does PACELC say?',
      options: [
        'If Partition, choose Availability or Consistency; Else, choose Latency or Consistency',
        'Partitions Always Cause Errors, Latency Comes Cheap',
        'Pick any two of Partition, Availability, Consistency, Latency',
        'If Partition, choose Latency; Else, choose Consistency',
      ],
      answer: 'If Partition, choose Availability or Consistency; Else, choose Latency or Consistency',
      explanation: 'It adds the healthy-network trade-off that CAP leaves out.',
      stepId: 'pacelc',
    },
    {
      id: 'pacelc-why-e',
      prompt: 'Why does the “Else” half of PACELC drive most design decisions?',
      options: [
        'Partitions are rare, but the latency cost of consistency is paid on every request',
        'The Else half is easier to implement',
        'CAP doesn’t apply to modern databases',
        'Latency only matters during partitions',
      ],
      answer: 'Partitions are rare, but the latency cost of consistency is paid on every request',
      explanation: 'You live in the E case nearly all the time.',
      stepId: 'else-half',
    },
    {
      id: 'pacelc-latency',
      prompt: 'Why does strong consistency cost latency even with no partition?',
      options: [
        'A write must wait for a quorum or the leader, often across AZs or Regions',
        'Strong consistency disables indexes',
        'Every read must scan every replica’s disk',
        'It forces TLS renegotiation',
      ],
      answer: 'A write must wait for a quorum or the leader, often across AZs or Regions',
      explanation: 'A 1 ms local read can become an 80 ms cross-Region round trip.',
      stepId: 'latency-cost',
    },
    {
      id: 'pacelc-cassandra',
      prompt: 'Under PACELC, how do you classify Cassandra at consistency level ONE?',
      options: ['PA/EL', 'PC/EC', 'PA/EC', 'PC/EL'],
      answer: 'PA/EL',
      explanation: 'Available during a partition, and low latency otherwise.',
      stepId: 'classifications',
    },
    {
      id: 'pacelc-etcd',
      prompt: 'Under PACELC, how do you classify etcd?',
      options: ['PC/EC', 'PA/EL', 'PA/EC', 'PC/EL'],
      answer: 'PC/EC',
      explanation: 'Consistent during a partition, and it accepts extra latency to stay consistent otherwise.',
      stepId: 'classifications',
    },
    {
      id: 'pacelc-ryw',
      prompt: 'Which consistency level do users notice most?',
      options: ['Read-your-writes', 'Linearizability', 'Eventual consistency', 'Serializability'],
      answer: 'Read-your-writes',
      explanation: 'After editing their profile, a user must see the change, even if others see it a second later.',
      stepId: 'read-your-writes',
    },
    {
      id: 'pacelc-ryw-how',
      prompt: 'Which is a way to give a user read-your-writes on a replicated store?',
      options: [
        'Route that user’s reads to the leader for a short window',
        'Raise the replication factor',
        'Use last-writer-wins',
        'Read at consistency level ONE',
      ],
      answer: 'Route that user’s reads to the leader for a short window',
      explanation: 'Sticky sessions or session tokens (MongoDB causal sessions, Cosmos DB session consistency) also work.',
      stepId: 'read-your-writes',
    },
  ],
}
