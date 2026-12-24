import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 19 — Multi-region.md, its Source Document (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'Traveller', sub: 'in London', tone: 'violet' }
const edge: FlowNode = { id: 'edge', name: 'Edge', sub: 'nearest', tone: 'orange' }
const directory: FlowNode = { id: 'dir', name: 'Directory', sub: 'global', holds: 't→ap', tone: 'paper' }
const region = (id: string, name: string, holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id, name, holds, tone })

const frames: Record<string, FlowFrame> = {
  routing: {
    title: 'Home region per tenant',
    nodes: [user, edge, directory, region('ap', 'Sydney', 'home'), region('eu', 'Frankfurt', 'other', 'blue')],
    arrows: [
      { from: 'user', to: 'edge', label: 'nearest edge' },
      { from: 'edge', to: 'dir', label: 'tenant’s home?' },
      { from: 'edge', to: 'ap', label: 'over the backbone', tone: 'green' },
    ],
    caption: 'A traveller still reaches their tenant’s data, with more latency; each tenant has one writer.',
  },
  failover: {
    title: 'Home region fails',
    nodes: [edge, directory, region('ap', 'Sydney', 'down', 'muted'), region('dr', 'Melbourne', 'DR', 'green')],
    arrows: [
      { from: 'dr', to: 'dr', label: 'promote replicas, scale up' },
      { from: 'edge', to: 'dir', label: 'repoint tenants to DR' },
      { from: 'edge', to: 'dr', label: 'traffic', tone: 'green' },
    ],
    caption: 'RPO is the replication lag: the last second or so of writes may need reconciling later.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  goals: {
    title: 'Three goals, one prompt',
    items: [
      { id: 'dr', name: 'Disaster recovery', detail: 'RTO 15 min, RPO under a minute', tone: 'rose' },
      { id: 'latency', name: 'Low latency', detail: 'Serve users nearby', tone: 'blue' },
      { id: 'residency', name: 'Data residency', detail: 'EU data stays in the EU', tone: 'violet' },
      { id: 'cost', name: 'Budget', detail: 'Active–active can cost 2× or more', tone: 'orange' },
    ],
    caption: 'Cross-region round trips cost ~100–300 ms. Keep most requests inside one region.',
  },
  topologies: {
    title: 'Topologies',
    items: [
      { id: 'ap', name: 'Active–passive', detail: 'Simple; far users slow', tone: 'paper' },
      { id: 'rlwg', name: 'Read local, write global', detail: 'Fast reads, slow far writes', tone: 'blue' },
      { id: 'home', name: 'Home region per tenant', detail: 'Low latency, residency, no conflicts', mark: 'USUALLY', tone: 'green', markTone: 'green' },
      { id: 'aa', name: 'Active–active writers', detail: 'Fast everywhere, but conflicts', tone: 'orange' },
      { id: 'global', name: 'Global consistent DB', detail: 'RPO 0; writes pay consensus', tone: 'violet' },
    ],
    caption: 'A German company mostly collaborates in Germany: Frankfurt is its home.',
  },
  data: {
    title: 'Replicate by data type',
    items: [
      { id: 'tenant', name: 'Tenant data', detail: 'Home writer, async to DR pair', tone: 'blue' },
      { id: 'directory', name: 'Directory, accounts', detail: 'Global tables; LWW is fine', tone: 'green' },
      { id: 'counters', name: 'Counters, presence', detail: 'CRDT-style merges', tone: 'violet' },
      { id: 'money', name: 'Money, inventory', detail: 'One authority per item', mark: 'NEVER LWW', tone: 'rose', markTone: 'rose' },
      { id: 'caches', name: 'Caches', detail: 'Regional, never replicated', tone: 'paper' },
    ],
    caption: 'Global uniqueness: reserve through one global authority before creating regionally.',
  },
  testing: {
    title: 'Hidden single-region deps',
    items: [
      { id: 'control', name: 'Global control plane', detail: 'Or an IAM path', tone: 'rose' },
      { id: 'cicd', name: 'CI/CD, secrets', detail: 'Living in one region', tone: 'orange' },
      { id: 'dns', name: 'DNS, third-party APIs', tone: 'orange' },
      { id: 'useast', name: '“Global” in us-east-1', tone: 'rose' },
    ],
    caption: 'Run evacuation drills and region-scope chaos to find these before an outage does.',
  },
})

export const multiRegion: TechnicalTopic = {
  kind: 'technical',
  id: 'multi-region',
  title: 'Multi-Region',
  summary: 'Separate DR, latency and residency; home region per tenant with DR pairs; data classified by how it’s written.',
  steps: [
    {
      id: 'goals',
      heading: 'Three goals in one prompt',
      explanation:
        '“We’re in one region, expanding to Europe and the US, and an outage cost us a day.” That hides three goals: **disaster recovery** (a second region with defined RTO and RPO), **low latency** (serve users nearby), and **data residency** (EU data stays in the EU).\n\nClarify RTO and RPO (say 15 minutes and under a minute), which operations must be fast globally, what’s legally bound, whether data can have a “home” region, and budget: active–active can cost **2× or more**.',
      callout: { kind: 'watch-out', text: 'Cross-region round trips cost ~100–300 ms. Keep most requests inside one region.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'topologies',
      heading: 'Topology options',
      explanation:
        '**Active–passive** (warm standby): one region serves all; low complexity; far users are slow. **Read local, write global**: fast reads, slow far writes. **Home region per tenant**: each tenant’s data and traffic in one region, a global directory routes; fast for most, residency for free. **Active–active multi-writer**: fast everywhere, near-zero RTO, but conflicts. **Globally consistent DB** (Spanner, CockroachDB, Aurora DSQL): RPO 0, writes pay consensus latency.\n\n**Home region wins so often**: a German company mostly collaborates in Germany, so Frankfurt gives low latency, residency, and no write conflicts.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'routing',
      heading: 'Reference architecture',
      explanation:
        'Three full regional stacks (cells), a thin global layer, and async replication of each region to a paired DR region. DNS or anycast sends users to the nearest edge; the edge authenticates, looks up the tenant’s home region (cached), and forwards.\n\n**Global** (replicated everywhere, rarely written): tenant directory, identities and login, plans and flags, static assets. **Regional**: all tenant business data, queues, caches, search. Cross-region collaboration goes through **explicit APIs**, not shared databases. Identical IaC per region, deployed region by region; each must run alone.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'data',
      heading: 'Data replication by type',
      explanation:
        '**Tenant data**: single writer (home region), async replication to its DR pair; RPO = lag (usually under a second with Aurora Global Database). **Directory, accounts**: DynamoDB global tables; last-writer-wins is fine. **Counters, likes, presence**: CRDT-style merges. **Money, inventory, unique usernames**: one authoritative region per item or a globally consistent DB; **never last-writer-wins**. **Files**: S3 Cross-Region Replication. **Caches**: regional, never replicated.\n\nIf you allow multi-region writes: LWW (drops concurrent updates), CRDTs, application merge, or avoid conflicts by routing to the owner region. **Global uniqueness**: reserve through one global authority before creating regionally.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'failover',
      heading: 'Failover runbook',
      explanation:
        '1 Detect with health checks and probes from other regions, with **human confirmation** (automated flapping is dangerous). 2 Promote the DR replicas (Aurora Global Database managed failover ≈ a minute). 3 Scale up the warm standby. 4 Repoint the tenants in the directory. 5 Accept the RPO; reconcile if the old region returns. 6 Fail back later, deliberately, after resyncing.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'testing',
      heading: 'Testing and trade-offs',
      explanation:
        'Regular regional evacuation drills, region-scope chaos (AWS Fault Injection Service), and checks that each region runs alone. Hunt **hidden single-region dependencies**: a global control plane or IAM path, CI/CD, secrets in one region, DNS, a third-party API, a “global” service actually in us-east-1.\n\nSync cross-region writes give RPO 0 but slow every write. Active–active roughly doubles cost; warm standby fails over in minutes. Home regions avoid conflicts but make moving a tenant a data migration.\n\n**Common mistakes**: sync cross-region calls on the hot path; LWW for money; forgetting global dependencies; claiming RPO 0 with async replication.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-mr-goals',
      prompt: 'Which three goals hide in a typical multi-region prompt?',
      options: [
        'Caching, sharding, and queues',
        'Cost, security, and testing',
        'Availability, consistency, and partitions',
        'Disaster recovery, low latency, and data residency',
      ],
      answer: 'Disaster recovery, low latency, and data residency',
      explanation: 'They lead to different designs, so separate them first.',
      stepId: 'goals',
    },
    {
      id: 'di-mr-rtt',
      prompt: 'Roughly what does one cross-region round trip cost?',
      options: ['100–300 ms', '1 ms', '5 seconds', '10 µs'],
      answer: '100–300 ms',
      explanation: 'Sydney–Frankfurt is around 250 ms or more.',
      stepId: 'goals',
    },
    {
      id: 'di-mr-home',
      prompt: 'Why does “home region per tenant” win so often?',
      options: [
        'It needs no directory',
        'It gives RPO 0',
        'It’s the cheapest active–active option',
        'Low latency for most users, residency for free, and no write conflicts',
      ],
      answer: 'Low latency for most users, residency for free, and no write conflicts',
      explanation: 'Each tenant has exactly one writing region.',
      stepId: 'topologies',
    },
    {
      id: 'di-mr-london',
      prompt: 'A user in London belongs to a Sydney tenant. Where are their requests served?',
      options: [
        'They’re rejected',
        'In Frankfurt, from a copy',
        'Wherever is fastest, writing locally',
        'In Sydney, reached via the nearest edge and the backbone',
      ],
      answer: 'In Sydney, reached via the nearest edge and the backbone',
      explanation: 'With more latency, but against their own data.',
      stepId: 'routing',
    },
    {
      id: 'di-mr-money',
      prompt: 'Which data must never use last-writer-wins across regions?',
      options: ['Feature flags', 'Profile display names', 'Money, inventory and unique usernames', 'Presence'],
      answer: 'Money, inventory and unique usernames',
      explanation: 'One authoritative region per item, or a globally consistent DB.',
      stepId: 'data',
    },
    {
      id: 'di-mr-unique',
      prompt: 'How do you keep a username globally unique?',
      options: [
        'Append the region code',
        'Reserve it through a single global authority before creating the account regionally',
        'Last-writer-wins',
        'Check the local region only',
      ],
      answer: 'Reserve it through a single global authority before creating the account regionally',
      explanation: 'Or a globally consistent table.',
      stepId: 'data',
    },
    {
      id: 'di-mr-human',
      prompt: 'Why confirm a full regional failover with a human?',
      options: ['Machines can’t promote replicas', 'It’s required by AWS', 'Automated flapping between regions is dangerous', 'To save cost'],
      answer: 'Automated flapping between regions is dangerous',
      explanation: 'Detection is automated; the big switch is deliberate.',
      stepId: 'failover',
    },
    {
      id: 'di-mr-rpo',
      prompt: 'With async replication, what is the honest RPO?',
      options: ['It can’t be measured', 'One day', 'The replication lag, often under a second', 'Zero'],
      answer: 'The replication lag, often under a second',
      explanation: 'Claiming RPO 0 with async replication is a common mistake.',
      stepId: 'testing',
    },
  ],
}
