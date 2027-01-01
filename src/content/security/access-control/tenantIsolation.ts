import type { TechnicalTopic } from '../../../catalogue/types'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 6 (keeping customers of a shared system apart) and its
 * practice question Q29 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const stack = stackVisual({
  'one-company-another-s-data': {
    title: 'Where the tenant comes from',
    layers: [
      { id: 'db', name: 'Row-level security', note: 'the database enforces it too', tone: 'green' },
      { id: 'query', name: 'Every query', note: 'WHERE tenant_id = ?, added automatically', tone: 'violet' },
      { id: 'token', name: 'The verified token', note: 'never a header or the URL alone', tone: 'blue', focus: true },
    ],
    caption: 'Take it from the token, apply it everywhere, and let the database check it again.',
  },
})

export const secTenantIsolation: TechnicalTopic = {
  kind: 'technical',
  id: 'tenant-isolation',
  title: 'Keeping Tenants Apart',
  summary: 'One company must never see another’s data, even when a query forgets.',
  steps: [
    {
      id: 'one-company-another-s-data',
      heading: 'One missing WHERE',
      explanation:
        'In a multi-tenant system, a missing `WHERE tenant_id = ?` shows one company another company’s data.\n\nTake the tenant from the **verified token**, never from a header or the URL alone, and apply it to every query automatically.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'row-level-security',
      heading: 'Let the database enforce it',
      explanation:
        'PostgreSQL’s **row-level security** checks the tenant on every row, as a backstop for the query that forgets. `FORCE` applies it to the table owner as well.\n\nThe application sets the tenant at the start of each transaction.',
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;  -- applies to the table owner as well

CREATE POLICY tenant_only ON orders
  USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- at the start of each transaction; true means "this transaction only"
SELECT set_config('app.tenant_id', $1, true);`,
      },
    },
    {
      id: 'this-transaction-only',
      heading: 'This transaction only',
      explanation:
        'The `true` in `set_config` means the setting lasts for **this transaction only**.\n\nWith a connection pool, a setting that outlived the transaction would leak into the next user’s request on the same connection.',
      callout: { kind: 'watch-out', text: 'Then test it with two tenants: log in as one, ask for the other’s records.' },
    },
  ],
  questions: [
    {
      id: 'sec-tenant-isolation-q1',
      prompt: 'How do you guarantee one tenant never sees another’s data?',
      options: [
        'Trust the X-Tenant header',
        'Give each tenant a different URL',
        'Take the tenant from the verified token, apply it to every query, enforce it again with row-level security, and test with two tenants',
        'Hide other tenants in the UI',
      ],
      answer: 'Take the tenant from the verified token, apply it to every query, enforce it again with row-level security, and test with two tenants',
      explanation: 'Defence in depth: the token, every query, and the database itself.',
      stepId: 'one-company-another-s-data',
    },
    {
      id: 'sec-tenant-isolation-q2',
      prompt: 'Where should the tenant ID come from?',
      options: ['A request header', 'The URL', 'The verified token', 'A cookie the client sets'],
      answer: 'The verified token',
      explanation: 'Never from a header or the URL alone: the client controls those.',
      stepId: 'one-company-another-s-data',
    },
    {
      id: 'sec-tenant-isolation-q3',
      prompt: 'Why set `app.tenant_id` with “this transaction only”?',
      options: [
        'It’s faster',
        'With a connection pool, a longer-lived setting would leak into the next user’s request',
        'PostgreSQL requires it',
        'So it’s encrypted',
      ],
      answer: 'With a connection pool, a longer-lived setting would leak into the next user’s request',
      explanation: 'The connection is reused, so the setting must end with the transaction.',
      stepId: 'this-transaction-only',
    },
    {
      id: 'sec-tenant-isolation-q4',
      prompt: 'What does `FORCE ROW LEVEL SECURITY` add?',
      options: [
        'It applies the policy to the table owner as well',
        'It encrypts the rows',
        'It speeds up queries',
        'It drops rows from other tenants',
      ],
      answer: 'It applies the policy to the table owner as well',
      explanation: 'Otherwise the owner bypasses the policy.',
      stepId: 'row-level-security',
    },
    {
      id: 'sec-tenant-isolation-q5',
      prompt: 'What is row-level security for, if every query already filters by tenant?',
      options: [
        'Nothing, it’s redundant',
        'Speed',
        'A backstop in the database for the query that forgets',
        'Backups',
      ],
      answer: 'A backstop in the database for the query that forgets',
      explanation: 'Assume any one control will fail.',
      stepId: 'row-level-security',
    },
  ],
}
