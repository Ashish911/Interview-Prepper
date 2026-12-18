import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Authorization/System Design
 * Masterclass 14 — Authorization.md, sections "Multi-tenancy and common bugs"
 * and "Interview playbook and cheat sheet" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const attacker: FlowNode = { id: 'user', name: 'Tenant A user', tone: 'violet' }
const api = (sub: string): FlowNode => ({ id: 'api', name: 'Invoices API', sub, tone: 'blue' })
const db = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'db', name: 'Invoice 1043', sub: 'tenant B', holds, tone })

const frames: Record<string, FlowFrame> = {
  idor: {
    title: 'IDOR',
    nodes: [attacker, api('login check only'), db('leaked', 'rose')],
    arrows: [
      { from: 'user', to: 'api', label: 'GET /invoices/1043' },
      { from: 'api', to: 'db', label: 'load by ID' },
      { from: 'api', to: 'user', label: '200: tenant B’s invoice', tone: 'rose' },
    ],
    caption: 'The code checks that the user is logged in, but not that the invoice is theirs.',
  },
  'idor-fix': {
    title: 'Object-level check',
    nodes: [attacker, api('tenant from JWT'), db('safe')],
    arrows: [
      { from: 'user', to: 'api', label: 'GET /invoices/1043' },
      { from: 'api', to: 'db', label: 'WHERE id AND tenant_id' },
      { from: 'api', to: 'user', label: '404', tone: 'green' },
    ],
    caption: 'Tenant comes from the verified token and every query filters by it.',
  },
}

const flow = cacheFlowVisual(frames)

export const multiTenancyAndBugs: TechnicalTopic = {
  kind: 'technical',
  id: 'multi-tenancy-and-bugs',
  title: 'Multi-Tenancy and Access Bugs',
  summary: 'Structural tenant isolation, the bugs that cause breaches, how to test for them, and the interview answer.',
  steps: [
    {
      id: 'isolation',
      heading: 'Tenant isolation options',
      explanation:
        'The worst bug in multi-tenant SaaS is one customer seeing another’s data. Make isolation **structural**, so nobody can forget it.\n\n**Shared tables with `tenant_id`**: logical, relies on every query filtering, cheapest; most SaaS. **Schema per tenant**: stronger, migrations multiply; mid-size tenants. **Database per tenant**: strongest, easy per-tenant backup and residency, highest cost; enterprise or regulated tenants.',
    },
    {
      id: 'automatic',
      heading: 'Apply the tenant automatically',
      explanation:
        'Take the tenant ID from the **verified token**, never from the request body. Apply it automatically: Hibernate filters or `@TenantId` (Hibernate 6), a repository base class, or Postgres row-level security with `SET app.tenant_id`.',
    },
    {
      id: 'idor',
      heading: 'IDOR',
      explanation:
        '**Insecure direct object reference**: `GET /invoices/1043` returns any invoice because the code checks login but not ownership. Fix: always check the object against the principal. Unguessable IDs are extra defence, not the fix.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'idor-fix',
      heading: 'The fix, and other breach bugs',
      explanation:
        '**Missing function-level checks**: admin endpoints hidden only in the UI. **Mass assignment**: a client sends `{"role":"ADMIN"}` and the framework binds it; use explicit request DTOs. **Trusting client-supplied identity** (`userId` from the body). **Checks only on write**: list or search endpoints leak other tenants’ records. **Stale permissions** in long-lived tokens. **Confused deputy**: a broadly-permitted service acting for a user without checking the user’s rights.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'test',
      heading: 'Test it, and say it',
      explanation:
        'Write automated tests that log in as tenant A and try to **read, update and list** tenant B’s resources on every endpoint.\n\nIn interviews, say authorization is checked **server-side, per object**, with **tenant isolation built into the data layer**, where coarse and fine checks happen, and which model fits the domain. Compliance → decision and access audit logs.',
      callout: { kind: 'key-idea', text: 'Server-side, per object, with tenant isolation in the data layer.' },
    },
  ],
  questions: [
    {
      id: 'tenant-source',
      prompt: 'Where should the tenant ID for a request come from?',
      options: ['The verified token', 'The request body', 'A query-string parameter', 'A cookie the client sets'],
      answer: 'The verified token',
      explanation: 'Client-supplied identity can be forged.',
      stepId: 'automatic',
    },
    {
      id: 'tenant-db-per',
      prompt: 'Which isolation model suits a regulated enterprise tenant needing data residency?',
      options: ['Database per tenant', 'Shared tables with tenant_id', 'One global table without tenant_id', 'Schema per user'],
      answer: 'Database per tenant',
      explanation: 'Strongest isolation, easy per-tenant backup and residency, at the highest cost.',
      stepId: 'isolation',
    },
    {
      id: 'tenant-idor',
      prompt: 'What is an IDOR?',
      options: [
        'An endpoint that returns any object by ID because it checks login but not ownership',
        'A SQL injection',
        'A cross-site scripting bug',
        'A leaked API key',
      ],
      answer: 'An endpoint that returns any object by ID because it checks login but not ownership',
      explanation: 'Insecure direct object reference.',
      stepId: 'idor',
    },
    {
      id: 'tenant-uuid',
      prompt: 'Do unguessable IDs fix an IDOR?',
      options: ['No: they’re extra defence; the fix is an object-level check', 'Yes, completely', 'Only with HTTPS', 'Only for admins'],
      answer: 'No: they’re extra defence; the fix is an object-level check',
      explanation: 'IDs leak through logs, links and shares.',
      stepId: 'idor',
    },
    {
      id: 'tenant-mass',
      prompt: 'A profile update accepts {"role":"ADMIN"} and the user becomes an admin. What is this, and the fix?',
      options: [
        'Mass assignment; use explicit request DTOs',
        'IDOR; use UUIDs',
        'CSRF; use SameSite cookies',
        'Confused deputy; use mTLS',
      ],
      answer: 'Mass assignment; use explicit request DTOs',
      explanation: 'Only bind the fields a client is allowed to set.',
      stepId: 'idor-fix',
    },
    {
      id: 'tenant-list',
      prompt: 'Writes are checked carefully, but search leaks other tenants’ records. Which bug is this?',
      options: ['Privilege checks only on write', 'Mass assignment', 'Stale permissions', 'Confused deputy'],
      answer: 'Privilege checks only on write',
      explanation: 'List and search endpoints need filtering too.',
      stepId: 'idor-fix',
    },
    {
      id: 'tenant-test',
      prompt: 'How do you test tenant isolation?',
      options: [
        'Log in as tenant A and try to read, update and list tenant B’s resources on every endpoint',
        'Check that the login page works',
        'Run a load test',
        'Review the UI for hidden buttons',
      ],
      answer: 'Log in as tenant A and try to read, update and list tenant B’s resources on every endpoint',
      explanation: 'Automate it, so new endpoints are covered too.',
      stepId: 'test',
    },
  ],
}
