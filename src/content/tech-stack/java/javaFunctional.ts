import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 5, with Questions from its interview bank, Q86–103
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  interfaces: {
    title: 'java.util.function',
    items: [
      { id: 'function', name: 'Function<T, R>', detail: 'T → R: map(Order::customer)', tone: 'blue' },
      { id: 'supplier', name: 'Supplier<T>', detail: '() → T: lazy defaults, factories', tone: 'green' },
      { id: 'consumer', name: 'Consumer<T>', detail: 'T → nothing: forEach(log::info)', tone: 'violet' },
      { id: 'predicate', name: 'Predicate<T>', detail: 'T → boolean: filter(Order::isPaid)', tone: 'orange' },
      { id: 'operator', name: 'Unary/BinaryOperator', detail: 'String::trim, BigDecimal::add', tone: 'paper' },
    ],
    caption: 'Primitive versions such as IntPredicate avoid boxing. Functions compose: f.andThen(g), p.and(q).negate().',
  },
  parallel: {
    title: 'parallelStream()',
    items: [
      { id: 'helps', name: 'Helps', detail: 'Much data, heavy CPU per element, splittable', mark: 'MEASURE', markTone: 'green', tone: 'green' },
      { id: 'io', name: 'Blocking I/O', detail: 'Starves the shared common pool', mark: 'HURTS', markTone: 'rose', tone: 'rose' },
      { id: 'split', name: 'Bad splitters', detail: 'LinkedList, I/O streams', mark: 'HURTS', markTone: 'rose', tone: 'orange' },
      { id: 'servers', name: 'Busy web servers', detail: 'Every core is already in use', mark: 'HURTS', markTone: 'rose', tone: 'violet' },
      { id: 'side', name: 'Side effects', detail: 'Adding to an outside list: wrong results', mark: 'WRONG', markTone: 'rose', tone: 'blue' },
    ],
    caption: 'It runs on the common ForkJoinPool, by default one thread fewer than the cores.',
  },
})

const flow = cacheFlowVisual({
  streams: {
    title: 'One element at a time',
    nodes: [
      { id: 'source', name: 'Source', sub: 'orders', tone: 'paper' },
      { id: 'paid', name: 'filter', sub: 'isPaid', tone: 'blue' },
      { id: 'big', name: 'filter', sub: '> 1000', tone: 'violet' },
      { id: 'first', name: 'findFirst', tone: 'green' },
    ],
    arrows: [
      { from: 'source', to: 'paid', label: 'pulled on demand' },
      { from: 'paid', to: 'big', label: 'one element' },
      { from: 'big', to: 'first', label: 'match: stop' },
    ],
    caption: 'Nothing runs until the terminal operation pulls, and it stops at the first match: short-circuiting.',
  },
})

export const javaFunctional: TechnicalTopic = {
  kind: 'technical',
  id: 'java-functional',
  title: 'Functional Java',
  summary: 'Lambdas and functional interfaces, method references, lazy streams, collectors, Optional and parallelism.',
  steps: [
    {
      id: 'lambdas',
      heading: 'Lambdas and functional interfaces',
      explanation:
        'A lambda implements an interface with **exactly one abstract method**. It isn’t an anonymous class: the body becomes a private synthetic method, called through `invokedynamic`, and `this` means the **enclosing** object.\n\nA lambda can use only **effectively final** locals, because it receives a **copy** and may run later or on another thread.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@FunctionalInterface
interface DiscountRule { Money apply(Order order); }

DiscountRule tenPercentOff = order -> order.total().times("0.90");

int count = 0;
orders.forEach(o -> count++);   // compile error: count isn't effectively final`,
      },
    },
    {
      id: 'interfaces',
      heading: 'Method references and built-in interfaces',
      explanation:
        'A method reference says “call this method” more briefly: static (`Integer::parseInt`), a particular object (`System.out::println`), whichever object is passed in (`String::toUpperCase`), or a constructor (`ArrayList::new`).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'streams',
      heading: 'How streams work',
      explanation:
        'A stream is a **pipeline**: a source, lazy **intermediate** operations, and one **terminal** operation. It stores nothing, doesn’t modify its source, and can be consumed only once.\n\nElements travel **one at a time** through the whole chain, which is what allows short-circuiting and infinite streams. `sorted` is **stateful**: it must see every element first.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'reduce',
      heading: 'map, flatMap and reduce',
      explanation:
        '`map` turns each element into one new element; `flatMap` turns each into a stream and flattens them. `reduce` combines with an associative function from an identity.\n\nFor numbers, `mapToInt(...).sum()` is clearer. To build collections, use collectors: filling a mutable list with `reduce` goes wrong in parallel.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `BigDecimal revenue = orders.stream()
        .flatMap(o -> o.lines().stream())
        .map(OrderLine::subtotal)
        .reduce(BigDecimal.ZERO, BigDecimal::add);

Stream.iterate(1, n -> n * 2).limit(10);   // infinite, cut short`,
      },
    },
    {
      id: 'collectors',
      heading: 'Collectors',
      explanation:
        'Collectors compose like building blocks: `groupingBy` with a downstream `counting()` or `reducing`, `partitioningBy`, `joining`.\n\n`toMap` throws `IllegalStateException` on **duplicate keys** and rejects `null` values. Supply a merge function for duplicates.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Map<OrderStatus, Long> countByStatus =
    orders.stream().collect(groupingBy(Order::status, counting()));

Map<Boolean, List<Order>> bigAndSmall =
    orders.stream().collect(partitioningBy(o -> o.total().isOver("500")));

Map<String, Order> latestPerCustomer = orders.stream().collect(toMap(
    Order::customerId, Function.identity(),
    BinaryOperator.maxBy(Comparator.comparing(Order::createdAt))));`,
      },
    },
    {
      id: 'optional',
      heading: 'Optional',
      explanation:
        '`Optional` is a **return type** that says “maybe no result”. The argument to `orElse(x)` is **always evaluated**, even when a value is present; use `orElseGet(supplier)` for anything expensive.\n\nDon’t use it for fields, parameters or collections, and prefer `orElseThrow()` to a bare `get()`.',
      callout: { kind: 'watch-out', text: 'orElse(createDefaultCustomer()) runs the database call every time.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `String city = repo.findCustomer(id)
        .flatMap(Customer::primaryAddress)
        .map(Address::city)
        .orElse("Unknown");

Customer c = repo.findCustomer(id)
        .orElseThrow(() -> new CustomerNotFoundException(id));`,
      },
    },
    {
      id: 'parallel',
      heading: 'Parallel streams and side effects',
      explanation:
        'Parallel streams pay off only for lots of CPU-heavy, independent work over a source that splits cheaply. Streams should have **no side effects**. `peek` is for debugging and may be skipped: `List.of(1, 2, 3).stream().peek(System.out::println).count()` prints nothing.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-fn-functional',
      prompt: 'What makes an interface functional?',
      options: ['Only default methods', 'The @FunctionalInterface annotation', 'Exactly one abstract method', 'No methods at all'],
      answer: 'Exactly one abstract method',
      explanation: 'The annotation is optional; it makes the compiler check.',
      stepId: 'lambdas',
    },
    {
      id: 'java-fn-effectively-final',
      prompt: 'Why must a lambda’s captured locals be effectively final?',
      options: ['Lambdas can’t read variables', 'For performance only', 'The lambda gets a copy and may run later or on another thread', 'They don’t need to be'],
      answer: 'The lambda gets a copy and may run later or on another thread',
      explanation: 'Reassignment would let the copy and original drift apart.',
      stepId: 'lambdas',
    },
    {
      id: 'java-fn-this',
      prompt: 'What does this mean inside a lambda?',
      options: ['The lambda itself', 'null', 'The functional interface', 'The enclosing object'],
      answer: 'The enclosing object',
      explanation: 'In an anonymous class it means the anonymous object.',
      stepId: 'lambdas',
    },
    {
      id: 'java-fn-lazy',
      prompt: 'A stream has filter and map but no terminal operation. What runs?',
      options: ['filter only', 'Nothing', 'Both, eagerly', 'It throws'],
      answer: 'Nothing',
      explanation: 'Intermediate operations are lazy.',
      stepId: 'streams',
    },
    {
      id: 'java-fn-reuse',
      prompt: 'You call a second terminal operation on the same stream. What happens?',
      options: ['It works', 'It reruns', 'It returns empty', 'IllegalStateException'],
      answer: 'IllegalStateException',
      explanation: 'A stream can be consumed only once.',
      stepId: 'streams',
    },
    {
      id: 'java-fn-flatmap',
      prompt: 'How do you go from a stream of orders to a stream of all their lines?',
      options: ['map(Order::lines)', 'collect(toList())', 'flatMap(o -> o.lines().stream())', 'reduce'],
      answer: 'flatMap(o -> o.lines().stream())',
      explanation: 'map would give a stream of lists.',
      stepId: 'reduce',
    },
    {
      id: 'java-fn-tomap',
      prompt: 'Collectors.toMap meets a duplicate key with no merge function. What happens?',
      options: ['The first value wins', 'The last value wins', 'IllegalStateException', 'A list of values'],
      answer: 'IllegalStateException',
      explanation: 'Supply a merge function for duplicates.',
      stepId: 'collectors',
    },
    {
      id: 'java-fn-orelse',
      prompt: 'Why prefer orElseGet over orElse for an expensive default?',
      options: ['orElse throws', 'They are identical', 'orElse’s argument is evaluated even when a value is present', 'orElseGet is cached'],
      answer: 'orElse’s argument is evaluated even when a value is present',
      explanation: 'orElseGet runs its supplier only when empty.',
      stepId: 'optional',
    },
    {
      id: 'java-fn-parallel-io',
      prompt: 'Why is a parallel stream doing blocking HTTP calls a bad idea?',
      options: ['HTTP isn’t thread-safe', 'It runs sequentially anyway', 'It starves the shared common ForkJoinPool for the whole JVM', 'Streams can’t do I/O'],
      answer: 'It starves the shared common ForkJoinPool for the whole JVM',
      explanation: 'Use your own executor or virtual threads for I/O.',
      stepId: 'parallel',
    },
  ],
}
