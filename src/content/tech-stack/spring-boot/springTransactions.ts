import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 5, sections 5.7–5.9, with Questions from its
 * interview bank, Q70–78 and Q80 (ADR-0001). Nothing here may contradict them;
 * new facts go back into them.
 */

const board = boardVisual({
  propagation: {
    title: 'Propagation',
    items: [
      { id: 'required', name: 'REQUIRED (default)', detail: 'Join the transaction, or start one', tone: 'blue' },
      { id: 'new', name: 'REQUIRES_NEW', detail: 'Suspend it; start an independent one', tone: 'violet' },
      { id: 'nested', name: 'NESTED', detail: 'A savepoint inside it (JDBC only)', tone: 'green' },
      { id: 'supports', name: 'SUPPORTS, NOT_SUPPORTED', detail: 'Join it, or suspend it', tone: 'orange' },
      { id: 'mandatory', name: 'MANDATORY, NEVER', detail: 'Require one, or refuse one', tone: 'paper' },
    ],
    caption: 'REQUIRES_NEW holds two connections at once, so use it sparingly: an audit record that must survive a rollback.',
  },
  production: {
    title: 'The DB in production',
    items: [
      { id: 'pool', name: 'HikariCP pool', detail: 'Often 10–20; pool × instances < DB limit', tone: 'blue' },
      { id: 'migrations', name: 'Flyway or Liquibase', detail: 'Never edit a migration that has run', tone: 'green' },
      { id: 'ddl', name: 'ddl-auto=validate', detail: 'update has no history or review', tone: 'violet' },
      { id: 'osiv', name: 'open-in-view=false', detail: 'It hides N+1 and holds connections', tone: 'orange' },
      { id: 'audit', name: 'Auditing, soft delete', detail: '@CreatedBy; @SQLDelete + @SQLRestriction', tone: 'paper' },
    ],
    caption: 'Set a short connection-timeout so a pool that runs dry fails fast.',
  },
})

const stack = stackVisual({
  isolation: {
    title: 'Isolation levels',
    layers: [
      { id: 'ru', name: 'READ_UNCOMMITTED', note: 'Prevents nothing', tone: 'paper' },
      { id: 'rc', name: 'READ_COMMITTED', note: 'No dirty reads: Postgres default', tone: 'blue', focus: true },
      { id: 'rr', name: 'REPEATABLE_READ', note: 'No non-repeatable reads: MySQL default', tone: 'violet' },
      { id: 's', name: 'SERIALIZABLE', note: 'No phantoms; retry failures', tone: 'green' },
    ],
    caption: 'Each level up prevents more anomalies. Lost updates need locking or an atomic UPDATE whatever the level.',
  },
})

const compare = compareVisual({
  locking: {
    title: 'Optimistic or pessimistic',
    sides: [{ name: 'Optimistic', holds: 'V', tone: 'green' }, { name: 'Pessimistic', holds: 'L', tone: 'orange' }],
    rows: [
      { id: 'how', label: 'How', values: ['@Version check', 'SELECT … FOR UPDATE'] },
      { id: 'locks', label: 'Holds locks?', values: ['None', 'Until commit'], win: 0 },
      { id: 'conflict', label: 'On conflict', values: ['Exception → 409', 'Others wait'] },
      { id: 'suits', label: 'Suits', values: ['Rare conflicts', 'Scarce stock, money'] },
    ],
    caption: 'FOR UPDATE SKIP LOCKED lets several workers each claim different rows without waiting.',
  },
})

export const springTransactions: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-transactions',
  title: 'Transactions, Locking and the Database in Production',
  summary: 'How @Transactional works, propagation and rollback, isolation, locking, pools, migrations, auditing and open-in-view.',
  steps: [
    {
      id: 'how',
      heading: 'How @Transactional works',
      explanation:
        'The proxy’s interceptor asks the transaction manager to begin or join a transaction. It takes a connection, turns off auto-commit, and **binds the connection and EntityManager to the current thread**, so every repository below uses them.\n\nProxy-based and thread-bound means self-invocation, `private` methods and work on other threads all fall **outside** the transaction. Put it on **service** methods.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Service
@Transactional(readOnly = true)               // the default for this class
class OrderService {
    public OrderResponse get(long id) { ... }  // read-only

    @Transactional                             // writes override it
    public OrderResponse place(PlaceOrder cmd) { ... }
}`,
      },
    },
    {
      id: 'propagation',
      heading: 'Propagation',
      explanation:
        'Propagation decides what happens when one transactional method calls another. A trap: if an inner `REQUIRED` method throws and the outer one **catches it and carries on**, the commit still fails with `UnexpectedRollbackException`, because they share one transaction already marked for rollback.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rollback',
      heading: 'Rollback rules',
      explanation:
        'By default Spring rolls back on **unchecked** exceptions and errors, and **commits on checked** ones, a convention inherited from EJB. Use `rollbackFor = Exception.class`, or make domain exceptions unchecked. An exception **caught** inside the method never triggers a rollback.',
      callout: { kind: 'watch-out', text: 'A checked exception escaping a @Transactional method commits the transaction by default.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Transactional
public void importFile(Path p) throws IOException {
    orders.save(first);
    throw new IOException("bad line");   // checked: the save COMMITS
}

@Transactional(rollbackFor = Exception.class)   // now it rolls back`,
      },
    },
    {
      id: 'isolation',
      heading: 'Isolation, readOnly and short transactions',
      explanation:
        'Isolation controls how concurrent transactions see each other’s changes. `readOnly = true` skips dirty-check snapshots, never flushes, and lets routing send the work to a replica.\n\nKeep transactions **short**: never call remote services or send email inside one, because you hold a connection and its locks while you wait on the network.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'locking',
      heading: 'Optimistic and pessimistic locking',
      explanation:
        'With `@Version`, Hibernate writes `UPDATE … WHERE id = 42 AND version = 5`. If another transaction got there first, no row matches and an optimistic-locking exception becomes **409**. Across HTTP, expose the version as an ETag and require `If-Match`.\n\n**Pessimistic** locking (`PESSIMISTIC_WRITE`) makes others wait: keep it short, set a lock timeout, and lock rows in a consistent order.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'production',
      heading: 'The database layer in production',
      explanation:
        'Bigger pools aren’t faster: the database can only run so many queries in parallel. With virtual threads, the pool becomes the intended limit on database concurrency.\n\nBoot enables **open-in-view** by default and warns: it keeps the persistence context open through the response, hiding N+1 and holding a connection per request. Most teams turn it off.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'migrations',
      heading: 'Migrations, auditing and soft delete',
      explanation:
        'Use **Flyway** (versioned SQL files) or **Liquibase** (changesets with rollback) so every environment’s schema comes from the same reviewed scripts, and never edit a migration that has already run. In production set `ddl-auto=validate`: `update` only ever adds, has no history or review, and can lock large tables at startup.\n\n**Auditing** (`@CreatedDate`, `@LastModifiedBy`, fed by an `AuditorAware` bean) records who changed what. For **soft delete**, `@SQLDelete` turns a delete into setting `deleted_at`, and `@SQLRestriction` hides deleted rows from every query.',
      callout: { kind: 'watch-out', text: 'Soft-deleted rows are still there: unique constraints must ignore them, and privacy rules may still require a real delete.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// Production: spring.jpa.hibernate.ddl-auto=validate; Flyway owns the schema.
@Entity
@EntityListeners(AuditingEntityListener.class)   // with @EnableJpaAuditing
@SQLDelete(sql = "UPDATE orders SET deleted_at = now() WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
class Order {
    @CreatedDate Instant createdAt;
    @LastModifiedBy String lastModifiedBy;      // from an AuditorAware bean
    Instant deletedAt;
}`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-tx-bound',
      prompt: 'Why does work started on another thread fall outside a @Transactional method’s transaction?',
      options: ['Threads can’t use databases', 'It doesn’t', 'The proxy blocks it', 'The connection and EntityManager are bound to the calling thread'],
      answer: 'The connection and EntityManager are bound to the calling thread',
      explanation: 'An @Async method runs in its own transaction, if any.',
      stepId: 'how',
    },
    {
      id: 'spring-tx-requires-new',
      prompt: 'An audit record of each payment attempt must survive even if the order rolls back. Which propagation?',
      options: ['MANDATORY', 'REQUIRED', 'SUPPORTS', 'REQUIRES_NEW'],
      answer: 'REQUIRES_NEW',
      explanation: 'It suspends the outer transaction and commits independently.',
      stepId: 'propagation',
    },
    {
      id: 'spring-tx-unexpected',
      prompt: 'An inner REQUIRED method throws; the outer method catches it and returns normally. What happens at commit?',
      options: ['It commits', 'Only the inner work rolls back', 'UnexpectedRollbackException: the shared transaction was marked rollback-only', 'Nothing'],
      answer: 'UnexpectedRollbackException: the shared transaction was marked rollback-only',
      explanation: 'Both methods share one transaction.',
      stepId: 'propagation',
    },
    {
      id: 'spring-tx-checked',
      prompt: 'A checked exception escapes a @Transactional method. By default, what happens?',
      options: ['Spring retries', 'It rolls back', 'It hangs', 'The transaction commits'],
      answer: 'The transaction commits',
      explanation: 'Only unchecked exceptions and errors roll back by default.',
      stepId: 'rollback',
    },
    {
      id: 'spring-tx-pg-default',
      prompt: 'What is PostgreSQL’s default isolation level?',
      options: ['REPEATABLE_READ', 'READ_UNCOMMITTED', 'SERIALIZABLE', 'READ_COMMITTED'],
      answer: 'READ_COMMITTED',
      explanation: 'MySQL InnoDB defaults to REPEATABLE_READ.',
      stepId: 'isolation',
    },
    {
      id: 'spring-tx-optimistic',
      prompt: 'Two agents save the same order; the second save has a stale @Version. What should the API return?',
      options: ['500', '200', '409 Conflict', '404'],
      answer: '409 Conflict',
      explanation: 'The UPDATE matches no row and Hibernate throws an optimistic-locking exception.',
      stepId: 'locking',
    },
    {
      id: 'spring-tx-pool',
      prompt: 'Will raising the Hikari pool from 20 to 200 speed up a busy service?',
      options: ['Yes, ten times', 'Usually not: the database can only run so many queries in parallel', 'Yes, always', 'Only with JPA'],
      answer: 'Usually not: the database can only run so many queries in parallel',
      explanation: 'And pool × instances must stay below the database’s limit.',
      stepId: 'production',
    },
    {
      id: 'spring-tx-osiv',
      prompt: 'Why do most teams set spring.jpa.open-in-view=false?',
      options: ['It breaks JSON', 'It hides N+1 problems and holds a connection for the whole request', 'It disables transactions', 'It is deprecated'],
      answer: 'It hides N+1 problems and holds a connection for the whole request',
      explanation: 'Fetch inside service transactions and return DTOs instead.',
      stepId: 'production',
    },
    {
      id: 'spring-tx-ddl-auto',
      prompt: 'What should spring.jpa.hibernate.ddl-auto be in production?',
      options: ['create', 'update', 'create-drop', 'validate, with Flyway or Liquibase owning the schema'],
      answer: 'validate, with Flyway or Liquibase owning the schema',
      explanation: '`update` only ever adds, has no history or review, and can lock large tables at startup.',
      stepId: 'migrations',
    },
    {
      id: 'spring-tx-soft-delete',
      prompt: 'Users are soft-deleted with @SQLDelete and @SQLRestriction. What must a unique constraint on email do?',
      options: ['Nothing: deleted rows are gone', 'Ignore soft-deleted rows', 'Cover deleted_at too', 'Be dropped'],
      answer: 'Ignore soft-deleted rows',
      explanation: 'The row is still there with deleted_at set, so the same email signing up again would clash.',
      stepId: 'migrations',
    },
  ],
}
