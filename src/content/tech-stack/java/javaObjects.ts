import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 2, sections 2.1–2.6, with Questions from its interview
 * bank, Q16–26 (ADR-0001). Nothing here may contradict them; new facts go back
 * into them.
 */

const timeline = timelineVisual({
  'init-order': {
    title: 'new Child(): what runs',
    ends: ['new Child()', 'ready'],
    events: [
      { id: 'ps', at: 0.04, label: 'Parent static', detail: 'first use only', tone: 'paper' },
      { id: 'cs', at: 0.22, label: 'Child static', detail: 'first use only', tone: 'paper' },
      { id: 'pf', at: 0.42, label: 'Parent fields', tone: 'blue' },
      { id: 'pc', at: 0.6, label: 'Parent ctor', detail: 'calls override?', tone: 'rose' },
      { id: 'cf', at: 0.78, label: 'Child fields', detail: 'set only now', tone: 'violet' },
      { id: 'cc', at: 0.96, label: 'Child ctor', tone: 'green' },
    ],
    caption: 'An override called from the parent constructor runs before the child’s fields are set, and sees null or 0.',
  },
})

const board = boardVisual({
  pillars: {
    title: 'The four pillars',
    items: [
      { id: 'enc', name: 'Encapsulation', detail: 'Private state; reserve(qty) guards the rule', holds: 'EN', tone: 'blue' },
      { id: 'abs', name: 'Abstraction', detail: 'Depend on PaymentGateway, not Stripe', holds: 'AB', tone: 'violet' },
      { id: 'inh', name: 'Inheritance', detail: 'DigitalProduct extends Product', holds: 'IN', tone: 'green' },
      { id: 'poly', name: 'Polymorphism', detail: 'One call, behaviour chosen at runtime', holds: 'PO', tone: 'orange' },
    ],
    caption: 'There is no setStock that lets callers break the stock rule.',
  },
  dispatch: {
    title: 'Overriding rules',
    items: [
      { id: 'sig', name: 'Same name and parameters', detail: 'Return type may be a subtype', tone: 'blue' },
      { id: 'access', name: 'Access may widen', detail: 'Never narrow', tone: 'green' },
      { id: 'checked', name: 'No broader checked exceptions', detail: 'Callers of the parent wouldn’t expect them', tone: 'orange' },
      { id: 'never', name: 'static, private, final', detail: 'Can’t be overridden', tone: 'rose' },
      { id: 'annot', name: 'Always @Override', detail: 'Turns an accidental overload into an error', tone: 'violet' },
    ],
    caption: 'Every rule keeps a subclass usable wherever its parent is expected.',
  },
  solid: {
    title: 'SOLID',
    items: [
      { id: 's', name: 'Single responsibility', detail: 'One reason to change', holds: 'S', tone: 'blue' },
      { id: 'o', name: 'Open/closed', detail: 'Add a DiscountRule, don’t edit an if', holds: 'O', tone: 'green' },
      { id: 'l', name: 'Liskov substitution', detail: 'Square extends Rectangle breaks setWidth', holds: 'L', tone: 'rose' },
      { id: 'i', name: 'Interface segregation', detail: 'Many small interfaces', holds: 'I', tone: 'violet' },
      { id: 'd', name: 'Dependency inversion', detail: 'Abstractions supplied from outside: DI', holds: 'D', tone: 'orange' },
    ],
    caption: 'Dependency inversion is exactly what Spring’s dependency injection does.',
  },
})

const compare = compareVisual({
  'interface-abstract': {
    title: 'Interface or abstract',
    sides: [{ name: 'Interface', holds: 'I', tone: 'blue' }, { name: 'Abstract class', holds: 'A', tone: 'violet' }],
    rows: [
      { id: 'state', label: 'Instance state', values: ['None', 'Fields allowed'] },
      { id: 'ctor', label: 'Constructors', values: ['No', 'Yes'] },
      { id: 'many', label: 'A class can have', values: ['Many', 'One'], win: 0 },
      { id: 'bodies', label: 'Method bodies', values: ['default, static', 'Any mix'] },
      { id: 'for', label: 'Suits', values: ['A contract', 'A family + template'] },
    ],
    caption: 'Java allows multiple inheritance of type through interfaces, but not of classes: the diamond problem.',
  },
})

export const javaObjects: TechnicalTopic = {
  kind: 'technical',
  id: 'java-objects',
  title: 'Modelling with Objects',
  summary: 'Constructors and initialisation order, the four pillars, overriding, interfaces, composition and SOLID.',
  steps: [
    {
      id: 'constructors',
      heading: 'Classes and constructors',
      explanation:
        '`new` allocates an object on the heap, zeroes its fields, then runs a constructor. `this(...)` delegates to another constructor; `super(...)` calls the parent’s. Java 25’s flexible constructor bodies let you validate arguments before that call, provided you don’t touch `this`.\n\nWrite any constructor and the compiler’s default no-argument one disappears.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public class Product {
    private final String sku;
    private final Money price;
    private int stock;

    public Product(String sku, Money price) { this(sku, price, 0); }   // delegate
    public Product(String sku, Money price, int stock) {
        if (stock < 0) throw new IllegalArgumentException("stock");
        this.sku = Objects.requireNonNull(sku);
        this.price = Objects.requireNonNull(price);
        this.stock = stock;
    }
}`,
      },
    },
    {
      id: 'init-order',
      heading: 'Initialisation order',
      explanation:
        'Creating a `Child` runs the parent’s static initialisers, the child’s (both only on first use), then the parent’s field initialisers and constructor, and finally the child’s.\n\nSo if a parent constructor calls a method the child overrides, the override runs **before the child’s fields are set**.',
      callout: { kind: 'watch-out', text: 'Never call overridable methods from a constructor.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'pillars',
      heading: 'The four pillars',
      explanation:
        'Each OOP idea maps to a Java mechanism: **encapsulation** (private state behind methods that protect its rules), **abstraction** (depend on what, not how), **inheritance** (a subtype specialises a supertype) and **polymorphism** (one call, different behaviour at runtime).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'dispatch',
      heading: 'Overriding and overloading',
      explanation:
        'An **override** is picked at runtime from the object’s **actual class**, through a per-class method table: dynamic dispatch. **Overloads** are picked at **compile time** from the arguments’ **declared** types.\n\nSo with `print(Object)` and `print(String)`, a variable declared as `Object` calls `print(Object)`, even when it holds a String.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'interface-abstract',
      heading: 'Interfaces and abstract classes',
      explanation:
        'An **interface** is a contract; since Java 8 it can carry `default` and `static` methods, and since 9 `private` ones, but no instance state. An **abstract class** is partly built: fields, constructors, a fixed algorithm with steps that vary (the **Template Method**).\n\nDefault methods bring back a small diamond. The rules: a class method beats an interface default; a more specific interface beats a general one; otherwise override and pick with `A.super.method()`.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'composition',
      heading: 'Composition over inheritance',
      explanation:
        'Inheritance couples a subclass to its parent’s **implementation**. Extend `HashSet` to count additions by overriding `add` and `addAll`, and it double-counts, because `addAll` calls `add` internally: the **fragile base class** problem.\n\n**Composition** holds a `Set` as a field and forwards to it, depending only on the public contract.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// Fragile: HashSet.addAll calls add, so every element counts twice
class CountingSet<E> extends HashSet<E> {
    int added;
    @Override public boolean add(E e) { added++; return super.add(e); }
    @Override public boolean addAll(Collection<? extends E> c) { added += c.size(); return super.addAll(c); }
}

// Composition: depends only on Set's contract
class CountingSet2<E> {
    private final Set<E> set = new HashSet<>();
    int added;
    boolean add(E e) { added++; return set.add(e); }
}`,
      },
    },
    {
      id: 'solid',
      heading: 'SOLID',
      explanation:
        'Five principles of good object design. **Liskov** is the one interviews probe: a subtype must honour its parent’s contract, and a `Square` that extends `Rectangle` breaks `setWidth`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'nested',
      heading: 'Nested and inner classes',
      explanation:
        'A **static nested** class has no link to an outer instance; builders use it. An **inner** class holds a hidden `Outer.this` reference. Local and anonymous classes live inside methods; lambdas have mostly replaced the anonymous ones.\n\nThat hidden reference keeps the whole outer object alive, so a long-lived inner-class listener can leak it.',
      callout: { kind: 'watch-out', text: 'Make nested classes static unless they really need the outer instance.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `class Order {
    static class Builder { /* no link to an Order */ }

    class LineIterator {          // holds Order.this
        // registered as a long-lived listener, it keeps
        // the whole Order alive: a leak
    }
}`,
      },
    },
  ],
  questions: [
    {
      id: 'java-obj-default-ctor',
      prompt: 'You add a constructor that takes a name. Can callers still write new Product()?',
      options: ['No: the default constructor disappears once you write any', 'Yes, always', 'Only in the same package', 'Only with reflection'],
      answer: 'No: the default constructor disappears once you write any',
      explanation: 'The compiler only adds a no-argument constructor when you write none.',
      stepId: 'constructors',
    },
    {
      id: 'java-obj-ctor-override',
      prompt: 'A parent constructor calls a method the child overrides. What does the override see?',
      options: ['The child’s fields still at null or 0', 'Fully set fields', 'A compile error', 'The parent’s fields only'],
      answer: 'The child’s fields still at null or 0',
      explanation: 'The child’s field initialisers run after the parent constructor.',
      stepId: 'init-order',
    },
    {
      id: 'java-obj-encapsulation',
      prompt: 'Which design best shows encapsulation for stock?',
      options: ['reserve(qty) checks and reduces stock; no setStock', 'A public stock field', 'getStock and setStock', 'A static stock counter'],
      answer: 'reserve(qty) checks and reduces stock; no setStock',
      explanation: 'Expose behaviour that protects the object’s rules.',
      stepId: 'pillars',
    },
    {
      id: 'java-obj-overload',
      prompt: 'Object x = "hi"; print(x) with print(Object) and print(String) defined. Which runs?',
      options: ['print(Object): overloads use the declared type at compile time', 'print(String)', 'Both', 'Ambiguous: compile error'],
      answer: 'print(Object): overloads use the declared type at compile time',
      explanation: 'Overriding is chosen at runtime; overloading at compile time.',
      stepId: 'dispatch',
    },
    {
      id: 'java-obj-checked',
      prompt: 'Can an overriding method declare a new checked exception?',
      options: ['No: callers using the parent type wouldn’t be ready for it', 'Yes, any', 'Only RuntimeException subclasses count', 'Only if annotated @Override'],
      answer: 'No: callers using the parent type wouldn’t be ready for it',
      explanation: 'It may throw fewer or narrower checked exceptions.',
      stepId: 'dispatch',
    },
    {
      id: 'java-obj-multiple',
      prompt: 'Why does Java forbid extending two classes?',
      options: ['Two parents could supply state or bodies with the same name: the diamond problem', 'The JVM can’t store two parents', 'It would be too slow', 'It doesn’t: use a comma'],
      answer: 'Two parents could supply state or bodies with the same name: the diamond problem',
      explanation: 'Multiple inheritance of type is allowed through interfaces.',
      stepId: 'interface-abstract',
    },
    {
      id: 'java-obj-fragile',
      prompt: 'A HashSet subclass counting adds double-counts addAll. Why?',
      options: ['HashSet.addAll calls add internally: the fragile base class problem', 'addAll is broken', 'HashSet is final', 'Counting isn’t thread-safe'],
      answer: 'HashSet.addAll calls add internally: the fragile base class problem',
      explanation: 'Composition depends only on the public contract.',
      stepId: 'composition',
    },
    {
      id: 'java-obj-liskov',
      prompt: 'Why does Square extends Rectangle break Liskov substitution?',
      options: ['setWidth on a Square must also change its height, breaking Rectangle’s contract', 'Squares have no width', 'It doesn’t', 'Rectangle is final'],
      answer: 'setWidth on a Square must also change its height, breaking Rectangle’s contract',
      explanation: 'A subtype must honour its parent’s contract.',
      stepId: 'solid',
    },
    {
      id: 'java-obj-inner-leak',
      prompt: 'Why can a non-static inner class cause a memory leak?',
      options: ['It holds a hidden reference to its outer object', 'It is stored in Metaspace', 'It can’t be garbage-collected', 'It copies the outer object'],
      answer: 'It holds a hidden reference to its outer object',
      explanation: 'A long-lived inner-class listener keeps the whole outer object alive.',
      stepId: 'nested',
    },
  ],
}
