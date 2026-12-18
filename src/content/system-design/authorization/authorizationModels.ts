import type { TechnicalTopic } from '../../../catalogue/types'

/**
 * Built from docs/source/System Design/Authorization/System Design
 * Masterclass 14 — Authorization.md, sections "Core concepts" and "Models:
 * RBAC, ABAC and ReBAC" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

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
    },
    {
      id: 'principles',
      heading: 'Principles',
      explanation:
        '**Deny by default.** **Least privilege**: only what’s needed, for as long as it’s needed. **Check on the server, every time**: hiding a button is not authorization. **Check the specific object**: “can edit invoices” is not “can edit *this* invoice”. **Separation of duties**: whoever creates a payment shouldn’t approve it. **Audit** who did what to which resource, and every denial.\n\nCoarse checks (“is this user an admin?”) belong at the gateway. Fine-grained checks need resource data, so they belong in the service that owns it.',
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
    },
    {
      id: 'scopes',
      heading: 'Scopes are not permissions',
      explanation:
        'OAuth **scopes** (`orders:read`) limit what a client app may do on the user’s behalf. They don’t replace the user’s own permissions.\n\nEffective access = what the **user** may do ∩ what the **token’s scopes** allow.',
      callout: { kind: 'key-idea', text: 'Start with roles, add attributes when rules depend on data, relationships for sharing.' },
    },
  ],
  questions: [
    {
      id: 'authz-parts',
      prompt: 'Which four parts make up every authorization check?',
      options: [
        'Principal, action, resource, context',
        'User, password, token, session',
        'Role, group, tenant, region',
        'Request, response, status, header',
      ],
      answer: 'Principal, action, resource, context',
      explanation: 'However complex, every check is that question.',
      stepId: 'four-parts',
    },
    {
      id: 'authz-ui',
      prompt: 'An admin endpoint is protected only by hiding its button in the UI. Is it authorized?',
      options: ['No: check on the server, every time', 'Yes, if the UI is minified', 'Yes, for logged-in users', 'Only on mobile'],
      answer: 'No: check on the server, every time',
      explanation: 'Anyone can call the endpoint directly.',
      stepId: 'principles',
    },
    {
      id: 'authz-object',
      prompt: 'Why isn’t “can edit invoices” enough?',
      options: [
        'You must check the specific object: can they edit this invoice?',
        'Invoices need ABAC by law',
        'Edit permissions are always coarse',
        'It is enough',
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
        'You need more roles',
        'You need an ACL per user',
        'RBAC is working well',
      ],
      answer: 'Your rules depend on data; move to ABAC or ReBAC',
      explanation: 'Keep roles for job functions and attributes for scoping.',
      stepId: 'acl-rbac',
    },
    {
      id: 'authz-abac',
      prompt: '“Managers approve expenses under $5,000 in their own department.” Which model fits?',
      options: ['ABAC', 'ACL', 'Plain RBAC', 'No model is needed'],
      answer: 'ABAC',
      explanation: 'The rule depends on attributes of the resource and the principal.',
      stepId: 'abac',
    },
    {
      id: 'authz-rebac',
      prompt: 'Google Drive-style sharing with folders and groups suits which model?',
      options: ['ReBAC', 'RBAC', 'Scopes', 'API keys'],
      answer: 'ReBAC',
      explanation: 'Access follows relationships; OpenFGA or SpiceDB implement Zanzibar-style ReBAC.',
      stepId: 'rebac',
    },
    {
      id: 'authz-scopes',
      prompt: 'A token has the orders:write scope, but the user may only read orders. What is the effective access?',
      options: ['Read only', 'Read and write', 'Write only', 'None'],
      answer: 'Read only',
      explanation: 'Effective access is the intersection of the user’s permissions and the token’s scopes.',
      stepId: 'scopes',
    },
  ],
}
