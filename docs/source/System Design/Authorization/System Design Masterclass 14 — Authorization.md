# System Design Masterclass 14 — Authorization

Dec 17, 2026 · @Ashish Dongol

Source Document for the Authorization Module (System Design → Authorization). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Authorization Models, Enforcement Architecture (with the tools), and Multi-Tenancy and Access Bugs (with the interview playbook).

## Core concepts

Authorization decides whether an authenticated *principal* may perform an *action* on a *resource*, given some *context*. Every authorization check, however complex, is that four-part question. Broken access control has topped the OWASP Top 10 web risks since 2021, so this is where real breaches happen.

**The four parts**

- **Principal:** a user, service or API key, plus attributes (roles, tenant, department).
- **Action:** read, update, approve, delete, export.
- **Resource:** a specific document, order or project, plus its attributes (owner, tenant, status).
- **Context:** time, IP, device, MFA freshness, risk score.

**Principles**

- **Deny by default:** anything not explicitly allowed is refused.
- **Least privilege:** grant only what’s needed, for as long as it’s needed.
- **Check on the server, every time:** hiding a button in the UI is not authorization.
- **Check the specific object,** not just the endpoint. “Can edit invoices” is not the same as “can edit *this* invoice”.
- **Separation of duties:** the person who creates a payment shouldn’t approve it.
- **Audit:** log who did what to which resource, and every denial.

**Coarse vs fine-grained.** Coarse checks (“is this user an admin?”) belong at the gateway or route. Fine-grained checks (“can Ashish edit document 42?”) need resource data, so they belong in the service that owns it.

## Models: RBAC, ABAC and ReBAC

Start with roles. Add attributes when rules depend on data (tenant, status, region). Use relationships when access follows sharing and hierarchies, as in Google Drive or GitHub.

| Model | Decision based on | Example rule | Strength | Weakness |
| --- | --- | --- | --- | --- |
| ACL | A list of who can access each object | Doc 42: Ashish (edit), Priya (view) | Simple per-object sharing | Hard to manage at scale |
| RBAC | The user’s roles | `ADMIN` and `BILLING_MANAGER` can refund | Easy to understand and audit | Role explosion when rules depend on data |
| ABAC | Attributes of user, resource and context | Managers can approve expenses under $5,000 in their own department during business hours | Very expressive | Harder to reason about and audit |
| ReBAC | Relationships in a graph | You can view a file if you can view its parent folder, or you’re in a group that owns it | Natural for sharing and hierarchies | Needs a dedicated, fast graph engine |

**Role explosion.** If you find yourself creating `EDITOR_SYDNEY_PROJECT_X`, your rules depend on data and you need ABAC or ReBAC. Keep roles for job functions, and attributes for scoping.

**Scopes vs permissions.** OAuth *scopes* (`orders:read`) limit what a client app may do on the user’s behalf. They don’t replace the user’s own permissions. Effective access = what the user may do ∩ what the token’s scopes allow.

**Zanzibar-style ReBAC.** Google’s Zanzibar paper describes storing relationship tuples like `doc:42#viewer@user:ashish` and `doc:42#parent@folder:7`, and answering “can X do Y on Z?” by walking the graph. Open-source and managed implementations include OpenFGA, SpiceDB and Permify.

## Enforcement architecture

Separate *deciding* from *enforcing*. A policy decision point (PDP) evaluates rules; policy enforcement points (PEPs) in the gateway and services ask it and act on the answer. This keeps rules consistent, testable and auditable instead of scattered through `if` statements.

```mermaid
flowchart LR
    U[Client + JWT] --> G[API gateway\nPEP: coarse checks, scopes]
    G --> S[Orders service\nPEP: object-level checks]
    S -->|can user X approve order 42?| PDP[Policy decision point\nOPA / Cedar / OpenFGA]
    PDP --> P[(Policies + relationship data)]
    S --> DB[(Orders DB)]
    PDP -.->|decision logs| A[(Audit log)]
```

**Where to check what**

- **Gateway:** is the token valid? Does it carry the scope for this route? Cheap, and rejects junk early.
- **Service, before acting:** load the resource, then ask “may this principal do this action on *this* object?”
- **Database queries:** filter lists by what the user may see (`WHERE tenant_id = :tenant`). Many engines support *partial evaluation*, which turns a policy into a query filter, so you don’t fetch 10,000 rows and discard 9,990.
- **Defence in depth:** Postgres row-level security as a backstop for tenant isolation.

**Centralised vs embedded PDP.** A central authorization service is consistent but adds a network hop to every request. An embedded library or sidecar (OPA as a sidecar, Cedar as a library) evaluates locally in microseconds, with policies distributed to it. Most teams combine local evaluation with centrally managed policies.

**Caching decisions.** Cache briefly (seconds), keyed by principal, action and resource. Remember that a revoked permission stays in effect until the cache entry expires.

**In Spring Security:** `@PreAuthorize("hasAuthority('SCOPE_orders:write')")` for coarse checks, and a custom `PermissionEvaluator` or an `AuthorizationManager` that calls your PDP for object-level checks.

## Multi-tenancy and common bugs

In multi-tenant SaaS, the worst possible bug is one customer seeing another’s data. Make tenant isolation structural, so a developer can’t forget it, rather than relying on every query being written correctly.

**Tenant isolation options**

| Model | Isolation | Cost | Use |
| --- | --- | --- | --- |
| Shared tables with `tenant_id` | Logical; relies on every query filtering | Cheapest | Most SaaS |
| Schema per tenant | Stronger | Medium; migrations multiply | Mid-size tenants |
| Database per tenant | Strongest; easy per-tenant backup and residency | Highest | Enterprise or regulated tenants |

With shared tables, take the tenant ID from the verified token, never from the request body. Apply it automatically: Hibernate filters or `@TenantId` (Hibernate 6), a repository base class, or Postgres row-level security with `SET app.tenant_id`.

**The bugs that cause breaches**

- **IDOR (insecure direct object reference):** `GET /invoices/1043` returns any invoice because the code checks login but not ownership. Fix: always check the object against the principal; prefer unguessable IDs as extra defence, not as the fix.
- **Missing function-level checks:** admin endpoints protected only by being hidden in the UI.
- **Mass assignment:** a client sends `{"role":"ADMIN"}` in a profile update and the framework binds it. Use explicit request DTOs.
- **Trusting client-supplied identity:** `userId` or `tenantId` taken from the body or query string.
- **Privilege checks only on write:** list or search endpoints leaking other tenants’ records.
- **Stale permissions:** long-lived tokens carrying roles that have since been removed.
- **Confused deputy:** a service with broad permissions acting on behalf of a user without checking the user’s own rights.

**Test it.** Write automated tests that log in as tenant A and try to read, update and list tenant B’s resources on every endpoint.

## Tools

Externalising policy into a dedicated engine makes rules reviewable and testable on their own. Choose by model: OPA or Cedar for attribute rules, OpenFGA or SpiceDB for relationship graphs.

| Tool | Model | Notes |
| --- | --- | --- |
| Open Policy Agent (OPA) | General policy, Rego language | Kubernetes admission, API authz, infra policy; sidecar or library |
| AWS Cedar / Amazon Verified Permissions | RBAC + ABAC, Cedar language | Fast, analysable policies; managed service on AWS |
| OpenFGA, SpiceDB, Permify | ReBAC (Zanzibar-style) | Sharing, folders, orgs and teams at scale |
| Casbin | ACL/RBAC/ABAC library | Embedded in Java, Node, Go |
| AWS IAM | Policies on cloud resources | Authorization for your infrastructure, not your app’s users |
| Spring Security / NestJS guards | Framework enforcement | Where your PEP code lives |

**A Cedar policy example**

```text
permit (
  principal in Role::"manager",
  action == Action::"approveExpense",
  resource
) when {
  resource.amount < 5000 &&
  resource.department == principal.department
};
```

## Interview playbook and cheat sheet

Interviewers want to hear that authorization is checked server-side, per object, with tenant isolation built into the data layer. Say where coarse and fine checks happen and which model fits the domain.

**Questions to practise**

- [ ] Design permissions for Google Drive-style sharing (folders, inheritance, groups, links).
- [ ] RBAC vs ABAC: when does RBAC break down?
- [ ] How do you guarantee tenant A can never see tenant B’s data?
- [ ] What is an IDOR? How would you find and fix them across an API?
- [ ] A user’s admin role is revoked. How quickly does it take effect, and why?
- [ ] How do you filter a search result list by permissions efficiently?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Simple app permissions | RBAC |
| Rules on data (amount, dept, status) | ABAC (Cedar, OPA) |
| Sharing, folders, orgs | ReBAC (OpenFGA, SpiceDB) |
| Consistent rules across services | Central policies, local evaluation |
| Tenant isolation | Tenant from token + automatic filters + row-level security |
| List filtering | Partial evaluation into query filters |
| Prevent IDOR | Object-level checks on every request + tests |
| Compliance | Decision and access audit logs |
