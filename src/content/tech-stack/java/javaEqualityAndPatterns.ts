import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 2, sections 2.7–2.10, with Questions from its interview
 * bank, Q27–30 and Q38–45 (ADR-0001). Nothing here may contradict them; new
 * facts go back into them.
 */

const flow = cacheFlowVisual({
  'equals-hashcode': {
    title: 'equals without hashCode',
    nodes: [
      { id: 'a', name: 'Money A', sub: '9.99 AUD', tone: 'blue' },
      { id: 'b1', name: 'Bucket 3', holds: 'A', tone: 'violet' },
      { id: 'b2', name: 'Bucket 11', holds: 'empty', tone: 'paper' },
      { id: 'b', name: 'Money B', sub: '9.99 AUD', tone: 'blue' },
    ],
    arrows: [
      { from: 'a', to: 'b1', label: 'set.add(A)' },
      { from: 'b', to: 'b2', label: 'contains(B)?', tone: 'rose' },
    ],
    caption: 'Equal objects with different hash codes land in different buckets, so contains returns false.',
  },
})

const board = boardVisual({
  'object-contract': {
    title: 'The contract’s traps',
    items: [
      { id: 'hash', name: 'Override both', detail: 'Equal objects need equal hash codes', mark: 'MUST', markTone: 'rose', tone: 'rose' },
      { id: 'mutable', name: 'Mutable keys', detail: 'Change a hashed field: lost in the map', mark: 'LOST', markTone: 'orange', tone: 'orange' },
      { id: 'symmetry', name: 'Subclass adds a field', detail: 'point.equals(cp) ≠ cp.equals(point)', mark: 'ASYMMETRIC', markTone: 'violet', tone: 'violet' },
      { id: 'compare', name: 'compare as a - b', detail: 'Overflows: use Integer.compare', mark: 'OVERFLOW', markTone: 'rose', tone: 'blue' },
    ],
    caption: 'Make value classes final, or use records, to sidestep the symmetry trap.',
  },
  immutability: {
    title: 'Making it immutable',
    items: [
      { id: 'final', name: 'final class', holds: '1', tone: 'blue' },
      { id: 'fields', name: 'private final fields', holds: '2', tone: 'violet' },
      { id: 'setters', name: 'No setters', detail: 'withPrice(...) returns a new object', holds: '3', tone: 'green' },
      { id: 'copy', name: 'Copy mutable inputs', detail: 'List.copyOf in, and out', holds: '4', tone: 'orange' },
    ],
    caption: 'Immutable objects are thread-safe, make safe map keys, and can be cached and shared freely.',
  },
  patterns: {
    title: 'Patterns you’ll use',
    items: [
      { id: 'singleton', name: 'Singleton', detail: 'An enum, or the lazy holder idiom', tone: 'blue' },
      { id: 'builder', name: 'Builder', detail: 'Many optional parts, immutable result', tone: 'green' },
      { id: 'strategy', name: 'Strategy', detail: 'Inject Map<String, Strategy> in Spring', tone: 'violet' },
      { id: 'proxy', name: 'Proxy, decorator', detail: '@Transactional; BufferedReader', tone: 'orange' },
      { id: 'template', name: 'Template, observer', detail: 'JdbcTemplate; application events', tone: 'paper' },
    ],
    caption: 'In Spring you rarely write a singleton: beans are singletons by default.',
  },
})

export const javaEqualityAndPatterns: TechnicalTopic = {
  kind: 'technical',
  id: 'java-equality-and-patterns',
  title: 'Enums, Equality, Immutability and Patterns',
  summary: 'Enums, the equals and hashCode contract, ordering, immutable classes, and the patterns Java code uses.',
  steps: [
    {
      id: 'enums',
      heading: 'Enums',
      explanation:
        'An `enum` is a class with a **fixed set of instances**, created once. Enums can have fields, methods and constant-specific behaviour, and compare safely with `==`.\n\nThe JVM guarantees one instance per constant, even across serialization and reflection. `EnumSet` and `EnumMap` are very fast. In a database, store the **name**, not the ordinal.',
      callout: { kind: 'watch-out', text: 'Persisting the ordinal means reordering constants silently corrupts data.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public enum OrderStatus {
    PENDING { boolean canCancel() { return true; } },
    PAID    { boolean canCancel() { return true; } },
    SHIPPED { boolean canCancel() { return false; } };
    abstract boolean canCancel();
}`,
      },
    },
    {
      id: 'equals-hashcode',
      heading: 'equals and hashCode',
      explanation:
        'By default `equals` means “same object”. For a value class like `Money`, override it to compare state, and then you **must** override `hashCode` too: equal objects must have equal hash codes.\n\nHash collections jump to a bucket by `hashCode` first, then compare with `equals`.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'money',
      heading: 'A value class',
      explanation:
        '`Money` compares amounts with `compareTo`, so 9.9 and 9.90 are equal, and hashes the amount with trailing zeros stripped so equal values hash alike.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public final class Money {
    private final BigDecimal amount; private final String currency;
    @Override public boolean equals(Object o) {
        return o instanceof Money m
            && amount.compareTo(m.amount) == 0
            && currency.equals(m.currency);
    }
    @Override public int hashCode() {
        return Objects.hash(amount.stripTrailingZeros(), currency);
    }
}`,
      },
    },
    {
      id: 'object-contract',
      heading: 'Contract traps and ordering',
      explanation:
        'Change a field used in `hashCode` after the object goes into a `HashMap`, and it sits in the wrong bucket for good. A subclass that adds a field to `equals` can break **symmetry**.\n\n`Comparable` gives a natural order; a `Comparator` gives any number of others, and they compose: `Comparator.comparing(Order::status).thenComparing(...)`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'immutability',
      heading: 'Immutability and copying',
      explanation:
        'An immutable object never changes after construction. Copy mutable inputs **and** outputs, so callers can’t reach your state through a shared reference.\n\nA **shallow** copy shares inner objects; a **deep** copy duplicates the graph. Avoid `Cloneable`: prefer a copy constructor or a static `copyOf`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'defensive-copy',
      heading: 'A defensive copy',
      explanation: '`List.copyOf` makes an unmodifiable copy, so neither the caller’s list nor the getter can change the order’s lines.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public final class Order {
    private final List<OrderLine> lines;
    public Order(List<OrderLine> lines) {
        this.lines = List.copyOf(lines);   // defensive, unmodifiable
    }
    public List<OrderLine> lines() { return lines; }
}`,
      },
    },
    {
      id: 'patterns',
      heading: 'Design patterns you’ll actually use',
      explanation:
        'The safest **singleton** is an enum, which resists reflection, serialization and cloning. The lazy **holder idiom** is thread-safe because the JVM initialises classes atomically; hand-written double-checked locking needs a `volatile` field.\n\n**Builder**, **factory**, **strategy**, **template method**, **decorator**, **proxy** and **observer** appear constantly in Java and Spring code.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-eq-enum-db',
      prompt: 'How should an enum be stored in a database?',
      options: ['By its name', 'By its ordinal', 'As a serialised object', 'By its hash code'],
      answer: 'By its name',
      explanation: 'Reordering the constants would silently corrupt ordinal values.',
      stepId: 'enums',
    },
    {
      id: 'java-eq-enum-singleton',
      prompt: 'Why is a single-element enum the most robust singleton?',
      options: ['The JVM guarantees one instance, even across serialization and reflection', 'Enums are faster', 'Enums can’t have methods', 'Enums are lazily loaded'],
      answer: 'The JVM guarantees one instance, even across serialization and reflection',
      explanation: 'Class-based singletons can be broken by reflection, serialization and cloning.',
      stepId: 'enums',
    },
    {
      id: 'java-eq-hash-missing',
      prompt: 'You override equals but not hashCode. What breaks?',
      options: ['Equal objects land in different buckets, so set.contains returns false and duplicates appear', 'Nothing', 'equals stops working', 'Compilation fails'],
      answer: 'Equal objects land in different buckets, so set.contains returns false and duplicates appear',
      explanation: 'Equal objects must have equal hash codes.',
      stepId: 'equals-hashcode',
    },
    {
      id: 'java-eq-collide',
      prompt: 'Must unequal objects have different hash codes?',
      options: ['No: they may collide', 'Yes, always', 'Only in a HashMap', 'Only for Strings'],
      answer: 'No: they may collide',
      explanation: 'The contract runs one way: equal objects must have equal hash codes.',
      stepId: 'equals-hashcode',
    },
    {
      id: 'java-eq-mutable-key',
      prompt: 'A field used in hashCode changes after the object is put in a HashMap. What happens?',
      options: ['It sits in the wrong bucket and can’t be found', 'The map rehashes it', 'An exception is thrown', 'Nothing'],
      answer: 'It sits in the wrong bucket and can’t be found',
      explanation: 'Use immutable keys.',
      stepId: 'object-contract',
    },
    {
      id: 'java-eq-compare',
      prompt: 'Why not implement compare as a - b?',
      options: ['It overflows for large values; use Integer.compare', 'It’s too slow', 'It returns booleans', 'It isn’t transitive for small values'],
      answer: 'It overflows for large values; use Integer.compare',
      explanation: 'Overflow flips the sign and corrupts the order.',
      stepId: 'object-contract',
    },
    {
      id: 'java-eq-copyof',
      prompt: 'Why does Order’s constructor call List.copyOf(lines)?',
      options: ['So the caller can’t change the order’s lines through the list they passed in', 'To sort the lines', 'To make it thread-local', 'It speeds up iteration'],
      answer: 'So the caller can’t change the order’s lines through the list they passed in',
      explanation: 'A defensive, unmodifiable copy.',
      stepId: 'defensive-copy',
    },
    {
      id: 'java-eq-cloneable',
      prompt: 'Why avoid Cloneable?',
      options: ['clone bypasses constructors, copies shallowly by default and has an awkward signature', 'It’s deprecated and removed', 'It only copies primitives', 'It is not thread-safe'],
      answer: 'clone bypasses constructors, copies shallowly by default and has an awkward signature',
      explanation: 'Prefer a copy constructor or a static copyOf.',
      stepId: 'immutability',
    },
    {
      id: 'java-eq-holder',
      prompt: 'Why is the lazy holder idiom thread-safe?',
      options: ['The JVM initialises classes atomically, on first use', 'It uses synchronized', 'It uses volatile', 'It isn’t'],
      answer: 'The JVM initialises classes atomically, on first use',
      explanation: 'The nested holder class loads only when first accessed.',
      stepId: 'patterns',
    },
  ],
}
