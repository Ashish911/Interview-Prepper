import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Monolith Vs Microservices/System Design
 * Masterclass 10 — Monolith vs microservices.md, sections "The architecture
 * spectrum" and "Monoliths and modular monoliths" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const clients: FlowNode = { id: 'clients', name: 'Clients', tone: 'violet' }
const lb: FlowNode = { id: 'lb', name: 'Balancer', tone: 'orange' }
const copy = (n: number): FlowNode => ({ id: `app${n}`, name: `Copy ${n}`, sub: 'monolith', tone: 'blue' })
const db: FlowNode = { id: 'db', name: 'Database', sub: 'one schema', tone: 'green' }
const mod = (id: string, name: string, holds: string): FlowNode => ({ id, name, sub: 'same process', holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  strengths: {
    title: 'Monolith',
    nodes: [clients, lb, copy(1), copy(2), db],
    arrows: [
      { from: 'clients', to: 'lb', label: 'request' },
      { from: 'lb', to: 'app1', label: 'any copy' },
      { from: 'app1', to: 'db', label: 'one ACID transaction', tone: 'green' },
    ],
    caption: 'One deployable, scaled by running identical copies behind a load balancer.',
  },
  weaknesses: {
    title: 'Monolith at size',
    nodes: [clients, lb, { ...copy(1), holds: 'leak', tone: 'rose' }, { ...copy(2), holds: 'leak', tone: 'rose' }, db],
    arrows: [
      { from: 'lb', to: 'app1', label: 'every feature slows', tone: 'rose' },
      { from: 'lb', to: 'app2', label: 'every feature slows', tone: 'rose' },
    ],
    caption: 'One memory leak or bad query in any feature can take the whole app down.',
  },
  modular: {
    title: 'Modular monolith',
    nodes: [mod('orders', 'Orders', 'orders'), mod('billing', 'Billing', 'billing'), mod('catalogue', 'Catalogue', 'items')],
    arrows: [
      { from: 'orders', to: 'billing', label: 'public API, in-process' },
      { from: 'orders', to: 'catalogue', label: 'public API, in-process' },
    ],
    caption: 'One deployable, but each module owns its tables and exposes only a small API.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  spectrum: {
    title: 'The spectrum',
    layers: [
      { id: 'monolith', name: 'Monolith', note: 'Small team, unclear domain', tone: 'green', focus: true },
      { id: 'modular', name: 'Modular monolith', note: 'Modules with enforced boundaries', tone: 'green' },
      { id: 'few', name: 'A few services', note: 'Several teams, clear seams', tone: 'blue' },
      { id: 'micro', name: 'Microservices', note: 'Many autonomous teams', tone: 'violet' },
      { id: 'functions', name: 'Serverless functions', note: 'Spiky, event-driven glue', tone: 'orange' },
    ],
    caption: 'Start with a well-structured monolith; move up only where you have a concrete reason.',
  },
})

const board = boardVisual({
  conway: {
    title: 'What’s hurting now?',
    items: [
      { id: 'builds', name: 'Slow builds', mark: 'REASON', tone: 'green', markTone: 'green' },
      { id: 'conflicts', name: 'Merge conflicts', detail: 'Between teams', mark: 'REASON', tone: 'green', markTone: 'green' },
      { id: 'scale', name: 'One part needs 50× scale', mark: 'REASON', tone: 'green', markTone: 'green' },
      { id: 'deploy', name: 'One risky coupled deploy', mark: 'REASON', tone: 'green', markTone: 'green' },
      { id: 'modern', name: '“It’s modern”', mark: 'NOT ONE', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Conway’s law: systems mirror the organisation. Microservices mainly scale teams, not code.',
  },
})

export const architectureSpectrum: TechnicalTopic = {
  kind: 'technical',
  id: 'architecture-spectrum',
  title: 'The Architecture Spectrum',
  summary: 'Monolith to microservices is a spectrum; why the modular monolith is the usual starting point.',
  steps: [
    {
      id: 'spectrum',
      heading: 'A spectrum, not a binary',
      explanation:
        'The right point depends on team size, domain clarity and operational maturity, not on what large tech companies do.\n\n**Monolith**: one deployable, one codebase, usually one database; fits small teams and unclear domains. **Modular monolith**: one deployable split into modules with enforced boundaries. **A few services** split by major domain, for several teams with clear seams. **Microservices**: many small, independently deployable services, each owning its data, for many autonomous teams and differing scaling needs. **Serverless functions** for spiky, event-driven work and glue code.',
      callout: { kind: 'key-idea', text: 'Start with a well-structured monolith and split only where you have a concrete reason.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'conway',
      heading: 'Conway’s law and the real question',
      explanation:
        '**Conway’s law**: systems mirror the communication structure of the organisation that builds them. Microservices are mainly an **organisational** scaling tool: they let many teams ship independently. One team of six doesn’t have that problem.\n\nAsk **“what is hurting us now?”** Slow builds, merge conflicts between teams, one component needing 50× the scale of the rest, or a risky deploy that couples everything are legitimate reasons. “It’s modern” is not.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'strengths',
      heading: 'What a monolith does well',
      explanation:
        'One deploy, one log stream, one debugger. **Function calls** instead of network calls: fast, with no partial failures. **ACID transactions** across the whole domain. Easy refactoring across module lines.\n\nIt scales further than people expect: run many identical copies behind a load balancer, add caching and read replicas. Shopify and Stack Overflow ran very large monoliths for years.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'weaknesses',
      heading: 'Where it hurts as it grows',
      explanation:
        'Every change redeploys everything, so deploys get riskier and rarer. One memory leak or bad query can take down unrelated features. You scale the whole app even if only one part is hot. One technology stack for everything.\n\nWithout discipline the code becomes a **big ball of mud** with no boundaries.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'modular',
      heading: 'The modular monolith',
      explanation:
        'Keep one deployable, but split the code into modules aligned with **business domains** (orders, billing, catalogue). Each exposes a small public API and owns its own tables; others can’t reach into its internals or query its tables.\n\nEnforce it with tooling: **Spring Modulith** or **ArchUnit** tests in Java, **Nx module boundaries** or **dependency-cruiser** in TypeScript. You get most of the clarity of microservices with none of the network cost, and if a module later becomes a service, its boundary is already clean.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'The modular monolith is the underrated middle ground.' },
    },
  ],
  questions: [
    {
      id: 'arch-conway',
      prompt: 'According to Conway’s law, what are microservices mainly a tool for?',
      options: [
        'Avoiding the need for a database',
        'Reducing the number of deploys',
        'Scaling an organisation so many teams can ship independently',
        'Making each request faster',
      ],
      answer: 'Scaling an organisation so many teams can ship independently',
      explanation: 'Systems mirror the communication structure of the organisation that builds them.',
      stepId: 'conway',
    },
    {
      id: 'arch-reason',
      prompt: 'Which is NOT a legitimate reason to split a monolith?',
      options: [
        'It’s the modern way to build software',
        'A risky deploy couples everything together',
        'One component needs 50× the scale of the rest',
        'Teams keep hitting merge conflicts and blocking each other’s deploys',
      ],
      answer: 'It’s the modern way to build software',
      explanation: 'Ask “what is hurting us now?” rather than following fashion.',
      stepId: 'conway',
    },
    {
      id: 'arch-default',
      prompt: 'What is the common expert advice for a new product with a small team?',
      options: [
        'Use one serverless function per endpoint',
        'Start with a well-structured monolith and split only with a concrete reason',
        'Start with microservices so you never have to migrate',
        'Copy the architecture of a large tech company',
      ],
      answer: 'Start with a well-structured monolith and split only with a concrete reason',
      explanation: 'The right point on the spectrum depends on team size, domain clarity and operational maturity.',
      stepId: 'spectrum',
    },
    {
      id: 'arch-strength',
      prompt: 'Which is a genuine strength of a monolith?',
      options: [
        'Different languages per feature',
        'Each team deploys independently',
        'ACID transactions across the whole domain',
        'Scaling only the hot component',
      ],
      answer: 'ACID transactions across the whole domain',
      explanation: 'In-memory function calls and one database make transactions and debugging simple.',
      stepId: 'strengths',
    },
    {
      id: 'arch-scale',
      prompt: 'How does a monolith usually scale for traffic?',
      options: [
        'It can’t; it must be split first',
        'By splitting the database per feature',
        'Only by buying a bigger server',
        'Many identical copies behind a load balancer, plus caching and read replicas',
      ],
      answer: 'Many identical copies behind a load balancer, plus caching and read replicas',
      explanation: 'Shopify and Stack Overflow ran very large monoliths for years.',
      stepId: 'strengths',
    },
    {
      id: 'arch-weakness',
      prompt: 'Why do deploys of a large monolith tend to get rarer?',
      options: [
        'Each module needs its own pipeline',
        'Every change redeploys everything, so each deploy is riskier',
        'Monoliths can’t be deployed automatically',
        'The database must be migrated first every time',
      ],
      answer: 'Every change redeploys everything, so each deploy is riskier',
      explanation: 'And one bad change can take down unrelated features.',
      stepId: 'weaknesses',
    },
    {
      id: 'arch-modular',
      prompt: 'What makes a modular monolith “modular”?',
      options: [
        'Domain modules with small public APIs that own their tables, enforced by tooling',
        'Each module runs in its own container',
        'Modules call each other over HTTP',
        'Each module has its own database server',
      ],
      answer: 'Domain modules with small public APIs that own their tables, enforced by tooling',
      explanation: 'Spring Modulith or ArchUnit in Java; Nx boundaries or dependency-cruiser in TypeScript.',
      stepId: 'modular',
    },
  ],
}
