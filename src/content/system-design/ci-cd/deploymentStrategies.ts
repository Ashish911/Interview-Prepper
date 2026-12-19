import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/CI:CD/System Design Masterclass 17 —
 * CI CD and deployments.md, section "Deployment strategies" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const users: FlowNode = { id: 'users', name: 'Users', tone: 'violet' }
const lb: FlowNode = { id: 'lb', name: 'Balancer', sub: 'weighted', tone: 'orange' }
const blue = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'blue', name: 'Blue', sub: 'v1', holds, tone })
const green = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'green', name: 'Green', sub: 'v2', holds, tone })
const analysis: FlowNode = { id: 'analysis', name: 'Analysis', sub: 'errors, p99', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'blue-green': {
    title: 'Blue/green',
    nodes: [users, lb, blue('idle', 'muted'), green('100%')],
    arrows: [
      { from: 'users', to: 'lb', label: 'request' },
      { from: 'lb', to: 'green', label: 'switched all at once', tone: 'green' },
    ],
    caption: 'A full new environment; flip the balancer. Rollback is flipping back. Double capacity meanwhile.',
  },
  canary: {
    title: 'Canary',
    nodes: [users, lb, blue('95%'), green('5%'), analysis],
    arrows: [
      { from: 'lb', to: 'blue', label: 'baseline' },
      { from: 'lb', to: 'green', label: 'canary', tone: 'green' },
      { from: 'analysis', to: 'lb', label: 'step up or roll back', later: true },
    ],
    caption: 'Only the canary share sees v2; automated analysis steps it up or rolls it back in seconds.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  options: {
    title: 'Deployment strategies',
    items: [
      { id: 'recreate', name: 'Recreate', detail: 'Downtime; everyone affected', mark: 'RISKY', tone: 'rose', markTone: 'rose' },
      { id: 'rolling', name: 'Rolling', detail: 'Batches; rollback takes minutes', mark: 'MINUTES', tone: 'orange', markTone: 'orange' },
      { id: 'bluegreen', name: 'Blue/green', detail: 'Switch back instantly; 2× capacity', mark: 'INSTANT', tone: 'blue', markTone: 'blue' },
      { id: 'canary', name: 'Canary', detail: 'A small % first, then steps', mark: 'SECONDS', tone: 'green', markTone: 'green' },
      { id: 'shadow', name: 'Shadow', detail: 'Copied traffic, responses discarded', mark: 'NO USERS', tone: 'violet', markTone: 'violet' },
    ],
    caption: 'How much traffic a bad release reaches, and how fast you can undo it.',
  },
})

const timeline = timelineVisual({
  'mixed-versions': {
    title: 'Deploy in waves',
    events: [
      { id: 'cell', at: 0.05, label: '1 AZ or cell', tone: 'green' },
      { id: 'region', at: 0.4, label: '1 Region', tone: 'blue' },
      { id: 'rest', at: 0.85, label: 'the rest', tone: 'violet' },
    ],
    ranges: [{ id: 'mixed', from: 0.05, to: 0.95, label: 'v1 and v2 live together', tone: 'orange' }],
    caption: 'Smallest blast radius first. APIs, events and schemas must work across one version either way.',
  },
})

export const deploymentStrategies: TechnicalTopic = {
  kind: 'technical',
  id: 'deployment-strategies',
  title: 'Deployment Strategies',
  summary: 'Recreate, rolling, blue/green, canary and shadow; canary done properly; mixed versions and deploy waves.',
  steps: [
    {
      id: 'options',
      heading: 'The strategies',
      explanation:
        'The strategy decides how much traffic a bad release reaches, and how fast you can undo it.\n\n**Recreate**: stop old, start new; downtime, everyone affected. **Rolling**: replace instances in batches; mixed versions live; rollback takes minutes. **Blue/green**: a full new environment, switch the load balancer or DNS; instant switch back, double capacity during the switch, everyone at once. **Canary**: a small % to the new version, increased in steps; rollback in seconds. **Shadow**: copied traffic, responses discarded; no user exposure.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'blue-green',
      heading: 'Blue/green',
      explanation:
        'Suits cases that need an **instant, all-at-once switch**. Rollback is switching back, but after the switch everyone is on the new version, and you pay for double capacity while both run.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'canary',
      heading: 'Canary done properly',
      explanation:
        '1 Deploy the new version alongside the old. 2 Route **1–5%** of traffic to it (ALB weighted target groups, a mesh, Argo Rollouts, Flagger, CodeDeploy, Lambda alias weights). 3 Compare canary vs baseline **automatically**: error rate, p99, saturation, key business metrics. 4 Step up (5% → 25% → 50% → 100%) with bake time between steps. 5 **Roll back automatically** if a guardrail is breached.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Canary with automated analysis is the gold standard for services.' },
    },
    {
      id: 'mixed-versions',
      heading: 'Mixed versions and waves',
      explanation:
        'During rolling and canary deploys, **mixed versions are live together**. APIs, events and database schemas must be backward and forward compatible across one version: the main constraint the strategy places on your code.\n\n**Deploy in waves** across regions and cells: one AZ or cell first, then one region, then the rest. A bad change hits the smallest blast radius first.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'deploy-recreate',
      prompt: 'Which strategy causes downtime?',
      options: ['Recreate', 'Rolling', 'Canary', 'Blue/green'],
      answer: 'Recreate',
      explanation: 'It stops the old version before the new one starts.',
      stepId: 'options',
    },
    {
      id: 'deploy-bg-cost',
      prompt: 'What does blue/green cost you?',
      options: ['Double capacity during the switch', 'Slow rollback', 'Mixed versions live together', 'Downtime'],
      answer: 'Double capacity during the switch',
      explanation: 'In return, rollback is an instant switch back.',
      stepId: 'blue-green',
    },
    {
      id: 'deploy-bg-when',
      prompt: 'When would you choose blue/green over canary?',
      options: [
        'When you need an instant, all-at-once switch',
        'When you want to limit exposure to 5% of users',
        'When you can’t afford extra capacity',
        'Never',
      ],
      answer: 'When you need an instant, all-at-once switch',
      explanation: 'Canary limits exposure; blue/green switches everyone at once.',
      stepId: 'blue-green',
    },
    {
      id: 'deploy-canary-compare',
      prompt: 'What does canary analysis compare?',
      options: [
        'Canary vs baseline: error rate, p99, saturation, business metrics',
        'Canary vs last week',
        'Only CPU',
        'The number of instances',
      ],
      answer: 'Canary vs baseline: error rate, p99, saturation, business metrics',
      explanation: 'Automatically, with rollback on any breached guardrail.',
      stepId: 'canary',
    },
    {
      id: 'deploy-canary-start',
      prompt: 'What share of traffic does a canary usually start with?',
      options: ['1–5%', '50%', '100%', '0%, forever'],
      answer: '1–5%',
      explanation: 'Then 5% → 25% → 50% → 100% with bake time between steps.',
      stepId: 'canary',
    },
    {
      id: 'deploy-compat',
      prompt: 'What does a rolling or canary deploy demand of your APIs and schemas?',
      options: [
        'Backward and forward compatibility across one version',
        'Nothing',
        'A new database per version',
        'Downtime for migrations',
      ],
      answer: 'Backward and forward compatibility across one version',
      explanation: 'Old and new versions are live at the same time.',
      stepId: 'mixed-versions',
    },
    {
      id: 'deploy-waves',
      prompt: 'Why deploy in waves across cells and regions?',
      options: ['A bad change hits the smallest blast radius first', 'It’s faster', 'It saves capacity', 'It avoids tests'],
      answer: 'A bad change hits the smallest blast radius first',
      explanation: 'One AZ or cell, then one region, then the rest.',
      stepId: 'mixed-versions',
    },
  ],
}
