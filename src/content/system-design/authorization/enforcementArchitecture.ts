import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Authorization/System Design
 * Masterclass 14 — Authorization.md, sections "Enforcement architecture" and
 * "Tools" (ADR-0001). Nothing here may contradict it; new facts go back into
 * it.
 */

const client: FlowNode = { id: 'client', name: 'Client', sub: 'JWT', tone: 'violet' }
const gateway: FlowNode = { id: 'gateway', name: 'Gateway', sub: 'PEP: scopes', tone: 'orange' }
const service: FlowNode = { id: 'service', name: 'Orders', sub: 'PEP: object', tone: 'blue' }
const pdp: FlowNode = { id: 'pdp', name: 'PDP', sub: 'OPA, Cedar', tone: 'green' }
const audit: FlowNode = { id: 'audit', name: 'Audit log', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  'pdp-pep': {
    title: 'Decide vs enforce',
    nodes: [client, gateway, service, pdp, audit],
    arrows: [
      { from: 'client', to: 'gateway', label: 'token valid? scope?' },
      { from: 'gateway', to: 'service', label: 'forward' },
      { from: 'service', to: 'pdp', label: 'may X approve order 42?' },
      { from: 'pdp', to: 'audit', label: 'decision log', later: true },
    ],
    caption: 'The gateway does cheap coarse checks; the service asks the PDP about this object.',
  },
}

const flow = cacheFlowVisual(frames)

export const enforcementArchitecture: TechnicalTopic = {
  kind: 'technical',
  id: 'enforcement-architecture',
  title: 'Enforcement Architecture',
  summary: 'Policy decision and enforcement points, where each check goes, central vs embedded engines, caching and tools.',
  steps: [
    {
      id: 'pdp-pep',
      heading: 'Decide vs enforce',
      explanation:
        'A **policy decision point** (PDP) evaluates rules; **policy enforcement points** (PEPs) in the gateway and services ask it and act on the answer. Rules stay consistent, testable and auditable instead of scattered through `if` statements.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'where',
      heading: 'Where to check what',
      explanation:
        '**Gateway**: is the token valid, does it carry the scope for this route? Cheap, rejects junk early.\n\n**Service, before acting**: load the resource, then ask “may this principal do this action on *this* object?”\n\n**Database queries**: filter lists by what the user may see (`WHERE tenant_id = :tenant`). **Partial evaluation** turns a policy into a query filter, so you don’t fetch 10,000 rows and discard 9,990.\n\n**Defence in depth**: Postgres row-level security as a backstop for tenant isolation.',
    },
    {
      id: 'central-embedded',
      heading: 'Central or embedded PDP',
      explanation:
        'A **central** authorization service is consistent but adds a network hop to every request. An **embedded** library or sidecar (OPA as a sidecar, Cedar as a library) evaluates locally in microseconds, with policies distributed to it. Most teams combine **local evaluation** with **centrally managed policies**.\n\n**Caching decisions**: cache briefly (seconds), keyed by principal, action and resource. A revoked permission stays in effect until the entry expires.',
    },
    {
      id: 'spring',
      heading: 'In Spring Security',
      explanation:
        '`@PreAuthorize` for coarse checks, and a custom `PermissionEvaluator` or an `AuthorizationManager` that calls your PDP for object-level checks.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@PreAuthorize("hasAuthority('SCOPE_orders:write')")
public Order approve(long orderId) { ... }`,
      },
    },
    {
      id: 'tools',
      heading: 'Tools',
      explanation:
        '**OPA** (Rego): general policy, Kubernetes admission, API authz. **AWS Cedar / Verified Permissions**: RBAC + ABAC, fast analysable policies. **OpenFGA, SpiceDB, Permify**: Zanzibar-style ReBAC for sharing, folders, orgs. **Casbin**: embedded ACL/RBAC/ABAC library. **AWS IAM**: your infrastructure, not your app’s users. **Spring Security / NestJS guards**: where your PEP code lives.',
      callout: { kind: 'key-idea', text: 'OPA or Cedar for attribute rules; OpenFGA or SpiceDB for relationship graphs.' },
    },
  ],
  questions: [
    {
      id: 'enf-pdp',
      prompt: 'What does a policy decision point do?',
      options: ['Evaluates the rules and returns allow or deny', 'Blocks the request at the network layer', 'Stores user passwords', 'Issues JWTs'],
      answer: 'Evaluates the rules and returns allow or deny',
      explanation: 'Enforcement points ask it and act on the answer.',
      stepId: 'pdp-pep',
    },
    {
      id: 'enf-gateway',
      prompt: 'Which check belongs at the API gateway?',
      options: ['Is the token valid and does it have the route’s scope?', 'May this user edit order 42?', 'Is this invoice in the user’s department?', 'Is the document shared with this group?'],
      answer: 'Is the token valid and does it have the route’s scope?',
      explanation: 'Object-level checks need resource data, so they belong in the service.',
      stepId: 'where',
    },
    {
      id: 'enf-partial',
      prompt: 'How do you filter a search list by permissions efficiently?',
      options: [
        'Partial evaluation turns the policy into a query filter',
        'Fetch everything and check each row',
        'Cache all results forever',
        'Let the client filter',
      ],
      answer: 'Partial evaluation turns the policy into a query filter',
      explanation: 'So you don’t fetch 10,000 rows and discard 9,990.',
      stepId: 'where',
    },
    {
      id: 'enf-rls',
      prompt: 'What role does Postgres row-level security play here?',
      options: ['A defence-in-depth backstop for tenant isolation', 'The only authorization layer', 'A replacement for the gateway', 'A login mechanism'],
      answer: 'A defence-in-depth backstop for tenant isolation',
      explanation: 'It catches a query that forgot its tenant filter.',
      stepId: 'where',
    },
    {
      id: 'enf-embedded',
      prompt: 'What do most teams do about central vs embedded PDPs?',
      options: [
        'Evaluate locally, with policies managed centrally',
        'Call a central service on every request',
        'Hard-code rules in each service',
        'Let each team write its own engine',
      ],
      answer: 'Evaluate locally, with policies managed centrally',
      explanation: 'Local evaluation takes microseconds; central management keeps rules consistent.',
      stepId: 'central-embedded',
    },
    {
      id: 'enf-cache',
      prompt: 'Decisions are cached for 30 seconds. A user’s permission is revoked. When does it take effect?',
      options: ['Up to 30 seconds later, when the cache entry expires', 'Instantly', 'At the next login', 'Never'],
      answer: 'Up to 30 seconds later, when the cache entry expires',
      explanation: 'That’s why decision caches are kept to seconds.',
      stepId: 'central-embedded',
    },
  ],
}
