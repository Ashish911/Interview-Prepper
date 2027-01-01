import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 3 (injection: SQL injection, and when you can't use a
 * parameter) and its practice questions Q7 to Q9 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'jpa-is-not-automatic': {
    title: 'Is this JPA query safe?',
    sides: [
      { name: 'Parameters', holds: ':id', tone: 'green' },
      { name: 'Joined with +', holds: '+', tone: 'rose' },
    ],
    rows: [
      { id: 'derived', label: 'Derived query', values: ['Safe', ''], win: 0 },
      { id: 'named', label: '@Query with :named', values: ['Safe', ''], win: 0 },
      { id: 'joined', label: '@Query built with +', values: ['', 'Injectable'] },
      { id: 'native', label: 'createNativeQuery + text', values: ['', 'Injectable'] },
    ],
    caption: 'JPA built with + is exactly as unsafe as raw JDBC.',
  },
})

export const secSqlInjection: TechnicalTopic = {
  kind: 'technical',
  id: 'sql-injection',
  title: 'SQL Injection',
  summary: 'When a quote ends the string, and why parameters fix it for good.',
  steps: [
    {
      id: 'joined-strings',
      heading: 'Input that becomes code',
      explanation:
        'Injection happens when input that should be plain data ends up being run as code.\n\nThis search joins strings into SQL. If `status` is `x\' OR \'1\'=\'1`, the quote closes the string early and the rest runs as SQL. The filter is now always true, so the query returns **every customer’s orders**.',
      callout: { kind: 'key-idea', text: 'The fix is always the same: keep code and data in separate channels.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// UNSAFE: the input becomes part of the SQL
String sql = "SELECT * FROM orders WHERE customer_id = " + customerId
           + " AND status = '" + status + "'";
return jdbcTemplate.query(sql, orderMapper);`,
      },
    },
    {
      id: 'parameterised-queries',
      heading: 'Parameterised queries',
      explanation:
        'With a parameterised query, the database receives the SQL first and the values separately. The structure is fixed before the value arrives, so **the value can never change the shape of the query**.\n\nIn Node’s `pg` library, the same idea is `$1` and `$2` with an array of values.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// SAFE: values travel separately from the SQL
return jdbcClient.sql("""
        SELECT id, customer_id, status, total
        FROM orders
        WHERE customer_id = :customerId AND status = :status
        """)
    .param("customerId", customerId)
    .param("status", status)
    .query(OrderRow.class)
    .list();`,
      },
    },
    {
      id: 'jpa-is-not-automatic',
      heading: 'JPA doesn’t protect you by itself',
      explanation:
        'Derived queries and `:named` parameters are safe. A `@Query` or `createNativeQuery` built with `+` is exactly as unsafe as raw JDBC.\n\nThe framework only helps when you let it pass the values.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'when-you-cant-use-a-parameter',
      heading: 'When you can’t use a parameter',
      explanation:
        'Column names, table names and `ASC`/`DESC` can’t be parameters. Map the user’s choice to a value you wrote yourself.\n\nThis is an **allowlist**: you name what is allowed and refuse everything else. A denylist of bad characters fails, because someone always finds one you missed.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `private static final Map<String, String> SORTS = Map.of(
    "newest", "created_at DESC",
    "oldest", "created_at ASC",
    "total",  "total DESC");

String orderBy = SORTS.getOrDefault(sort, "created_at DESC"); // user text never reaches the SQL`,
      },
    },
  ],
  questions: [
    {
      id: 'sec-sql-injection-q1',
      prompt: 'Why does a parameterised query stop SQL injection?',
      options: [
        'It escapes quotes for you',
        'The database gets the SQL and the values separately, so a value can’t change the query’s shape',
        'It runs the query in a read-only transaction',
        'It encrypts the values',
      ],
      answer: 'The database gets the SQL and the values separately, so a value can’t change the query’s shape',
      explanation: 'The structure is fixed before the value arrives.',
      stepId: 'parameterised-queries',
    },
    {
      id: 'sec-sql-injection-q2',
      prompt: '`status` is `x\' OR \'1\'=\'1` in a query built by joining strings. What happens?',
      options: [
        'The database rejects it',
        'The query returns no rows',
        'The filter is always true, so it returns every customer’s orders',
        'The application crashes safely',
      ],
      answer: 'The filter is always true, so it returns every customer’s orders',
      explanation: 'The quote closes the string early and the rest runs as SQL.',
      stepId: 'joined-strings',
    },
    {
      id: 'sec-sql-injection-q3',
      prompt: 'Does using JPA or Hibernate make you safe from SQL injection?',
      options: [
        'Yes, always',
        'Only if you use parameters: a query built by joining strings is still injectable',
        'Only with PostgreSQL',
        'Yes, if the entity has validation annotations',
      ],
      answer: 'Only if you use parameters: a query built by joining strings is still injectable',
      explanation: 'A JPQL or native query built with + is as unsafe as raw JDBC.',
      stepId: 'jpa-is-not-automatic',
    },
    {
      id: 'sec-sql-injection-q4',
      prompt: 'Users choose the sort column. How do you handle it safely?',
      options: [
        'Pass the column name as a parameter',
        'Strip out quotes and semicolons',
        'Map the choice to a fixed list of values you wrote, with a default',
        'Only allow logged-in users to sort',
      ],
      answer: 'Map the choice to a fixed list of values you wrote, with a default',
      explanation: 'Column names can’t be parameters, so the user’s text must never reach the SQL.',
      stepId: 'when-you-cant-use-a-parameter',
    },
    {
      id: 'sec-sql-injection-q5',
      prompt: 'Why is a denylist of “bad characters” weaker than an allowlist?',
      options: [
        'Someone always finds a character you missed',
        'Denylists are slower',
        'Allowlists are shorter',
        'Databases don’t support denylists',
      ],
      answer: 'Someone always finds a character you missed',
      explanation: 'An allowlist names what is allowed and refuses everything else.',
      stepId: 'when-you-cant-use-a-parameter',
    },
  ],
}
