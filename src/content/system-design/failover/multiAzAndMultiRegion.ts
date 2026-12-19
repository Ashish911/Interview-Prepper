import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Failover/System Design Masterclass 6 —
 * Failover and redundancy.md, sections "Redundancy layer by layer" and
 * "Multi-region and disaster recovery" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const lb: FlowNode = { id: 'lb', name: 'Load balancer', sub: '3 AZs', tone: 'orange' }
const zone = (letter: string, holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: `az${letter}`, name: `App · AZ ${letter}`, holds, tone })

const frames: Record<string, FlowFrame> = {
  'multi-az': {
    title: 'Lose any one zone',
    nodes: [lb, zone('a'), zone('b', 'AZ down', 'muted'), zone('c'), { id: 'db', name: 'Primary', sub: 'standby: AZ c', tone: 'green' }],
    arrows: [
      { from: 'lb', to: 'aza', label: 'traffic' },
      { from: 'lb', to: 'azc', label: 'traffic' },
      { from: 'aza', to: 'db', label: 'reads, writes' },
    ],
    caption: 'App capacity spans three zones; the synchronous standby gives RPO 0 if the primary fails.',
  },
  'dr-strategies': {
    title: 'Warm standby region',
    nodes: [
      { id: 'users', name: 'Users', tone: 'violet' },
      { id: 'r53', name: 'Route 53', sub: 'health-checked', tone: 'paper' },
      { id: 'main', name: 'Region 1', sub: 'full stack', holds: 'live', tone: 'green' },
      { id: 'dr', name: 'Region 2', sub: 'reduced size', holds: 'warm', tone: 'blue' },
    ],
    arrows: [
      { from: 'users', to: 'r53', label: 'resolve' },
      { from: 'r53', to: 'main', label: 'normal traffic' },
      { from: 'main', to: 'dr', label: 'async replication', later: true },
    ],
    caption: 'A scaled-down copy runs in the second region: RPO of seconds to minutes, RTO of minutes.',
  },
  cells: {
    title: 'Cells',
    nodes: [
      { id: 'router', name: 'Cell router', tone: 'orange' },
      { id: 'c1', name: 'Cell 1', sub: 'full stack', holds: 'bad', tone: 'rose' },
      { id: 'c2', name: 'Cell 2', sub: 'full stack', tone: 'green' },
      { id: 'c3', name: 'Cell 3', sub: 'full stack', tone: 'green' },
    ],
    arrows: [
      { from: 'router', to: 'c1', label: 'customers A–H: hit', tone: 'rose' },
      { from: 'router', to: 'c2', label: 'customers I–P: fine' },
      { from: 'router', to: 'c3', label: 'customers Q–Z: fine' },
    ],
    caption: 'A bad deploy or overload hits one cell, not everyone: cells limit the blast radius.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  'layer-by-layer': {
    title: 'Walk the request path',
    layers: [
      { id: 'db', name: 'Database', note: 'RDS Multi-AZ / Aurora: 30 s–2 min', tone: 'blue' },
      { id: 'cache', name: 'Cache', note: 'ElastiCache replicas, Multi-AZ', tone: 'green' },
      { id: 'app', name: 'App', note: 'Across 3 AZs; NAT per AZ', tone: 'violet' },
      { id: 'lb', name: 'Load balancer', note: 'ALB/NLB across 3 AZs', tone: 'orange' },
      { id: 'edge', name: 'Edge', note: 'CloudFront origin groups', tone: 'paper' },
      { id: 'dns', name: 'DNS', note: 'Route 53 failover records', tone: 'paper' },
    ],
    caption: 'From the user down to the disk, remove every SPOF. That walk is “make it highly available”.',
  },
})

const board = boardVisual({
  degrade: {
    title: 'Graceful degradation',
    items: [
      { id: 'core', name: 'Checkout', detail: 'Critical: always protected', mark: 'KEEP', tone: 'green', markTone: 'green' },
      { id: 'recs', name: 'Recommendations', detail: 'Show cached ones', mark: 'CACHED', tone: 'blue', markTone: 'blue' },
      { id: 'reviews', name: 'Reviews widget', detail: 'Hide it', mark: 'OFF', tone: 'paper', dim: true },
      { id: 'email', name: 'Confirmation email', detail: 'Queue it for later', mark: 'QUEUED', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Decide in advance what can switch off. On Kubernetes: 2+ replicas, zone spread, PDBs, readiness.',
  },
})

const compare = compareVisual({
  'cross-region-data': {
    title: 'Data across Regions',
    sides: [{ name: 'Async', holds: 'later', tone: 'green' }, { name: 'Sync', holds: 'RPO 0', tone: 'blue' }],
    rows: [
      { id: 'examples', label: 'Examples', values: ['Aurora Global, DDB global', 'Spanner, CockroachDB'] },
      { id: 'latency', label: 'Write latency', values: ['Little added', '+ a cross-region trip'], win: 0 },
      { id: 'loss', label: 'Lose a Region', values: ['Last second of writes', 'Nothing'], win: 1 },
    ],
    caption: 'Active–active writes need LWW, CRDTs or homing each user. Make Region failover a tested decision.',
  },
})

export const multiAzAndMultiRegion: TechnicalTopic = {
  kind: 'technical',
  id: 'multi-az-and-multi-region',
  title: 'Multi-AZ and Multi-Region',
  summary: 'Removing every SPOF layer by layer, graceful degradation, DR strategies, cells and backups.',
  steps: [
    {
      id: 'layer-by-layer',
      heading: 'Walk the request path',
      explanation:
        'Walk from the user to the disk and remove every SPOF. **DNS**: Route 53 failover records. **Edge**: CloudFront origin groups. **Load balancer**: ALB/NLB across 3 AZs. **App**: Auto Scaling or ECS/EKS across 3 AZs. **Cache**: ElastiCache replicas with Multi-AZ failover. **Database**: RDS Multi-AZ (synchronous standby) or Aurora (6 copies across 3 AZs), failing over in about 30 s to 2 min. **Networking**: one NAT gateway per AZ.',
      callout: { kind: 'key-idea', text: 'This layer-by-layer walk is the answer to “make it highly available”.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'multi-az',
      heading: 'Multi-AZ',
      explanation:
        'DynamoDB, S3 and SQS replicate across AZs by default. MSK runs across 3 AZs with replication factor 3 and min in-sync replicas 2. Secrets and config: a managed store plus a local cache in the app.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'degrade',
      heading: 'Graceful degradation',
      explanation:
        'When a non-critical dependency fails, keep the core working: show cached recommendations, hide the reviews widget, queue the email for later. Decide in advance which features are critical and which can switch off (feature flags, fallbacks, circuit breakers).\n\nOn Kubernetes: replicas ≥ 2, topology spread across zones, PodDisruptionBudgets, readiness probes.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'dr-strategies',
      heading: 'Four DR strategies',
      explanation:
        'Most systems should be multi-AZ; only some need multi-region, justified by RTO/RPO, regulation or global latency. **Backup and restore**: RPO hours, RTO hours to a day, lowest cost. **Pilot light**: data replicated, core infrastructure off; RPO minutes, RTO tens of minutes to hours. **Warm standby**: a full stack at reduced size; RTO minutes. **Multi-site active–active**: near-zero RPO and RTO, highest cost.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cross-region-data',
      heading: 'Data is the hard part',
      explanation:
        '**Async cross-region** replication (Aurora Global Database, DynamoDB global tables, S3 CRR) adds little write latency, but losing a region can drop the last second or so of writes. **Sync cross-region** gives RPO 0 but adds a cross-region round trip to every write (Spanner, CockroachDB). **Active–active writes** need conflict handling: last-writer-wins, CRDTs, or **homing** each user to one write region.\n\nMake region failover a tested, ideally one-click decision. Automatic failover on a flaky health check can cause more outages than it prevents.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'cells',
      heading: 'Cells and backups',
      explanation:
        '**Cell-based architecture** splits the system into independent full stacks, each serving a slice of customers, so a bad deploy hits one cell. It limits the **blast radius**, which redundancy alone can’t.\n\nReplication copies mistakes too: a `DELETE` without a `WHERE` replicates instantly. You still need point-in-time recovery, immutable backups in a separate account, and regular restore tests.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'watch-out', text: 'Replication isn’t a backup: it copies your mistakes instantly.' },
    },
  ],
  questions: [
    {
      id: 'mr-nat',
      prompt: 'Which networking piece is a classic hidden SPOF?',
      options: ['A single NAT gateway', 'An ALB', 'Route 53', 'An S3 bucket'],
      answer: 'A single NAT gateway',
      explanation: 'Run one NAT gateway per AZ.',
      stepId: 'layer-by-layer',
    },
    {
      id: 'mr-rds',
      prompt: 'What does RDS Multi-AZ give a relational database?',
      options: [
        'A synchronous standby in another AZ, promoted automatically',
        'Read replicas in other regions',
        'Sharding across AZs',
        'Zero-latency writes',
      ],
      answer: 'A synchronous standby in another AZ, promoted automatically',
      explanation: 'Failover takes about 30 s to 2 minutes; Aurora is usually faster.',
      stepId: 'layer-by-layer',
    },
    {
      id: 'mr-defaults',
      prompt: 'Which services replicate across AZs by default?',
      options: ['DynamoDB, S3 and SQS', 'EC2 instances', 'A single RDS instance', 'ElastiCache without replicas'],
      answer: 'DynamoDB, S3 and SQS',
      explanation: 'Others need you to configure replicas or Multi-AZ.',
      stepId: 'multi-az',
    },
    {
      id: 'mr-degrade',
      prompt: 'The recommendations service is down. What does graceful degradation look like?',
      options: [
        'Show cached recommendations, or hide the widget, and keep checkout working',
        'Return 503 for the whole site',
        'Retry until it’s back',
        'Fail over the whole region',
      ],
      answer: 'Show cached recommendations, or hide the widget, and keep checkout working',
      explanation: 'Decide in advance which features are critical.',
      stepId: 'degrade',
    },
    {
      id: 'mr-pilot',
      prompt: 'Which DR strategy replicates data but keeps core infrastructure off or minimal?',
      options: ['Pilot light', 'Warm standby', 'Multi-site active–active', 'Backup and restore'],
      answer: 'Pilot light',
      explanation: 'RPO minutes, RTO tens of minutes to hours.',
      stepId: 'dr-strategies',
    },
    {
      id: 'mr-async-rpo',
      prompt: 'With async cross-region replication, what can losing a region cost?',
      options: ['The last second or so of writes', 'Nothing', 'All data since the last backup', 'Read availability only'],
      answer: 'The last second or so of writes',
      explanation: 'RPO > 0. Synchronous replication gives RPO 0 at a latency cost.',
      stepId: 'cross-region-data',
    },
    {
      id: 'mr-homing',
      prompt: 'How can active–active regions avoid write conflicts?',
      options: ['Home each user or tenant to one write region', 'Disable writes', 'Use one AZ', 'Use longer TTLs'],
      answer: 'Home each user or tenant to one write region',
      explanation: 'Or resolve conflicts with last-writer-wins or CRDTs.',
      stepId: 'cross-region-data',
    },
    {
      id: 'mr-cells',
      prompt: 'What do cells limit that redundancy alone can’t?',
      options: ['The blast radius of a bad deploy or overload', 'Write latency', 'Storage cost', 'DNS TTLs'],
      answer: 'The blast radius of a bad deploy or overload',
      explanation: 'A bad change hits every redundant copy at once, but only one cell.',
      stepId: 'cells',
    },
    {
      id: 'mr-backup',
      prompt: 'Why do you still need backups when data is replicated?',
      options: [
        'Replication copies mistakes too, like a DELETE without a WHERE',
        'Replicas are read-only',
        'Replication is slow',
        'Backups are faster to query',
      ],
      answer: 'Replication copies mistakes too, like a DELETE without a WHERE',
      explanation: 'Point-in-time recovery and immutable cross-account backups, with restore tests.',
      stepId: 'cells',
    },
  ],
}
