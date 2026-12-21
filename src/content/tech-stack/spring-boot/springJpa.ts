import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { barsVisual } from '../../../visuals/Bars'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 5, sections 5.1–5.6, with Questions from its
 * interview bank, Q56–69 and Q79 (ADR-0001). Nothing here may contradict them;
 * new facts go back into them.
 */

const stack = stackVisual({
  layers: {
    title: 'Layers of data access',
    layers: [
      { id: 'jdbc', name: 'JDBC', note: 'Connections, SQL, rows', tone: 'paper' },
      { id: 'jdbcclient', name: 'JdbcTemplate, JdbcClient', note: 'You write SQL; Spring handles the rest', tone: 'blue' },
      { id: 'jpa', name: 'JPA + Hibernate', note: 'The spec, and its implementation', tone: 'violet' },
      { id: 'data', name: 'Spring Data JPA', note: 'Generated repositories and queries', tone: 'green', focus: true },
    ],
    caption: 'A repository call flows down through the generated proxy, the EntityManager and Hibernate, to JDBC.',
  },
  relationships: {
    title: 'One aggregate',
    layers: [
      { id: 'product', name: 'Product', note: 'Shared: never cascade to it', tone: 'paper', dim: true },
      { id: 'line', name: 'OrderLine', note: 'Owning side: holds order_id', tone: 'blue', focus: true },
      { id: 'order', name: 'Order', note: 'Aggregate root: mappedBy, cascade ALL', tone: 'violet' },
    ],
    caption: 'Only the owning side is saved, so keep both sides in step with helpers such as addLine.',
  },
})

const board = boardVisual({
  'entity-states': {
    title: 'Entity states',
    items: [
      { id: 'transient', name: 'Transient', detail: 'New, unknown to JPA', tone: 'paper' },
      { id: 'managed', name: 'Managed', detail: 'Tracked: changes are flushed', mark: 'DIRTY-CHECKED', markTone: 'green', tone: 'green' },
      { id: 'detached', name: 'Detached', detail: 'Has a row; its context closed', tone: 'orange' },
      { id: 'removed', name: 'Removed', detail: 'Scheduled for deletion', tone: 'rose' },
    ],
    caption: 'One Java object per row per persistence context: loading an order twice runs one query.',
  },
  'n-plus-one-fixes': {
    title: 'Fixing N+1',
    items: [
      { id: 'fetch', name: 'JOIN FETCH', detail: 'Orders and customers in one query', tone: 'blue' },
      { id: 'graph', name: '@EntityGraph', detail: 'The same, declaratively', tone: 'violet' },
      { id: 'batch', name: 'Batch fetching', detail: 'default_batch_fetch_size: WHERE id IN', tone: 'green' },
      { id: 'dto', name: 'DTO projections', detail: 'Exactly the columns the screen needs', tone: 'orange' },
    ],
    caption: 'JOIN FETCH of a collection with pagination pages in memory: page parent ids first instead.',
  },
})

const bars = barsVisual({
  'n-plus-one': {
    title: 'A page of 100 orders',
    bars: [
      { id: 'lazy', name: 'N+1', value: 101, label: '101 queries', tone: 'rose' },
      { id: 'batch', name: 'Batch fetch', value: 3, label: '3 queries', tone: 'orange' },
      { id: 'join', name: 'JOIN FETCH', value: 1, label: '1 query', tone: 'green' },
    ],
    caption: 'Reading each order’s lazy customer fires one more query per order.',
  },
})

export const springJpa: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-jpa',
  title: 'Persistence with JPA',
  summary: 'Data access layers, entity mapping and ids, relationships and fetching, the persistence context, queries and N+1.',
  steps: [
    {
      id: 'layers',
      heading: 'The layers of data access',
      explanation:
        '**JPA** is a specification; **Hibernate** is the implementation Boot uses; **Spring Data JPA** generates repositories on top. JPA isn’t always right: for reports, aggregations and bulk updates, plain SQL through `JdbcClient` is clearer and faster. Many services use both.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'mapping',
      heading: 'Mapping entities',
      explanation:
        'An entity needs a no-argument constructor (it can be `protected`) and must not be `final`, because Hibernate creates proxy subclasses.\n\nWith `IDENTITY` ids, each INSERT must run immediately, which **disables batch inserts**. `SEQUENCE` with an `allocationSize` reserves blocks of ids, so inserts batch. Store enums by **name**.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Entity @Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
    private Long id;

    @Version private long version;
    @Enumerated(EnumType.STRING) private OrderStatus status;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();

    protected Order() {}
    public void addLine(OrderLine line) { lines.add(line); line.setOrder(this); }
}`,
      },
    },
    {
      id: 'entity-equality',
      heading: 'Equality on entities',
      explanation:
        'A new entity has no id until saved, and Hibernate may hand you a proxy subclass. Comparing every field touches lazy collections and changes the hash. Use an immutable business key, or compare ids with a **constant** hash code, using `instanceof` so proxies match.\n\nThat’s why Lombok’s `@Data` is a bad fit: its `toString` can recurse forever across a two-way relationship.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Override public boolean equals(Object o) {
    return o instanceof Order other && id != null && id.equals(other.getId());
}
@Override public int hashCode() { return Order.class.hashCode(); }  // constant, even for proxies`,
      },
    },
    {
      id: 'relationships',
      heading: 'Relationships, fetching and cascades',
      explanation:
        'The **owning side** (`@ManyToOne` on `OrderLine`) controls the foreign key; the other side says `mappedBy`. Leave that out and Hibernate creates an extra join table.\n\n`@ManyToOne` loads **eagerly** by default: make every association lazy and fetch per use case. Touching a lazy association after the transaction throws `LazyInitializationException`. Cascade only from an aggregate root to the parts it owns.',
      callout: { kind: 'watch-out', text: 'The cure for LazyInitializationException is loading inside the transaction and returning DTOs, not eager loading.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'entity-states',
      heading: 'The persistence context',
      explanation:
        'Inside a transaction, JPA keeps a first-level cache and **dirty-checks** managed entities: at flush it compares each with a snapshot and writes an UPDATE for changes. So `order.markPaid()` reaches the database with no `save()` call.\n\nA batch job loading 100,000 entities should flush and clear every few hundred rows.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'save-merge',
      heading: 'save, persist and merge',
      explanation:
        '`save()` calls `persist()` for a new entity and `merge()` otherwise. `merge` copies a detached object’s state onto a managed instance and **returns that instance**: always use the return value.\n\nIf you assign ids yourself, `save()` can’t tell the entity is new and SELECTs before every INSERT; `Persistable` or a `@Version` field fixes it.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Transactional
public void markPaid(long orderId) {
    Order order = orders.findById(orderId)
            .orElseThrow(() -> new OrderNotFoundException(orderId));
    order.markPaid();          // dirty checking writes it at commit
}

Order managed = orders.save(detached);   // use the returned instance`,
      },
    },
    {
      id: 'queries',
      heading: 'Repositories and queries',
      explanation:
        'Derived queries suit simple lookups; switch to `@Query` when names get long. A bulk `@Modifying` update bypasses the persistence context, so clear it afterwards. **Projections** load only the columns you need. A `Page` runs an extra COUNT; a `Slice` only checks for a next page. **Specifications** compose optional filters.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatusAndCreatedAtAfter(OrderStatus status, Instant after);

    @Query("select o from Order o join fetch o.lines where o.id = :id")
    Optional<Order> findWithLines(@Param("id") long id);

    @Modifying(clearAutomatically = true)
    @Query("update Order o set o.status = 'EXPIRED' where o.createdAt < :cutoff")
    int expireStale(@Param("cutoff") Instant cutoff);

    Slice<OrderSummary> findByStatus(OrderStatus status, Pageable page);  // projection
}`,
      },
    },
    {
      id: 'n-plus-one',
      heading: 'The N+1 query problem',
      explanation:
        'The most common JPA performance problem. It hides in JSON serialisation of entities and behind eager `@ManyToOne`s. Spot it by logging SQL in development, asserting query counts in tests, or as hundreds of identical spans in a trace.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'n-plus-one-fixes',
      heading: 'Fixing N+1',
      explanation:
        'Fetch what the screen needs in as few queries as possible: a join, an entity graph, batched lazy loads, or a projection.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'spring-jpa-hibernate',
      prompt: 'What is the relationship between JPA and Hibernate?',
      options: ['JPA is the specification; Hibernate implements it', 'They are competitors', 'Hibernate is part of Spring Data', 'JPA implements Hibernate'],
      answer: 'JPA is the specification; Hibernate implements it',
      explanation: 'Spring Data JPA generates repositories above both.',
      stepId: 'layers',
    },
    {
      id: 'spring-jpa-identity',
      prompt: 'Why does IDENTITY id generation hurt bulk inserts?',
      options: ['The id exists only after each INSERT, so Hibernate can’t batch them', 'IDENTITY ids are random', 'It locks the table', 'It doesn’t'],
      answer: 'The id exists only after each INSERT, so Hibernate can’t batch them',
      explanation: 'SEQUENCE with an allocationSize lets inserts batch.',
      stepId: 'mapping',
    },
    {
      id: 'spring-jpa-final',
      prompt: 'Why must a JPA entity not be final?',
      options: ['Hibernate creates proxy subclasses for lazy loading', 'final fields can’t be mapped', 'The spec forbids final classes in Java 21', 'For serialization'],
      answer: 'Hibernate creates proxy subclasses for lazy loading',
      explanation: 'It also needs a no-argument constructor.',
      stepId: 'mapping',
    },
    {
      id: 'spring-jpa-data',
      prompt: 'Why is Lombok’s @Data a bad fit for entities?',
      options: ['Its equals and hashCode use every field, and toString can recurse across two-way relations', 'It doesn’t generate getters', 'It makes entities final', 'It disables proxies'],
      answer: 'Its equals and hashCode use every field, and toString can recurse across two-way relations',
      explanation: 'Use a business key or ids with a constant hash code.',
      stepId: 'entity-equality',
    },
    {
      id: 'spring-jpa-mappedby',
      prompt: 'What happens if you leave mappedBy off the @OneToMany side?',
      options: ['Hibernate treats them as two relationships and creates an extra join table', 'Nothing', 'Startup fails', 'The collection becomes eager'],
      answer: 'Hibernate treats them as two relationships and creates an extra join table',
      explanation: 'mappedBy marks the non-owning side.',
      stepId: 'relationships',
    },
    {
      id: 'spring-jpa-lazy',
      prompt: 'A controller touches order.getLines() and gets LazyInitializationException. What’s the right fix?',
      options: ['Load what’s needed inside the service transaction and return DTOs', 'Make the association eager', 'Enable open-in-view', 'Catch the exception'],
      answer: 'Load what’s needed inside the service transaction and return DTOs',
      explanation: 'Eager loading fetches everything everywhere.',
      stepId: 'relationships',
    },
    {
      id: 'spring-jpa-dirty',
      prompt: 'Inside a transaction you load an order and call markPaid() but never save(). Is it updated?',
      options: ['Yes: dirty checking writes managed changes at flush', 'No: save() is required', 'Only with @Modifying', 'Only if the entity is detached'],
      answer: 'Yes: dirty checking writes managed changes at flush',
      explanation: 'Managed entities are compared with their snapshots.',
      stepId: 'entity-states',
    },
    {
      id: 'spring-jpa-merge',
      prompt: 'Why use the value returned by merge?',
      options: ['merge copies state onto a managed instance and returns that one; your object stays detached', 'merge returns a copy for safety', 'It returns the id', 'It doesn’t matter'],
      answer: 'merge copies state onto a managed instance and returns that one; your object stays detached',
      explanation: 'Changes to the original object won’t be tracked.',
      stepId: 'save-merge',
    },
    {
      id: 'spring-jpa-slice',
      prompt: 'An infinite-scroll screen pages through a huge table. Page or Slice?',
      options: ['Slice: it skips the COUNT query', 'Page', 'Neither', 'List with OFFSET'],
      answer: 'Slice: it skips the COUNT query',
      explanation: 'A Page runs an extra COUNT for totals.',
      stepId: 'queries',
    },
    {
      id: 'spring-jpa-n1',
      prompt: 'A page of 100 orders runs 101 queries. What is it, and one fix?',
      options: ['N+1; JOIN FETCH or an @EntityGraph', 'A missing index; add one', 'Too small a pool; enlarge it', 'Open-in-view; enable it'],
      answer: 'N+1; JOIN FETCH or an @EntityGraph',
      explanation: 'Batch fetching and DTO projections also work.',
      stepId: 'n-plus-one',
    },
  ],
}
