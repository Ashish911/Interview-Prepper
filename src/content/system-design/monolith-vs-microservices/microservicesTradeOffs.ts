import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Monolith Vs Microservices/System Design
 * Masterclass 10 — Monolith vs microservices.md, section "Microservices:
 * benefits and costs" (ADR-0001). Nothing here may contradict it; new facts go
 * back into it.
 */

const svc = (id: string, name: string, sub?: string): FlowNode => ({ id, name, sub, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  'chatty-chain': {
    title: 'Chatty synchronous chain',
    nodes: [svc('a', 'A', '99.9%'), svc('b', 'B', '99.9%'), svc('c', 'C', '99.9%'), svc('d', 'D', '99.9%')],
    arrows: [
      { from: 'a', to: 'b', label: 'call, wait' },
      { from: 'b', to: 'c', label: 'call, wait' },
      { from: 'c', to: 'd', label: 'call, wait' },
    ],
    caption: 'Latency adds up and availability multiplies down: four at 99.9% give about 99.6%.',
  },
  'distributed-monolith': {
    title: 'Distributed monolith',
    nodes: [svc('orders', 'Orders'), svc('billing', 'Billing'), { id: 'db', name: 'Shared DB', sub: 'same tables', holds: 'coupled', tone: 'rose' }],
    arrows: [
      { from: 'orders', to: 'db', label: 'writes orders table', tone: 'rose' },
      { from: 'billing', to: 'db', label: 'writes orders table', tone: 'rose' },
    ],
    caption: 'Two services writing the same tables: all of the cost, none of the benefit.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  trade: {
    title: 'The trade',
    sides: [{ name: 'Monolith', holds: '1', tone: 'green' }, { name: 'Microservices', holds: 'N', tone: 'violet' }],
    rows: [
      { id: 'complexity', label: 'Complexity lives in', values: ['The code', 'Ops + the network'] },
      { id: 'pays', label: 'Pays off when', values: ['One small team', 'Many teams ship alone'] },
      { id: 'hurts', label: 'Hurts when', values: ['Teams block each other', 'A small team goes early'] },
    ],
    caption: 'Microservices trade code complexity for operational and distributed-systems complexity.',
  },
  'benefits-costs': {
    title: 'Every benefit costs',
    sides: [{ name: 'Benefit', holds: '+', tone: 'green' }, { name: 'Its cost', holds: '−', tone: 'rose' }],
    rows: [
      { id: 'deploy', label: 'Deploys', values: ['Independent, daily', 'CI/CD + on-call per team'] },
      { id: 'scale', label: 'Scaling', values: ['Hot services alone', 'Slow, partial failures'] },
      { id: 'isolation', label: 'Faults', values: ['Isolated…', '…only with breakers'] },
      { id: 'tech', label: 'Tech choice', values: ['Freedom', 'Polyglot sprawl'] },
      { id: 'data', label: 'Data', values: ['Clear ownership', 'No joins: sagas'] },
    ],
    caption: 'Smaller codebases, but a system that is harder to understand: you’ll need tracing.',
  },
})

const board = boardVisual({
  prerequisites: {
    title: 'Before going micro',
    items: [
      { id: 'deploys', name: 'Automated deployments', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'observability', name: 'Logs, metrics, tracing', detail: 'Centralised', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'discovery', name: 'Discovery + API gateway', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'contracts', name: 'Contract testing', mark: 'MUST', tone: 'green', markTone: 'green' },
      { id: 'ownership', name: 'You build it, you run it', detail: 'Teams own services end to end', mark: 'MUST', tone: 'green', markTone: 'green' },
    ],
    caption: 'Without these you get the costs of microservices without the benefits.',
  },
})

export const microservicesTradeOffs: TechnicalTopic = {
  kind: 'technical',
  id: 'microservices-trade-offs',
  title: 'Microservices: Benefits and Costs',
  summary: 'What microservices buy you, what each benefit costs, the prerequisites and the anti-patterns.',
  steps: [
    {
      id: 'trade',
      heading: 'The trade',
      explanation:
        'Microservices trade **code complexity** for **operational and distributed-systems complexity**. They pay off when many teams need to ship independently, and hurt when a small team adopts them early.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'benefits-costs',
      heading: 'Every benefit has a cost',
      explanation:
        '**Independent deploys**, many times a day → every team needs CI/CD, monitoring, on-call and infrastructure skills.\n\n**Scale hot services alone** → network calls are slower and can fail partially.\n\n**Fault isolation** → only if you add timeouts, circuit breakers and fallbacks.\n\n**Technology freedom** → polyglot sprawl makes hiring and support harder.\n\n**Smaller codebases** → the *system* gets harder to understand; you need tracing.\n\n**Clear data ownership** → no cross-service joins or ACID transactions; sagas and eventual consistency.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'prerequisites',
      heading: 'Prerequisites before going micro',
      explanation:
        'Non-negotiable: **automated deployments**, **centralised logging, metrics and distributed tracing**, **service discovery**, an **API gateway**, **contract testing**, and teams that own their services end to end (“**you build it, you run it**”).',
      callout: { kind: 'watch-out', text: 'Without these, you get the costs of microservices without the benefits.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'distributed-monolith',
      heading: 'Anti-patterns: coupling in disguise',
      explanation:
        '**Distributed monolith**: services that must be deployed together or share a database. All of the cost, none of the benefit.\n\n**Shared database**: two services writing the same tables. Coupling moves from code into the schema, where it’s harder to see.\n\n**Shared “common” library holding business logic**, which forces lock-step upgrades.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'chatty-chain',
      heading: 'Anti-patterns: too many hops',
      explanation:
        '**Nano-services**: so small that one feature needs ten network hops.\n\n**Chatty synchronous chains**: A → B → C → D in series. Latency adds up and availability multiplies down: four services at 99.9% each give about **99.6%**.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'micro-trade',
      prompt: 'What do microservices trade away code complexity for?',
      options: [
        'Slower development',
        'A single shared database',
        'Less fault isolation',
        'Operational and distributed-systems complexity',
      ],
      answer: 'Operational and distributed-systems complexity',
      explanation: 'They pay off for many teams shipping independently; they hurt small teams adopting them early.',
      stepId: 'trade',
    },
    {
      id: 'micro-isolation',
      prompt: 'When do microservices actually give fault isolation?',
      options: [
        'Always, automatically',
        'Only when you add timeouts, circuit breakers and fallbacks',
        'Never',
        'Only when they share a database',
      ],
      answer: 'Only when you add timeouts, circuit breakers and fallbacks',
      explanation: 'Without them, one slow service drags its callers down with it.',
      stepId: 'benefits-costs',
    },
    {
      id: 'micro-data',
      prompt: 'What do you lose with clear per-service data ownership?',
      options: [
        'Monitoring',
        'Independent deploys',
        'The ability to scale',
        'Cross-service joins and ACID transactions',
      ],
      answer: 'Cross-service joins and ACID transactions',
      explanation: 'You use sagas and eventual consistency instead.',
      stepId: 'benefits-costs',
    },
    {
      id: 'micro-prereq',
      prompt: 'Which is a prerequisite before going to microservices?',
      options: [
        'One team owning every service',
        'Manual deploys with approvals',
        'A shared database for all services',
        'Centralised logging, metrics and distributed tracing',
      ],
      answer: 'Centralised logging, metrics and distributed tracing',
      explanation: 'Also automated deploys, service discovery, an API gateway, contract tests and end-to-end ownership.',
      stepId: 'prerequisites',
    },
    {
      id: 'micro-dist-monolith',
      prompt: 'What is a distributed monolith?',
      options: [
        'A monolith behind a load balancer',
        'Services that must be deployed together or share a database',
        'A modular monolith with enforced boundaries',
        'A monolith running in several regions',
      ],
      answer: 'Services that must be deployed together or share a database',
      explanation: 'All of the cost of microservices, none of the benefit.',
      stepId: 'distributed-monolith',
    },
    {
      id: 'micro-chain',
      prompt: 'Four services in a synchronous chain each have 99.9% availability. Roughly what is the chain’s availability?',
      options: ['99.99%', 'About 96%', '99.9%', 'About 99.6%'],
      answer: 'About 99.6%',
      explanation: '0.999⁴ ≈ 0.996: availability multiplies down as latency adds up.',
      stepId: 'chatty-chain',
    },
    {
      id: 'micro-common-lib',
      prompt: 'Why is a shared “common” library holding business logic an anti-pattern?',
      options: [
        'It removes the need for contract tests',
        'Libraries can’t be versioned',
        'It forces lock-step upgrades across services',
        'It makes builds faster',
      ],
      answer: 'It forces lock-step upgrades across services',
      explanation: 'The services are no longer independently deployable.',
      stepId: 'distributed-monolith',
    },
  ],
}
