import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Monolith Vs Microservices/System Design
 * Masterclass 10 — Monolith vs microservices.md, section "Drawing service
 * boundaries" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const ctx = (id: string, name: string, holds: string): FlowNode => ({ id, name, sub: 'own model', holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  'bounded-context': {
    title: '“Product” in three contexts',
    nodes: [ctx('catalogue', 'Catalogue', 'images'), ctx('inventory', 'Inventory', 'stock'), ctx('pricing', 'Pricing', 'rules')],
    arrows: [
      { from: 'catalogue', to: 'inventory', label: 'productId only' },
      { from: 'inventory', to: 'pricing', label: 'productId only' },
    ],
    caption: 'Each context has its own model of a product; they share only the identifier.',
  },
  'database-per-service': {
    title: 'Database per service',
    nodes: [
      { id: 'orders', name: 'Orders', sub: 'owns orders DB', tone: 'blue' },
      { id: 'bus', name: 'Events', tone: 'orange' },
      { id: 'search', name: 'Search', sub: 'read-only copy', holds: 'copy', tone: 'green' },
    ],
    arrows: [
      { from: 'orders', to: 'bus', label: 'OrderPlaced' },
      { from: 'bus', to: 'search', label: 'update local copy', later: true },
    ],
    caption: 'Others reach Orders’ data only via its API or events; read-only copies fed by events are fine.',
  },
  aggregate: {
    title: 'Split aggregate',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'header', name: 'Orders', holds: 'header', tone: 'blue' },
      { id: 'lines', name: 'Lines svc', holds: 'lines', tone: 'rose' },
    ],
    arrows: [
      { from: 'client', to: 'header', label: 'update total' },
      { from: 'client', to: 'lines', label: 'update lines', tone: 'rose' },
    ],
    caption: 'An Order and its OrderLines change together, so split apart they can’t be updated atomically.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  capability: {
    title: 'Capability, not layer',
    sides: [{ name: 'Bad', holds: '✗', tone: 'rose' }, { name: 'Better', holds: '✓', tone: 'green' }],
    rows: [
      { id: 'layer', label: 'Split by', values: ['Technical layer', 'Business capability'], win: 1 },
      { id: 'names', label: 'Services', values: ['UserService, EmailService', 'Ordering, Billing'], win: 1 },
      { id: 'tables', label: 'Granularity', values: ['One per table', 'One per bounded context'], win: 1 },
      { id: 'feature', label: 'A new feature', values: ['Touches all of them', 'Stays in one'], win: 1 },
    ],
    caption: 'A good service owns a whole business concept: its data, rules and API.',
  },
})

const board = boardVisual({
  heuristics: {
    title: 'A good boundary',
    items: [
      { id: 'changes', name: 'Changes stay inside', tone: 'green' },
      { id: 'team', name: 'Maps to one team', detail: 'A two-pizza team', tone: 'green' },
      { id: 'needs', name: 'Different needs', detail: 'Scaling, availability, security', tone: 'blue' },
      { id: 'degrade', name: 'Survives its neighbours', detail: 'Perhaps degraded', tone: 'violet' },
    ],
    caption: 'A good boundary is one most changes never have to cross.',
  },
})

export const serviceBoundaries: TechnicalTopic = {
  kind: 'technical',
  id: 'service-boundaries',
  title: 'Drawing Service Boundaries',
  summary: 'Split by business capability: bounded contexts, aggregates, database per service and boundary heuristics.',
  steps: [
    {
      id: 'capability',
      heading: 'Split by capability, not layer',
      explanation:
        'A good service owns a whole business concept (its data, rules and API) and can change without coordinating with other teams.\n\n**Bad**: `UserService`, `DatabaseService`, `EmailService` split by technical layer, so every feature touches all of them. **Better**: Ordering, Billing, Catalogue. **Bad**: one service per database table, which gives chatty, anaemic services. **Better**: one service per bounded context.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'bounded-context',
      heading: 'Bounded contexts',
      explanation:
        'A **bounded context** is a boundary within which a term has one meaning. “Product” means something different to the catalogue (description, images), to inventory (stock, location) and to pricing (price rules). Each is a candidate service with its own model.\n\nA **context map** shows how contexts relate: customer–supplier, shared kernel, or an **anti-corruption layer** (a translator protecting your model from a messy upstream one).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'aggregate',
      heading: 'Keep aggregates together',
      explanation:
        'An **aggregate** is a cluster of objects changed together in one transaction: an Order with its OrderLines. Keep aggregates inside one service.\n\nPutting the order header and order lines in different services means you can’t update an order atomically.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'database-per-service',
      heading: 'Database per service',
      explanation:
        'Each service owns its data, and others access it only through its **API or its events**. Read-only copies elsewhere are fine if they’re fed by events. This is what makes independent deployment real.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'heuristics',
      heading: 'Heuristics for a boundary',
      explanation:
        'Changes usually stay inside it. It maps to one team (the “**two-pizza team**”). It has different scaling, availability or security needs from its neighbours (payments, search). It can work, perhaps degraded, when its neighbours are down.',
      callout: { kind: 'key-idea', text: 'A good boundary is one most changes never have to cross.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'bound-layer',
      prompt: 'Why is splitting into UserService, DatabaseService and EmailService a bad split?',
      options: [
        'It uses too few databases',
        'Email should never be a service',
        'The services are too large',
        'It splits by technical layer, so every feature touches all of them',
      ],
      answer: 'It splits by technical layer, so every feature touches all of them',
      explanation: 'Split by business capability: Ordering, Billing, Catalogue.',
      stepId: 'capability',
    },
    {
      id: 'bound-context',
      prompt: 'What is a bounded context?',
      options: [
        'A network segment for one service',
        'A rate-limit scope',
        'A boundary within which a term has one meaning',
        'The set of tables one query can touch',
      ],
      answer: 'A boundary within which a term has one meaning',
      explanation: '“Product” means different things to catalogue, inventory and pricing.',
      stepId: 'bounded-context',
    },
    {
      id: 'bound-acl',
      prompt: 'What does an anti-corruption layer do?',
      options: [
        'Blocks malicious requests',
        'Validates database constraints',
        'Encrypts data between services',
        'Translates between models so a messy upstream one doesn’t leak into yours',
      ],
      answer: 'Translates between models so a messy upstream one doesn’t leak into yours',
      explanation: 'It’s one of the relationships a context map can show.',
      stepId: 'bounded-context',
    },
    {
      id: 'bound-aggregate',
      prompt: 'Order header and order lines are placed in different services. What breaks?',
      options: [
        'The order ID can’t be generated',
        'Nothing; it’s a good split',
        'You can’t update an order atomically',
        'Orders can’t be cached',
      ],
      answer: 'You can’t update an order atomically',
      explanation: 'An aggregate is changed in one transaction, so keep it inside one service.',
      stepId: 'aggregate',
    },
    {
      id: 'bound-db',
      prompt: 'Under database per service, how may Search get at Orders’ data?',
      options: [
        'By querying the orders tables directly',
        'By sharing Orders’ database credentials',
        'Through Orders’ API, or a read-only copy fed by its events',
        'It may never see order data',
      ],
      answer: 'Through Orders’ API, or a read-only copy fed by its events',
      explanation: 'This is what makes independent deployment real.',
      stepId: 'database-per-service',
    },
    {
      id: 'bound-heuristic',
      prompt: 'Which is a sign of a good service boundary?',
      options: [
        'Changes usually stay inside it',
        'It must deploy together with its neighbours',
        'It has exactly one database table',
        'Every feature needs changes on both sides of it',
      ],
      answer: 'Changes usually stay inside it',
      explanation: 'It also maps to one team and can work, perhaps degraded, when neighbours are down.',
      stepId: 'heuristics',
    },
  ],
}
