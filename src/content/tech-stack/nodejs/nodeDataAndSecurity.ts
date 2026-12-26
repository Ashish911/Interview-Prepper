import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { barsVisual } from '../../../visuals/Bars'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 5,
 * with Questions from its interview bank, Q57–72 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  drivers: {
    title: 'Database options',
    items: [
      { id: 'pg', name: 'pg, mysql2', detail: 'Raw SQL with parameters ≈ JdbcTemplate', holds: 'SQ', tone: 'blue' },
      { id: 'drizzle', name: 'Drizzle, Kysely', detail: 'Type-safe query builder ≈ jOOQ', holds: 'QB', tone: 'green' },
      { id: 'prisma', name: 'Prisma', detail: 'Schema → typed client and migrations', holds: 'PR', tone: 'violet' },
      { id: 'typeorm', name: 'TypeORM, MikroORM', detail: 'Decorator entities ≈ JPA / Hibernate', holds: 'OR', tone: 'orange' },
      { id: 'mongoose', name: 'Mongoose', detail: 'MongoDB documents with schemas', holds: 'MO', tone: 'paper' },
    ],
    caption: 'Pool your connections whichever you choose.',
  },
  security: {
    title: 'Risk → defence',
    items: [
      { id: 'injection', name: 'Injection', detail: 'Parameterised queries; validate types', tone: 'rose' },
      { id: 'passwords', name: 'Password storage', detail: 'bcrypt, argon2 or scrypt: never a plain hash', tone: 'orange' },
      { id: 'mass', name: 'Mass assignment', detail: 'Pick allowed fields; never spread req.body', tone: 'violet' },
      { id: 'deps', name: 'Vulnerable dependencies', detail: 'Lockfile, npm audit, Renovate, few deps', tone: 'blue' },
      { id: 'command', name: 'Command injection', detail: 'execFile with an argument array, never exec', tone: 'green' },
    ],
    caption: 'Treat every input as hostile. { "$gt": "" } in a Mongo filter is the classic NoSQL injection.',
  },
  attacks: {
    title: 'Four more traps',
    items: [
      { id: 'n1', name: 'N+1 queries', detail: '50 orders, then 50 customer lookups', mark: '51 QUERIES', markTone: 'rose', tone: 'rose' },
      { id: 'migrations', name: 'Breaking migrations', detail: 'Expand, migrate, contract', mark: 'SIDE BY SIDE', markTone: 'green', tone: 'green' },
      { id: 'ssrf', name: 'SSRF', detail: 'User-supplied URLs reach the metadata endpoint', mark: 'ALLOW-LIST', markTone: 'orange', tone: 'orange' },
      { id: 'redos', name: 'ReDoS', detail: '/(a+)+$/ takes exponential time', mark: 'LIMIT INPUT', markTone: 'violet', tone: 'violet' },
    ],
    caption: 'Fix N+1 with a join, WHERE id = ANY($1) or a batching loader.',
  },
})

const bars = barsVisual({
  pool: {
    title: 'Connections add up',
    bars: [
      { id: 'one', name: '1 instance', value: 10, label: '10', tone: 'green' },
      { id: 'five', name: '5 instances', value: 50, label: '50', tone: 'blue' },
      { id: 'twenty', name: '20 instances', value: 200, label: '200', tone: 'orange' },
      { id: 'limit', name: 'DB limit', value: 100, label: 'e.g. 100', tone: 'rose' },
    ],
    caption: 'Illustrative, with max: 10 per pool. Size pools against the database’s limit, or add PgBouncer or RDS Proxy.',
  },
})

export const nodeDataAndSecurity: TechnicalTopic = {
  kind: 'technical',
  id: 'node-data-and-security',
  title: 'Data, Configuration and Security',
  summary: 'Database access and pools, validated config, the security checklist, N+1, SSRF and ReDoS.',
  steps: [
    {
      id: 'drivers',
      heading: 'Talking to a database',
      explanation:
        'The same rules you follow in Spring apply in Node, but **nothing enforces them** by default. Choose anything from a raw driver to a full ORM, and keep Spring’s layers.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'queries',
      heading: 'Parameters and transactions',
      explanation:
        'Pass values as **parameters** (`$1`, `$2`), never by string concatenation. A transaction needs **one client** for the whole unit of work: check it out, BEGIN, COMMIT or ROLLBACK, and always release it.',
      callout: { kind: 'watch-out', text: 'Forgetting client.release() leaks the connection and eventually hangs the pool.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

const { rows } = await pool.query(
  'SELECT id, total FROM orders WHERE customer_id = $1 AND status = $2',
  [customerId, 'paid'],
);

const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amt, from]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amt, to]);
  await client.query('COMMIT');
} catch (e) { await client.query('ROLLBACK'); throw e; }
finally { client.release(); }`,
      },
    },
    {
      id: 'pool',
      heading: 'Sizing the pool',
      explanation:
        'Every instance opens its own pool, so the database sees **pool size × instances** connections. Size the pool against the database’s connection limit, and add **PgBouncer** or **RDS Proxy** when many instances or Lambdas share one database.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'config',
      heading: 'Validate config at start-up',
      explanation:
        'Parse `process.env` with a schema once, at start-up, so a missing secret **crashes the deploy**, not a request at 3 a.m.\n\nLocally, `node --env-file=.env` loads a `.env` file without dotenv. In production, inject secrets from AWS Secrets Manager or GCP Secret Manager; never commit them.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `import { z } from 'zod';
const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
});
export const config = Env.parse(process.env);`,
      },
    },
    {
      id: 'security',
      heading: 'Security checklist',
      explanation:
        'Parameterise queries, hash passwords with a slow algorithm, **pick** allowed fields instead of spreading `req.body` into a model, avoid deep-merging untrusted JSON (prototype pollution), add `helmet` and an explicit CORS allow-list, and rate limit.\n\nSupply-chain attacks on npm are a real, recurring risk: review new dependencies, pin versions, and run `npm ci --ignore-scripts` where you can.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'attacks',
      heading: 'N+1, migrations, SSRF and ReDoS',
      explanation:
        '**N+1**: loading 50 orders, then each one’s customer, is 51 queries. **Migrations** run in CI/CD and stay backwards-compatible, so old and new code run side by side during a rolling deploy.\n\n**SSRF**: a server that fetches user-supplied URLs can be aimed at internal addresses; allow-list hosts and block private ranges. **ReDoS**: nested quantifiers can freeze the event loop; limit input length.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-data-params',
      prompt: 'How do you stop SQL injection with the pg driver?',
      options: ['Use template literals', 'Pass values as parameters ($1, $2) in a separate array', 'Validate only on the front end', 'Escape quotes by hand'],
      answer: 'Pass values as parameters ($1, $2) in a separate array',
      explanation: 'Never build SQL by string concatenation.',
      stepId: 'queries',
    },
    {
      id: 'node-data-release',
      prompt: 'A transaction’s code forgets client.release() in some paths. What eventually happens?',
      options: ['The transaction commits twice', 'Node crashes immediately', 'The pool runs out of connections and requests hang', 'Nothing: connections close themselves'],
      answer: 'The pool runs out of connections and requests hang',
      explanation: 'Release in a finally block.',
      stepId: 'queries',
    },
    {
      id: 'node-data-pool-size',
      prompt: '20 instances each have a pool of 10. How many connections can the database see?',
      options: ['30', '20', '10', '200'],
      answer: '200',
      explanation: 'Size pools against the database’s limit, or add PgBouncer or RDS Proxy.',
      stepId: 'pool',
    },
    {
      id: 'node-data-config',
      prompt: 'Why parse process.env with a schema at start-up?',
      options: ['Node requires it', 'A missing or malformed setting crashes the deploy instead of a later request', 'It encrypts them', 'It makes env vars faster to read'],
      answer: 'A missing or malformed setting crashes the deploy instead of a later request',
      explanation: 'Crash at start-up, not at 3 a.m.',
      stepId: 'config',
    },
    {
      id: 'node-data-mass',
      prompt: 'What is mass assignment?',
      options: ['Assigning one value to many variables', 'A database lock', 'Inserting many rows at once', 'Spreading req.body into a model, so clients can set fields they shouldn’t'],
      answer: 'Spreading req.body into a model, so clients can set fields they shouldn’t',
      explanation: 'Validate with a schema and pick the allowed fields.',
      stepId: 'security',
    },
    {
      id: 'node-data-passwords',
      prompt: 'How should a Node service store passwords?',
      options: ['bcrypt, argon2 or crypto.scrypt', 'SHA-256', 'Base64', 'AES encryption'],
      answer: 'bcrypt, argon2 or crypto.scrypt',
      explanation: 'Never a plain hash: those are fast to brute-force.',
      stepId: 'security',
    },
    {
      id: 'node-data-n1',
      prompt: 'You load 50 orders, then query each order’s customer. How many queries, and what’s the fix?',
      options: ['51; use a join or WHERE id = ANY($1)', '1; nothing to fix', '50; add an index', '2; nothing to fix'],
      answer: '51; use a join or WHERE id = ANY($1)',
      explanation: 'A batching loader works too.',
      stepId: 'attacks',
    },
    {
      id: 'node-data-ssrf',
      prompt: 'Your webhook feature fetches URLs that users supply. What is the risk?',
      options: ['XSS in the browser', 'N+1 queries', 'SSRF: requests aimed at internal addresses such as the cloud metadata endpoint', 'CSRF'],
      answer: 'SSRF: requests aimed at internal addresses such as the cloud metadata endpoint',
      explanation: 'Allow-list hosts and block private IP ranges.',
      stepId: 'attacks',
    },
  ],
}
