import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Monolith Vs Microservices/System Design
 * Masterclass 10 — Monolith vs microservices.md, sections "Migrating: the
 * strangler fig pattern" and "Interview playbook and cheat sheet" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it. The doc's
 * closing personal-story prompt names an employer, so it stays out of the
 * site.
 */

const clients: FlowNode = { id: 'clients', name: 'Clients', tone: 'violet' }
const router: FlowNode = { id: 'router', name: 'Gateway', sub: 'routing layer', tone: 'orange' }
const orders = (holds?: string): FlowNode => ({ id: 'orders', name: 'Orders', sub: 'new service', holds, tone: 'green' })
const monolith = (holds?: string): FlowNode => ({ id: 'monolith', name: 'Monolith', sub: 'shrinking', holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  routing: {
    title: 'Routing layer first',
    nodes: [clients, router, monolith('all')],
    arrows: [
      { from: 'clients', to: 'router', label: 'same URLs' },
      { from: 'router', to: 'monolith', label: 'everything' },
    ],
    caption: 'Put a routing layer in front. Clients don’t notice anything changed.',
  },
  shift: {
    title: 'Shift traffic gradually',
    nodes: [clients, router, orders('10%'), monolith('rest')],
    arrows: [
      { from: 'clients', to: 'router', label: 'request' },
      { from: 'router', to: 'orders', label: '/orders/*', tone: 'green' },
      { from: 'router', to: 'monolith', label: 'everything else' },
      { from: 'orders', to: 'monolith', label: 'events or API', later: true },
    ],
    caption: 'Shadow, then 1%, 10%, 100% of /orders, comparing results, with instant rollback.',
  },
  'acl-and-back': {
    title: 'Anti-corruption layer',
    nodes: [
      { id: 'new', name: 'New svc', holds: 'clean', tone: 'green' },
      { id: 'acl', name: 'ACL', sub: 'translates', tone: 'violet' },
      { id: 'monolith', name: 'Monolith', holds: 'legacy', tone: 'orange' },
    ],
    arrows: [
      { from: 'new', to: 'acl', label: 'new model' },
      { from: 'acl', to: 'monolith', label: 'legacy model', tone: 'orange' },
    ],
    caption: 'The legacy model stops at the layer. And going back is allowed: architecture follows the current pain.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  idea: {
    title: 'Strangler fig',
    ends: ['monolith', 'retired'],
    events: [
      { id: 'proxy', at: 0.05, label: 'add a router', tone: 'blue' },
      { id: 'one', at: 0.28, label: 'capability 1', detail: 'routed to new', tone: 'green' },
      { id: 'two', at: 0.5, label: 'capability 2', tone: 'green' },
      { id: 'three', at: 0.72, label: 'capability 3', tone: 'green' },
      { id: 'remove', at: 0.95, label: 'remove old', tone: 'violet' },
    ],
    ranges: [{ id: 'shrink', from: 0.05, to: 0.95, label: 'monolith shrinks', tone: 'orange' }],
    caption: 'Never a big-bang rewrite: move one capability at a time until the old code can go.',
  },
})

const board = boardVisual({
  playbook: {
    title: 'Name the trigger',
    items: [
      { id: 'small', name: 'Small team, new product', mark: 'MODULAR', tone: 'green', markTone: 'green' },
      { id: 'blocked', name: 'Teams blocked on 1 deploy', mark: 'SPLIT BC', tone: 'blue', markTone: 'blue' },
      { id: 'scale', name: 'One part needs 50×', mark: 'EXTRACT', tone: 'violet', markTone: 'violet' },
      { id: 'tx', name: 'Cross-service transaction', mark: 'SAGA', tone: 'orange', markTone: 'orange' },
      { id: 'chains', name: 'Long sync chains', mark: 'ASYNC', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Don’t draw 15 services. Propose the simplest fit, and the trigger that would change it.',
  },
})

export const stranglerFig: TechnicalTopic = {
  kind: 'technical',
  id: 'strangler-fig',
  title: 'Migrating with the Strangler Fig',
  summary: 'Grow services around a monolith one capability at a time, and how to answer architecture questions.',
  steps: [
    {
      id: 'idea',
      heading: 'Never big-bang rewrite',
      explanation:
        'Never rewrite a working monolith from scratch in one go. Grow new services around it, route traffic to them **one capability at a time**, and let the old code shrink until it can be removed, the way a strangler fig grows around a tree.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'routing',
      heading: 'Route, pick, modularise',
      explanation:
        '1 **Put a routing layer in front**: API gateway, NGINX, or a proxy route in the monolith.\n\n2 **Pick the first service carefully**: valuable, loosely coupled, well understood. Notifications or search are common first picks; core billing usually isn’t.\n\n3 **Modularise it inside the monolith first**, cleaning its boundary before moving it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'shift',
      heading: 'Build, shift, delete',
      explanation:
        '4 **Build the new service** with its own database. Sync data during transition with CDC, or dual writes behind the outbox pattern.\n\n5 **Shift traffic gradually**: shadow traffic, then 1%, 10%, 100%, comparing results. Keep an instant rollback.\n\n6 **Delete the old code and tables.** Skipping this leaves you two systems to maintain.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'acl-and-back',
      heading: 'Anti-corruption layer, and going back',
      explanation:
        'When the new service must talk to the monolith, put an **anti-corruption layer** between them so the monolith’s legacy model doesn’t leak into the new design.\n\n**Going back is allowed.** Amazon Prime Video’s monitoring team publicly described moving a distributed pipeline into a single process and cutting cost substantially. Architecture should follow the current pain.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'playbook',
      heading: 'Interview playbook',
      explanation:
        'Don’t default to drawing 15 microservices. Say the team size and scale, propose the simplest structure that fits, and **name the trigger** that would make you split further.\n\nSmall team, new product → modular monolith. Many teams blocked on one deploy → split by bounded context. One component needs 50× scale → extract it. Cross-service transaction → saga + outbox. Shared DB → give each service its own data. Long sync chains → async events, or merge the services.',
      callout: { kind: 'key-idea', text: 'Judgement is what’s being tested: the simplest fit, plus the trigger to change it.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'fig-idea',
      prompt: 'What does the strangler fig pattern replace?',
      options: [
        'A big-bang rewrite of the whole monolith',
        'The load balancer',
        'The database schema',
        'Feature flags',
      ],
      answer: 'A big-bang rewrite of the whole monolith',
      explanation: 'Services grow around the monolith one capability at a time.',
      stepId: 'idea',
    },
    {
      id: 'fig-first-step',
      prompt: 'What is the first step of a strangler fig migration?',
      options: [
        'Put a routing layer in front of the monolith',
        'Split the database',
        'Rewrite billing',
        'Delete the old code',
      ],
      answer: 'Put a routing layer in front of the monolith',
      explanation: 'An API gateway, NGINX or a proxy route; clients don’t notice.',
      stepId: 'routing',
    },
    {
      id: 'fig-first-service',
      prompt: 'Which makes a good first service to extract?',
      options: ['Notifications', 'Core billing', 'The most coupled module', 'The login system'],
      answer: 'Notifications',
      explanation: 'Pick something valuable, loosely coupled and well understood.',
      stepId: 'routing',
    },
    {
      id: 'fig-shift',
      prompt: 'How should traffic move to the new service?',
      options: [
        'Shadow traffic, then 1%, 10%, 100%, comparing results with instant rollback',
        'All at once on a quiet weekend',
        'Only after the monolith is deleted',
        'By asking clients to change URLs',
      ],
      answer: 'Shadow traffic, then 1%, 10%, 100%, comparing results with instant rollback',
      explanation: 'Gradual shifting limits the blast radius of a mistake.',
      stepId: 'shift',
    },
    {
      id: 'fig-delete',
      prompt: 'What happens if you skip deleting the old code and tables?',
      options: [
        'You’re left with two systems to maintain',
        'Nothing; it’s harmless',
        'The new service stops working',
        'Clients see errors',
      ],
      answer: 'You’re left with two systems to maintain',
      explanation: 'Deletion is the last step of the migration, not an optional one.',
      stepId: 'shift',
    },
    {
      id: 'fig-back',
      prompt: 'Is merging over-split services back together ever reasonable?',
      options: [
        'Yes: architecture should follow the current pain',
        'No: it’s always a step backwards',
        'Only for frontend code',
        'Only if they share a database already',
      ],
      answer: 'Yes: architecture should follow the current pain',
      explanation: 'Amazon Prime Video’s monitoring team moved a distributed pipeline into one process.',
      stepId: 'acl-and-back',
    },
    {
      id: 'fig-playbook',
      prompt: 'A 5-engineer startup asks for microservices from day one. What’s the strong answer?',
      options: [
        'A modular monolith, naming the trigger that would justify splitting',
        'Fifteen microservices to be safe',
        'One serverless function per endpoint',
        'Whatever the largest competitor uses',
      ],
      answer: 'A modular monolith, naming the trigger that would justify splitting',
      explanation: 'Propose the simplest structure that fits, and say what would change it.',
      stepId: 'playbook',
    },
  ],
}
