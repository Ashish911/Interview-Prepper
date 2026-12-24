import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Authorization/System Design
 * Masterclass 14 — Authorization.md, sections "Core concepts" and "Models:
 * RBAC, ABAC and ReBAC" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

const board = boardVisual({
  'four-parts': {
    title: 'The four-part question',
    items: [
      { id: 'principal', name: 'Principal', detail: 'User, service, key: roles, tenant', holds: 'WHO', tone: 'blue' },
      { id: 'action', name: 'Action', detail: 'Read, update, approve, export', holds: 'DO', tone: 'orange' },
      { id: 'resource', name: 'Resource', detail: 'This order: owner, tenant, status', holds: 'ON', tone: 'green' },
      { id: 'context', name: 'Context', detail: 'Time, IP, device, MFA, risk', holds: 'IF', tone: 'violet' },
    ],
    caption: 'Broken access control has topped the OWASP Top 10 since 2021.',
  },
  principles: {
    title: 'Principles',
    items: [
      { id: 'deny', name: 'Deny by default', tone: 'rose' },
      { id: 'least', name: 'Least privilege', detail: 'Only what’s needed, only as long', tone: 'orange' },
      { id: 'server', name: 'Server-side, every time', detail: 'A hidden button isn’t authz', tone: 'blue' },
      { id: 'object', name: 'This specific object', detail: 'Not just “can edit invoices”', tone: 'blue' },
      { id: 'duties', name: 'Separation of duties', detail: 'Creator never approves', tone: 'violet' },
      { id: 'audit', name: 'Audit', detail: 'Every action and every denial', tone: 'green' },
    ],
    caption: 'Coarse checks at the gateway; fine-grained ones in the service that owns the data.',
  },
})

const compare = compareVisual({
  'acl-rbac': {
    title: 'ACL vs RBAC',
    sides: [{ name: 'ACL', holds: 'list', tone: 'paper' }, { name: 'RBAC', holds: 'role', tone: 'blue' }],
    rows: [
      { id: 'how', label: 'Decides by', values: ['Who’s on this object', 'The user’s roles'] },
      { id: 'example', label: 'Example', values: ['Doc 42: Priya view', 'BILLING_MANAGER refunds'] },
      { id: 'scale', label: 'At scale', values: ['Hard to manage', 'Easy to audit'], win: 1 },
    ],
    caption: 'Start with RBAC. Once you’re inventing EDITOR_SYDNEY_PROJECT_X, rules depend on data: ABAC or ReBAC.',
  },
})

const flow = cacheFlowVisual({
  rebac: {
    title: 'ReBAC graph walk',
    nodes: [
      { id: 'user', name: 'ashish', tone: 'violet' },
      { id: 'group', name: 'Team', tone: 'blue' },
      { id: 'folder', name: 'folder:7', tone: 'orange' },
      { id: 'doc', name: 'doc:42', holds: 'viewer', tone: 'green' },
    ],
    arrows: [
      { from: 'user', to: 'group', label: 'member' },
      { from: 'group', to: 'folder', label: 'owner' },
      { from: 'folder', to: 'doc', label: 'parent', tone: 'green' },
    ],
    caption: 'Zanzibar tuples like doc:42#parent@folder:7, walked by OpenFGA, SpiceDB or Permify.',
  },
})

const stack = stackVisual({
  scopes: {
    title: 'Effective access',
    layers: [
      { id: 'user', name: 'User’s permissions', note: 'What the person may do', tone: 'blue', size: 1 },
      { id: 'scopes', name: 'Token’s scopes', note: 'What the app may do for them', tone: 'orange', size: 0.75 },
      { id: 'effective', name: 'Intersection', note: 'User ∩ scopes', tone: 'green', size: 0.5, focus: true },
    ],
    caption: 'Scopes like orders:read limit the client app; they never replace the user’s own permissions.',
  },
})

export const authorizationModels: TechnicalTopic = {
  kind: 'technical',
  id: 'authorization-models',
  title: 'Authorization Models',
  summary: 'The four-part question, the principles, and when to use ACLs, RBAC, ABAC or ReBAC.',
  steps: [
    {
      id: 'four-parts',
      heading: 'The four-part question',
      explanation:
        'May this **principal** perform this **action** on this **resource**, given this **context**? Principal: a user, service or API key with attributes (roles, tenant). Action: read, update, approve, export. Resource: a specific document or order with attributes (owner, tenant, status). Context: time, IP, device, MFA freshness, risk score.\n\nBroken access control has topped the OWASP Top 10 web risks since 2021, so this is where real breaches happen.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'principles',
      heading: 'Principles',
      explanation:
        '**Deny by default.** **Least privilege**: only what’s needed, for as long as it’s needed. **Check on the server, every time**: hiding a button is not authorization. **Check the specific object**: “can edit invoices” is not “can edit *this* invoice”. **Separation of duties**: whoever creates a payment shouldn’t approve it. **Audit** who did what to which resource, and every denial.\n\nCoarse checks (“is this user an admin?”) belong at the gateway. Fine-grained checks need resource data, so they belong in the service that owns it.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'acl-rbac',
      heading: 'ACLs and RBAC',
      explanation:
        '**ACL**: a list of who can access each object (“Doc 42: Ashish edit, Priya view”). Simple per-object sharing, hard to manage at scale.\n\n**RBAC**: decisions by the user’s roles (“`ADMIN` and `BILLING_MANAGER` can refund”). Easy to understand and audit. Start here.',
      callout: {
        kind: 'watch-out',
        text: 'Role explosion: once you’re creating EDITOR_SYDNEY_PROJECT_X, your rules depend on data. Use ABAC or ReBAC.',
      },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'abac',
      heading: 'ABAC',
      explanation:
        'Decisions from **attributes** of user, resource and context: “managers can approve expenses under $5,000 in their own department during business hours”. Very expressive, harder to reason about and audit.\n\nKeep **roles for job functions** and **attributes for scoping**.',
      illustration: {
        kind: 'code',
        language: 'cedar',
        source: `permit (
  principal in Role::"manager",
  action == Action::"approveExpense",
  resource
) when {
  resource.amount < 5000 &&
  resource.department == principal.department
};`,
      },
    },
    {
      id: 'rebac',
      heading: 'ReBAC and Zanzibar',
      explanation:
        '**ReBAC** decides by relationships in a graph: you can view a file if you can view its parent folder, or you’re in a group that owns it. Natural for sharing and hierarchies, as in Google Drive or GitHub, but needs a fast graph engine.\n\nGoogle’s **Zanzibar** stores tuples like `doc:42#viewer@user:ashish` and `doc:42#parent@folder:7` and walks the graph. Implementations: **OpenFGA**, **SpiceDB**, Permify.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scopes',
      heading: 'Scopes are not permissions',
      explanation:
        'OAuth **scopes** (`orders:read`) limit what a client app may do on the user’s behalf. They don’t replace the user’s own permissions.\n\nEffective access = what the **user** may do ∩ what the **token’s scopes** allow.',
      callout: { kind: 'key-idea', text: 'Start with roles, add attributes when rules depend on data, relationships for sharing.' },
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'authz-parts',
      prompt: 'Which four parts make up every authorization check?',
      options: [
        'Role, group, tenant, region',
        'User, password, token, session',
        'Request, response, status, header',
        'Principal, action, resource, context',
      ],
      answer: 'Principal, action, resource, context',
      explanation: 'However complex, every check is that question.',
      stepId: 'four-parts',
    },
    {
      id: 'authz-ui',
      prompt: 'An admin endpoint is protected only by hiding its button in the UI. Is it authorized?',
      options: ['Yes, if the UI is minified', 'No: check on the server, every time', 'Only on mobile', 'Yes, for logged-in users'],
      answer: 'No: check on the server, every time',
      explanation: 'Anyone can call the endpoint directly.',
      stepId: 'principles',
    },
    {
      id: 'authz-object',
      prompt: 'Why isn’t “can edit invoices” enough?',
      options: [
        'Invoices need ABAC by law',
        'You must check the specific object: can they edit this invoice?',
        'It is enough',
        'Edit permissions are always coarse',
      ],
      answer: 'You must check the specific object: can they edit this invoice?',
      explanation: 'Fine-grained checks need resource data, so they live in the owning service.',
      stepId: 'principles',
    },
    {
      id: 'authz-explosion',
      prompt: 'You’re creating roles like EDITOR_SYDNEY_PROJECT_X. What does that tell you?',
      options: [
        'Your rules depend on data; move to ABAC or ReBAC',
        'RBAC is working well',
        'You need more roles',
        'You need an ACL per user',
      ],
      answer: 'Your rules depend on data; move to ABAC or ReBAC',
      explanation: 'Keep roles for job functions and attributes for scoping.',
      stepId: 'acl-rbac',
    },
    {
      id: 'authz-abac',
      prompt: '“Managers approve expenses under $5,000 in their own department.” Which model fits?',
      options: ['ACL', 'Plain RBAC', 'No model is needed', 'ABAC'],
      answer: 'ABAC',
      explanation: 'The rule depends on attributes of the resource and the principal.',
      stepId: 'abac',
    },
    {
      id: 'authz-rebac',
      prompt: 'Google Drive-style sharing with folders and groups suits which model?',
      options: ['API keys', 'Scopes', 'RBAC', 'ReBAC'],
      answer: 'ReBAC',
      explanation: 'Access follows relationships; OpenFGA or SpiceDB implement Zanzibar-style ReBAC.',
      stepId: 'rebac',
    },
    {
      id: 'authz-scopes',
      prompt: 'A token has the orders:write scope, but the user may only read orders. What is the effective access?',
      options: ['Read and write', 'Read only', 'Write only', 'None'],
      answer: 'Read only',
      explanation: 'Effective access is the intersection of the user’s permissions and the token’s scopes.',
      stepId: 'scopes',
    },
  ],
}
