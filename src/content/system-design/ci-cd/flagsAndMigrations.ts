import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/CI:CD/System Design Masterclass 17 —
 * CI CD and deployments.md, section "Feature flags, migrations and rollback"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const v1 = (holds?: string): FlowNode => ({ id: 'v1', name: 'App v1', sub: 'old code', holds, tone: 'muted' })
const v2 = (holds: string): FlowNode => ({ id: 'v2', name: 'App v2', sub: 'new code', holds, tone: 'blue' })
const table = (holds: string): FlowNode => ({ id: 'table', name: 'users', sub: 'table', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  expand: {
    title: 'Expand and dual write',
    nodes: [v1('live'), v2('both'), table('old+new')],
    arrows: [
      { from: 'v1', to: 'table', label: 'writes old column' },
      { from: 'v2', to: 'table', label: 'writes old and new', tone: 'green' },
      { from: 'table', to: 'table', label: 'backfill in batches', later: true },
    ],
    caption: 'Add the column nullable, write both, backfill. Old code keeps working throughout.',
  },
  contract: {
    title: 'Switch reads, then contract',
    nodes: [v2('new'), table('new')],
    arrows: [
      { from: 'v2', to: 'table', label: 'reads new (flag)' },
      { from: 'table', to: 'table', label: 'drop old, next release', later: true },
    ],
    caption: 'Only once nothing reads or writes the old column is it dropped, in a later release.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  'deploy-vs-release': {
    title: 'Deploy ≠ release',
    events: [
      { id: 'deploy', at: 0.1, label: 'deploy', detail: 'code in production', tone: 'blue' },
      { id: 'internal', at: 0.45, label: 'flag: staff', tone: 'violet' },
      { id: 'release', at: 0.75, label: 'release', detail: 'users see it', tone: 'green' },
      { id: 'remove', at: 0.95, label: 'remove flag', tone: 'paper' },
    ],
    ranges: [{ id: 'dark', from: 0.1, to: 0.75, label: 'dark in production', tone: 'violet' }],
    caption: 'Flags separate deploy from release for code; expand and contract does it for schemas.',
  },
})

const board = boardVisual({
  flags: {
    title: 'Kinds of flag',
    items: [
      { id: 'release', name: 'Release', detail: 'Hide unfinished work; remove soon', tone: 'blue' },
      { id: 'ops', name: 'Ops / kill switch', detail: 'Turn off a costly feature', tone: 'rose' },
      { id: 'experiment', name: 'Experiment', detail: 'A/B tests', tone: 'violet' },
      { id: 'permission', name: 'Permission', detail: 'Per customer or plan', tone: 'green' },
    ],
    caption: 'Give each flag an owner and an expiry. OpenFeature is the vendor-neutral API.',
  },
})

const compare = compareVisual({
  rollback: {
    title: 'Back or forward',
    sides: [{ name: 'Rollback', holds: '←', tone: 'blue' }, { name: 'Roll forward', holds: '→', tone: 'green' }],
    rows: [
      { id: 'how', label: 'How', values: ['Previous artefact', 'Ship a fix'] },
      { id: 'when', label: 'When', values: ['By default', 'Small, understood fixes'] },
      { id: 'data', label: 'Data changes', values: ['Often irreversible', 'Unaffected'] },
    ],
    caption: 'Practise rollbacks: a path never used is likely broken. Expand and contract keeps steps reversible.',
  },
})

export const flagsAndMigrations: TechnicalTopic = {
  kind: 'technical',
  id: 'flags-and-migrations',
  title: 'Feature Flags, Migrations and Rollback',
  summary: 'Separating deploy from release with flags, expand-and-contract schema changes, and rollback vs roll forward.',
  steps: [
    {
      id: 'deploy-vs-release',
      heading: 'Deploy is not release',
      explanation:
        'Separating **deploy** (code reaches production) from **release** (users see the feature) is the single biggest lever for safe delivery. Feature flags do it for code; expand and contract does it for database schemas.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'flags',
      heading: 'Feature flags',
      explanation:
        '**Release flags** hide unfinished work; remove soon after launch. **Ops flags / kill switches** turn off an expensive feature under load. **Experiment flags** for A/B tests. **Permission flags** per customer or plan.\n\nTools: LaunchDarkly, Unleash, Flagsmith, AWS AppConfig, and **OpenFeature** as a vendor-neutral API.',
      callout: {
        kind: 'watch-out',
        text: 'Give each flag an owner and an expiry date. Old flags become hidden branches nobody tests.',
      },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'expand',
      heading: 'Expand and contract: expand',
      explanation:
        '1 **Expand**: add the new column or table, nullable or with a default; old code ignores it. 2 **Dual write**: deploy code that writes both old and new. 3 **Backfill** existing rows in small batches.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'contract',
      heading: 'Expand and contract: contract',
      explanation:
        '4 **Switch reads** to the new column, behind a flag. 5 **Contract**: stop writing the old column, and drop it in a later release.\n\nNever rename or drop a column in the same release as the code change: the old version is still running during the rollout. Run migrations with **Flyway or Liquibase** as a separate pipeline step, and beware long locks (add indexes concurrently in Postgres).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rollback',
      heading: 'Rollback vs roll forward',
      explanation:
        'Keep the previous artefact ready; code rollback should be one click or automatic. Data and schema changes are often **not reversible**, which is why expand and contract keeps every step backward compatible. If a fix is small and well understood, rolling forward can be faster, but have a rollback ready regardless.',
      callout: { kind: 'watch-out', text: 'Practise rollbacks. A rollback path that has never been used is likely broken.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'flag-lever',
      prompt: 'What is the single biggest lever for safe delivery, per the masterclass?',
      options: ['Separating deploy from release', 'Bigger releases', 'Deploying less often', 'Manual testing'],
      answer: 'Separating deploy from release',
      explanation: 'Flags for code, expand and contract for schemas.',
      stepId: 'deploy-vs-release',
    },
    {
      id: 'flag-kill',
      prompt: 'An expensive feature is hurting the system under load. Which flag type helps?',
      options: ['An experiment flag', 'A release flag', 'An ops flag / kill switch', 'A permission flag'],
      answer: 'An ops flag / kill switch',
      explanation: 'Turn it off instantly without redeploying.',
      stepId: 'flags',
    },
    {
      id: 'flag-hygiene',
      prompt: 'Why give every feature flag an owner and an expiry date?',
      options: ['Flags cost money per day', 'Old flags become hidden branches nobody tests', 'Regulators require it', 'Flags slow builds'],
      answer: 'Old flags become hidden branches nobody tests',
      explanation: 'Delete stale flags.',
      stepId: 'flags',
    },
    {
      id: 'flag-rename',
      prompt: 'Why never drop or rename a column in the same release as the code change?',
      options: [
        'Flyway can’t do it',
        'The old version is still running during the rollout and still uses it',
        'Columns can’t be renamed',
        'It’s slower',
      ],
      answer: 'The old version is still running during the rollout and still uses it',
      explanation: 'Expand and contract keeps every step backward compatible.',
      stepId: 'contract',
    },
    {
      id: 'flag-first',
      prompt: 'What is the first step of renaming a column on a busy table with zero downtime?',
      options: ['Switch reads to the new column', 'Rename it in place', 'Add the new column, nullable or with a default', 'Drop the old column'],
      answer: 'Add the new column, nullable or with a default',
      explanation: 'Then dual write, backfill, switch reads, and finally drop the old one.',
      stepId: 'expand',
    },
    {
      id: 'flag-backfill',
      prompt: 'How should existing rows be backfilled?',
      options: ['In one huge UPDATE', 'By the old code version', 'Never', 'In small batches'],
      answer: 'In small batches',
      explanation: 'Avoids long locks on a busy table.',
      stepId: 'expand',
    },
    {
      id: 'flag-rollback',
      prompt: 'Why can’t you always just roll back?',
      options: [
        'Rollbacks are illegal',
        'Load balancers can’t switch back',
        'Data and schema changes are often not reversible',
        'Old artefacts are deleted',
      ],
      answer: 'Data and schema changes are often not reversible',
      explanation: 'So keep every schema step backward compatible, and practise rollbacks.',
      stepId: 'rollback',
    },
  ],
}
