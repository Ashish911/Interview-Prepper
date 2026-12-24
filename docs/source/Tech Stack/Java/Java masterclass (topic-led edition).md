# Java masterclass (topic-led edition)

Dec 19, 2026 · @Ashish Dongol

Source Document for the Java Module (Tech Stack → Java). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Each part has a Topic of its own, in order, except the long ones, which split at section boundaries: Part 2 into 2.1–2.6 and 2.7–2.10, Part 3 into 3.1–3.2, 3.3–3.10 and 3.11, Part 6 into 6.1–6.4 with 6.9 and the rest, and Part 7 into 7.1–7.3 with 7.9 and 7.4–7.8. Its companion, `Java interview questions (150).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

This is a course on Java itself. It follows the language and the platform in the order you would learn them, from how a program runs down to how the JVM manages memory and threads. Each chapter explains how a feature works and how it is implemented, then shows it in realistic code.

At the end of each chapter, a **Connects to** line lists the questions in [Java interview questions (150)](https://claude.ai/artifact/WmJu9SRdg9YECF8gHs6eS2) that the chapter prepares you for. The **Question finder** at the bottom works the other way: start from a question number and it points to the chapter.

The course targets Java 21 and Java 25, the current long-term-support releases. Read a part, write the code yourself, and only then try the questions.

## Part 1 — How Java runs

### 1.1 The journey of a Java program

Java splits running code into two stages. First, **`javac` compiles** your `.java` source into **bytecode**: a compact instruction set for an imaginary stack-based machine, stored in `.class` files. Second, a **Java Virtual Machine** reads that bytecode and runs it on the real hardware. Because only the second stage depends on the operating system and CPU, the same `.class` files run anywhere a JVM exists.

You can see the bytecode for yourself:

```java
public class Greeter {
    static int add(int a, int b) { return a + b; }
}
```

```text
$ javac Greeter.java && javap -c Greeter
  static int add(int, int);
    Code:
       0: iload_0        // push local variable 0 (a) onto the operand stack
       1: iload_1        // push b
       2: iadd           // pop two ints, push their sum
       3: ireturn        // return the int on top of the stack
```

When you run `java Greeter`, the JVM goes through these steps:

1. **Load:** a class loader finds `Greeter.class` and reads its bytes.
2. **Link:** the bytecode **verifier** checks the code is safe (no stack overflows in the instruction stream, no jumping into the middle of an instruction, correct types). Static fields get default values, and symbolic references are resolved as they are needed.
3. **Initialise:** static initialisers and `static {}` blocks run, once, in source order.
4. **Execute:** the **interpreter** runs the bytecode instruction by instruction while counting how often each method and loop runs.
5. **Compile hot code:** once a method is “hot”, the **JIT compiler** turns it into native machine code. First C1 compiles it quickly, then C2 optimises it heavily using the profile collected so far.

The toolkit around this has three names. The **JVM** is the engine. The **JRE** was the JVM plus the standard library, packaged to run programs, and has not shipped separately since Java 11. The **JDK** is the full kit for developers: the runtime plus `javac`, `jar`, `jshell`, `jcmd`, `jstack`, `jlink` and more.

**Connects to:** Q1, Q2, Q3, Q126

### 1.2 Programs, packages and visibility

A program starts at a `main` method. The traditional form is `public static void main(String[] args)`. It is `public` so the launcher can call it from outside the class, `static` because no object exists yet, and `void` because the exit code comes from `System.exit`. You can overload `main` freely, but the launcher only looks for this signature. Java 25 finalised **compact source files and instance main methods**, so a learner’s program can now be just `void main() { IO.println("Hello"); }`.

Code is grouped into **packages**, which map to folders (`com.acme.orders` lives in `com/acme/orders/`). Packages are the unit of visibility:

| Modifier | Visible to |
| --- | --- |
| `private` | The same class only |
| none (package-private) | Classes in the same package |
| `protected` | The same package, plus subclasses anywhere |
| `public` | Everyone |

A good default is to make fields `private` and classes package-private, then open up only what other packages truly need. A smaller public surface is easier to change later.

**Connects to:** Q4, Q5

### 1.3 The type system: primitives and references

Java has two kinds of values.

**Primitives** hold the value directly: `byte` (8-bit), `short` (16), `int` (32), `long` (64), `float` (32-bit IEEE 754), `double` (64-bit), `char` (an unsigned 16-bit UTF-16 code unit) and `boolean`. Fields get defaults (`0`, `false`, `'\u0000'`), but local variables must be assigned before use, and the compiler enforces it.

**References** point to objects on the heap. Their default is `null`.

**Conversions.** Widening (`int` to `long`, `int` to `double`) is automatic. Narrowing needs a cast and **keeps only the low-order bits**, which is how `(byte) 200` becomes `-56`: 200 is `1100_1000` in binary, and as a signed byte the top bit means negative.

**Overflow wraps silently.** `Integer.MAX_VALUE + 1` is `Integer.MIN_VALUE`. A subtle version of this bug is `long total = a * b;` where `a` and `b` are `int`: the multiplication overflows **before** the result is widened to `long`. Write `(long) a * b`, or use `Math.multiplyExact` to get an exception instead of a wrong number.

**Floating point is binary.** Most decimal fractions, such as 0.1, have no exact binary representation, so `0.1 + 0.2` is `0.30000000000000004`. That is fine for physics, and wrong for money. Use `BigDecimal` created from a `String` (`new BigDecimal("19.99")`) with an explicit rounding mode, or store amounts as `long` cents. Compare `BigDecimal` values with `compareTo`, because `equals` also compares scale, so `2.0` and `2.00` are not “equal”.

**Connects to:** Q6, Q7, Q12, Q15

### 1.4 Variables, static members and `final`

An **instance field** belongs to each object. A **static field** belongs to the class and is shared by every instance. A **static method** is called on the class, has no `this`, and so cannot touch instance state directly. A **static block** runs once, when the class is initialised.

Because static methods are not tied to an object, the compiler binds them by the **declared type**, not the runtime type. A subclass that declares a static method with the same signature does not override the parent’s; it **hides** it. `Parent p = new Child(); p.staticMethod()` calls the parent version.

`final` means “assigned once”. On a variable, the reference can’t change, although the object it points to still can. On a method, it can’t be overridden. On a class, it can’t be extended (`String` is final). Don’t confuse it with `finally` (the block after `try`) or `finalize()` (a deprecated garbage-collection callback, replaced by try-with-resources and `Cleaner`).

**Connects to:** Q9, Q10, Q11

### 1.5 Methods and how arguments are passed

Java passes **everything by value**. For an object argument, the value that gets copied is the **reference**. So a method can change the object the caller passed (both copies point to the same object), but it cannot make the caller’s variable point to a different object.

```java
void rename(Customer c)  { c.setName("Bob"); }        // the caller sees "Bob": same object
void replace(Customer c) { c = new Customer("Eve"); } // the caller sees no change: only the local copy moved
```

Remember this model; it explains many later behaviours, from defensive copying (Part 2) to why lambdas capture values (Part 5).

A few operator rules come up again and again: `==` on objects compares **references**, not contents; `&&` and `||` short-circuit, while `&` and `|` evaluate both sides; integer division truncates toward zero; and `%` takes the sign of the left operand.

**Connects to:** Q8

### 1.6 Control flow and the modern switch

The classic `switch` statement falls through from one `case` to the next unless you `break`, a long-standing source of bugs. **Switch expressions** (Java 14) fix this: arrow labels never fall through, several labels can share a case, the whole switch produces a value, and the compiler insists the cases are exhaustive.

```java
int shippingDays = switch (region) {
    case VIC, NSW, ACT -> 2;
    case QLD, SA -> 3;
    case WA, NT, TAS -> { int base = 5; yield remote ? base + 2 : base; }
};
```

Since Java 21, `switch` works on **any type** through pattern matching, which Part 8 covers.

**Connects to:** Q13

### 1.7 Arrays

An array is an object with a fixed length and elements stored next to each other in memory, which makes index access very fast. New arrays are filled with default values. Arrays are **covariant**: a `String[]` can be assigned to an `Object[]` variable. That sounds convenient, but it lets you try to store an `Integer` into what is really a `String[]`, which fails only at runtime with `ArrayStoreException`. Generic collections avoid this problem (Part 3).

`Arrays.asList` is a common trap. It returns a **fixed-size view** backed by the array: `set` works and writes through to the array, but `add` and `remove` throw `UnsupportedOperationException`. And because generics can’t hold primitives, `Arrays.asList(new int[]{1, 2})` gives a list containing **one** element, the `int[]` itself.

**Connects to:** Q14

## Part 2 — Modelling with objects

This part builds a small shop domain (money, products, orders, payments) to show how Java’s object model fits together.

### 2.1 Classes, constructors and initialisation

A class is a template; `new` allocates an object on the heap, zeroes its fields, then runs a constructor. Constructors can delegate: `this(...)` calls another constructor in the same class, and `super(...)` calls the parent’s. Traditionally that call had to be the first statement. Java 25 relaxed this (flexible constructor bodies), so you can validate arguments first, provided the code doesn’t touch `this`.

```java
public class Product {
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
}
```

If you write no constructor, the compiler adds a no-argument one; write any constructor and that default disappears. A **private** constructor is legal and common: singletons, utility classes and static factory methods (`Money.of("9.99", "AUD")`) all use it.

**Initialisation order** matters when classes inherit. Creating a `Child` runs, in order: the parent’s static initialisers, the child’s static initialisers (both only on first use of each class), then the parent’s instance field initialisers and constructor, and finally the child’s. One consequence surprises people: if a parent constructor calls a method that the child overrides, the override runs **before the child’s fields are set**, and sees `null` or `0`. So never call overridable methods from a constructor.

**Connects to:** Q21, Q22

### 2.2 Encapsulation and the four pillars

Object-oriented design rests on four ideas, and each maps to a Java mechanism:

- **Encapsulation:** keep state `private` and expose behaviour that protects the object’s rules. `Product.reserve(qty)` checks stock and reduces it; there is no `setStock` that lets callers break the rule.
- **Abstraction:** callers depend on *what* something does, not *how*. A `PaymentGateway` interface with `charge(...)` hides whether Stripe or PayPal is behind it.
- **Inheritance:** a subtype reuses and specialises a supertype. `DigitalProduct extends Product`.
- **Polymorphism:** one call, different behaviour at runtime. `for (Product p : cart) total = total.plus(p.shippingCost());`, where each product type computes shipping its own way.

**Connects to:** Q16

### 2.3 Inheritance, overriding and dynamic dispatch

When a subclass declares a method with the same signature as a parent method, it **overrides** it. At runtime the JVM picks the implementation from the object’s **actual class**, using a per-class method table (the vtable). That is dynamic dispatch, and it is how polymorphism works.

**Overloading** is different: several methods with the same name but different parameter lists. The compiler chooses among overloads using the arguments’ **declared** types, at compile time. So with `print(Object)` and `print(String)`, calling `print(x)` where `x` is declared as `Object` picks `print(Object)`, even if `x` holds a String.

The overriding rules all exist to keep a subclass usable wherever its parent is expected:

- same name and parameter types; the return type may be a **subtype** (covariant return);
- access can stay the same or widen, never narrow;
- no new or broader **checked** exceptions (callers using the parent type wouldn’t be ready for them);
- `static`, `private` and `final` methods cannot be overridden.

Always write `@Override`. It turns an accidental overload, such as `equals(Product p)` instead of `equals(Object o)`, into a compile error.

**Connects to:** Q17, Q18

### 2.4 Interfaces and abstract classes

An **interface** defines a contract: what a type can do. Since Java 8 it can also carry `default` methods (implementations that classes inherit), `static` helpers and, since Java 9, `private` methods. It cannot hold instance state. A class can implement many interfaces.

An **abstract class** is a partially built class. It can have fields, constructors and any mix of implemented and abstract methods, but a class can extend only one. It suits a family of related classes sharing state and a common algorithm, the Template Method pattern:

```java
public abstract class PaymentProcessor {
    public final Receipt pay(Order o) {          // the fixed algorithm
        validate(o);
        Receipt r = doCharge(o);                 // the step that varies
        audit(r);
        return r;
    }
    protected abstract Receipt doCharge(Order o);
    private void validate(Order o) { ... }
    private void audit(Receipt r) { ... }
}
```

Java refuses **multiple inheritance of classes** because two parents could both supply state or method bodies with the same name, and the child would be ambiguous (the diamond problem). It allows multiple inheritance of **type** through interfaces. Default methods reintroduce a small version of the diamond, and Java resolves it with three rules: a method from a class beats an interface default; a more specific interface beats a more general one; otherwise the class must override and can pick one explicitly with `A.super.method()`.

**Connects to:** Q19, Q20, Q23

### 2.5 Composition over inheritance, and SOLID

Inheritance couples a subclass to its parent’s **implementation**, not just its interface. The classic demonstration extends `HashSet` to count added elements by overriding both `add` and `addAll`. It double-counts, because `HashSet.addAll` happens to call `add` internally. A detail of the parent broke the child; this is the **fragile base class** problem.

**Composition** avoids it: hold a `Set` as a field and forward calls to it. You depend only on the public contract, and you can swap implementations. Use inheritance for a genuine “is-a” relationship within code you control; prefer composition elsewhere.

The **SOLID** principles summarise good object design:

- **Single responsibility:** a class has one reason to change. `OrderService` coordinates orders; `InvoicePdfRenderer` renders invoices.
- **Open/closed:** add behaviour by adding code, not editing it. A new `DiscountRule` implementation, rather than another branch in a big `if`.
- **Liskov substitution:** a subtype must honour its parent’s contract. A `Square` that extends `Rectangle` breaks `setWidth`, so it fails this test.
- **Interface segregation:** many small interfaces beat one large one. Clients shouldn’t depend on methods they don’t use.
- **Dependency inversion:** depend on abstractions, and have them supplied from outside. This is exactly what dependency injection in Spring does.

**Connects to:** Q24, Q25

### 2.6 Nested and inner classes

A class can live inside another. A **static nested class** is just a class scoped inside its outer class, with no link to an outer instance; builders and map entries use this. An **inner class** (non-static) holds a hidden reference to its enclosing object, `Outer.this`, which is useful for iterators that need the outer object’s state. **Local** classes live inside a method, and **anonymous** classes are declared and instantiated in one expression; lambdas have mostly replaced them.

That hidden reference is a memory hazard: an inner-class object keeps its whole outer object alive. If you register one as a long-lived listener or put it in a cache, the outer object can never be garbage-collected. Make nested classes `static` unless they genuinely need the outer instance.

**Connects to:** Q26

### 2.7 Enums

An `enum` is a class with a fixed set of instances, created once when the class is initialised. Enums can have fields, constructors, methods, and even constant-specific behaviour, and they are type-safe, comparable with `==`, and usable in `switch`:

```java
public enum OrderStatus {
    PENDING { boolean canCancel() { return true; } },
    PAID    { boolean canCancel() { return true; } },
    SHIPPED { boolean canCancel() { return false; } };
    abstract boolean canCancel();
}
```

The JVM guarantees one instance per constant, even across serialization and reflection. That makes a single-element enum the most robust way to write a singleton (2.10). For sets and maps keyed by enum constants, `EnumSet` and `EnumMap` are backed by bit vectors and arrays and are very fast. When storing enums in a database, persist the **name**, not the ordinal: reordering the constants would otherwise silently corrupt data.

**Connects to:** Q27, Q63

### 2.8 The Object contract: equality, hashing and ordering

Every class inherits from `java.lang.Object`, which provides `equals`, `hashCode`, `toString`, `getClass`, the protected `clone`, the deprecated `finalize`, and the monitor methods `wait`, `notify` and `notifyAll` used for thread coordination (Part 6).

By default, `equals` means “same object”. For value-like classes such as `Money`, you override it to compare state, and then you **must** override `hashCode` too. The contract is: equal objects must have equal hash codes (unequal objects may collide). Hash-based collections first jump to a bucket using `hashCode`, then compare with `equals`. Override only `equals`, and two equal `Money` objects land in different buckets: `set.contains` returns false and duplicates appear.

```java
public final class Money {
    private final BigDecimal amount; private final String currency;
    @Override public boolean equals(Object o) {
        return o instanceof Money m && amount.compareTo(m.amount) == 0 && currency.equals(m.currency);
    }
    @Override public int hashCode() { return Objects.hash(amount.stripTrailingZeros(), currency); }
}
```

Two further traps. **Mutable keys:** if a field used in `hashCode` changes after the object goes into a `HashMap`, it sits in the wrong bucket and can’t be found again. **Inheritance:** if `ColorPoint extends Point` adds a field to `equals`, then `point.equals(colorPoint)` can be true while `colorPoint.equals(point)` is false, which breaks symmetry. Either make value classes `final` (or use records, Part 8), or compare with `getClass()`.

**Ordering** is a separate contract. `Comparable` gives a class its *natural* order through `compareTo`. A `Comparator` defines any number of external orders and composes nicely:

```java
orders.sort(Comparator.comparing(Order::status)
        .thenComparing(Order::total, Comparator.reverseOrder()));
```

Never implement `compare` as `a - b`, which overflows; use `Integer.compare(a, b)`.

**Connects to:** Q38, Q39, Q40, Q41, Q45

### 2.9 Immutability and copying

An **immutable** object never changes after construction. To build one: make the class `final`, all fields `private final`, provide no setters (return new objects instead, `withPrice(...)`), and **copy mutable inputs and outputs** so callers can’t modify your state through a shared reference:

```java
public final class Order {
    private final List<OrderLine> lines;
    public Order(List<OrderLine> lines) { this.lines = List.copyOf(lines); }   // defensive copy, unmodifiable
    public List<OrderLine> lines() { return lines; }
}
```

Immutable objects are automatically thread-safe, make safe map keys, can be cached and shared freely, and are simpler to reason about. `String`, `Integer`, `BigDecimal`, `LocalDate` and records with immutable components are all examples.

When you do need a copy of a mutable object, remember the difference between a **shallow** copy (a new outer object sharing the same inner objects) and a **deep** copy (the whole graph duplicated). Avoid `Cloneable`: `clone()` bypasses constructors, does a shallow copy by default, and has an awkward protected signature. A copy constructor or a static `copyOf` method is clearer.

**Connects to:** Q30, Q42

### 2.10 Design patterns you will actually use

Patterns are named solutions to recurring design problems. These appear constantly in Java and Spring code:

- **Singleton:** exactly one instance. The safest form is an enum. The lazy *holder idiom* (a private static nested class holding the instance) is thread-safe because the JVM initialises classes atomically. Hand-written double-checked locking needs a `volatile` field. Class-based singletons can be broken by reflection, serialization and cloning; an enum resists all three. In Spring you rarely write one, because beans are singletons by default.
- **Builder:** constructs objects with many optional parts, giving readable code and immutable results: `Order.builder().customer(c).express(true).build()`. Lombok’s `@Builder` generates one.
- **Factory:** decides *which* class to instantiate (`PaymentGateways.forCountry("AU")`).
- **Strategy:** swaps an algorithm behind an interface at runtime (`ShippingCalculator` with standard and express strategies). In Spring, injecting a `Map<String, Strategy>` gives you every implementation keyed by bean name, with no `switch`.
- **Template method:** a fixed algorithm with overridable steps (2.4; Spring’s `JdbcTemplate`).
- **Decorator:** wraps an object to add behaviour (`BufferedReader` around `FileReader`).
- **Proxy:** stands in for an object to add behaviour around calls. Spring’s `@Transactional` works this way.
- **Observer:** publishers notify subscribers (listeners; Spring application events).

**Connects to:** Q27, Q28, Q29

## Part 3 — Working with data

### 3.1 Strings

A `String` is an immutable sequence of characters. Since Java 9 it stores its characters in a `byte[]` with a flag: one byte per character when every character fits in Latin-1, two bytes (UTF-16) otherwise. This *compact strings* design roughly halves memory for typical text.

**Immutability is deliberate.** It lets the JVM share one instance between many references (the string pool, below). It makes strings safe to pass around as file paths, class names, URLs and credentials, because nobody can change the value after it has been checked. It allows the hash code to be computed once and cached, which makes strings fast `HashMap` keys. And it makes strings thread-safe for free.

**The string pool.** String **literals** are interned: every occurrence of `"java"` in your code refers to one pooled object on the heap. `new String("java")` deliberately creates a separate object, so it creates up to two objects in total (the pooled literal, if it isn’t already there, plus the new one). This is why `==` is the wrong way to compare strings: it compares references, and two strings with the same text may or may not be the same object. Always use `equals`. Constant expressions are joined at compile time, so `"ja" + "va" == "java"` is true, but the same thing built from a variable is not.

**Building strings.** Because each change creates a new `String`, repeated `+=` in a loop copies the whole string every time, which is O(n²). A single expression like `a + ":" + b` is fine: since Java 9 the compiler emits an `invokedynamic` call to `StringConcatFactory`, which sizes the result once. For loops, use `StringBuilder` (fast, not thread-safe), or `String.join` and `Collectors.joining`. `StringBuffer` is the old synchronised version and is rarely the right choice.

**The modern API** saves a lot of hand-written helpers: `isBlank()`, `strip()` (Unicode-aware, unlike `trim()`, which removes only characters up to U+0020, the space), `repeat(n)`, `lines()`, `formatted(...)`, and **text blocks** (`"""`) for multi-line literals such as JSON or SQL.

**Security note.** A password held in a `String` stays in memory until garbage collection and might appear in a heap dump. APIs such as `Console.readPassword()` return a `char[]` so you can wipe it with `Arrays.fill` straight after use.

**Connects to:** Q31, Q32, Q33, Q34, Q35, Q43, Q44

### 3.2 Wrapper classes and boxing

Generics and collections work only with objects, so each primitive has a wrapper class: `Integer`, `Long`, `Double`, `Character`, `Boolean`, and so on. The compiler converts between them automatically. **Autoboxing** turns `5` into `Integer.valueOf(5)`, and **unboxing** turns an `Integer` back into `int` with `intValue()`.

Two behaviours catch people out:

- **Unboxing `null` throws `NullPointerException`.** `int qty = stockMap.get("apple");` fails if the key is missing. Use `getOrDefault`, or keep the value as an `Integer` and check it.
- **The Integer cache.** `Integer.valueOf` returns cached objects for −128 to 127, so `Integer a = 127, b = 127; a == b` is true, while the same code with 128 gives false. The fix is the same as for strings: compare wrapper objects with `equals`.

Boxing also costs an allocation, which matters in hot loops; primitive streams (`IntStream`) and arrays avoid it. And watch overloads: `list.remove(1)` removes the element at **index** 1, while `list.remove(Integer.valueOf(1))` removes the **value** 1.

**Connects to:** Q36, Q37

### 3.3 A tour of the Collections framework

The framework is a set of interfaces with several implementations each, so you program against the interface and choose the implementation for its performance profile.

- `Collection`, the root for groups of elements, splits into:
  - `List`: ordered, indexed, duplicates allowed (`ArrayList`, `LinkedList`);
  - `Set`: no duplicates (`HashSet`, `LinkedHashSet`, `TreeSet`, `EnumSet`);
  - `Queue` and `Deque`: processing order (`ArrayDeque`, `PriorityQueue`).
- `Map`, a separate hierarchy for key–value pairs (`HashMap`, `LinkedHashMap`, `TreeMap`, `EnumMap`, and the concurrent maps in Part 6).
- Java 21 added **sequenced collections**, so ordered types share `getFirst()`, `getLast()`, `addFirst()` and `reversed()`.

`Collections` (plural) is a different thing: a utility class of static helpers such as `sort`, `unmodifiableList`, `synchronizedMap` and `frequency`.

**Connects to:** Q46

### 3.4 Lists: ArrayList and LinkedList

An **`ArrayList`** wraps an array. Reading by index is O(1). Adding at the end is O(1) *amortised*: when the array is full, it allocates a new one **1.5 times** the size and copies everything across. The first `add` on a default-constructed list allocates room for 10. Inserting or removing in the middle shifts the following elements, which is O(n), but `System.arraycopy` is so fast that this is cheap in practice for typical sizes. If you know the final size, pass it to the constructor to skip the repeated growth.

A **`LinkedList`** is a chain of nodes, each holding the element plus pointers to the next and previous nodes. Adding or removing at the ends is O(1), but reaching index *i* means walking the chain, which is O(n). Every element also costs a separate node object, and following pointers around memory is slow for modern CPU caches.

The practical conclusion: **use `ArrayList` almost always**, and `ArrayDeque` (3.7) when you need a queue or stack.

**Connects to:** Q47, Q48

### 3.5 How HashMap works

`HashMap` is the most important data structure to understand in depth. Internally it is an array of **buckets**. Each bucket holds a short linked list of nodes (hash, key, value, next) or, when crowded, a red-black tree.

**Storing an entry with `put(key, value)`:**

1. Compute `key.hashCode()`, then **spread** it: `h ^ (h >>> 16)` mixes the high bits into the low bits, because only the low bits choose the bucket. A `null` key is allowed and always goes to bucket 0.
2. Pick the bucket with `(table.length - 1) & hash`. Because the table length is always a **power of two**, this bit mask does the same job as `hash % length`, only faster.
3. Walk that bucket. If a node has an equal hash **and** `equals` returns true, replace its value. Otherwise append a new node.
4. If the bucket now has **8** or more nodes and the table has at least **64** buckets, convert the bucket into a red-black tree. (With a smaller table, it resizes instead.) A tree shrinks back to a list at 6 nodes.
5. If the number of entries now exceeds capacity × **load factor**, resize.

`get(key)` repeats steps 1 to 3, comparing the hash first and calling `equals` only on a hash match.

**Resizing.** The defaults are capacity 16 and load factor 0.75, so the first resize happens when the 13th entry arrives. A resize doubles the array. Because the size is a power of two, each existing node either stays at its index or moves to *index + old capacity*, decided by a single bit of its hash, so nothing needs re-hashing. The 0.75 load factor balances memory (empty buckets) against collisions (long chains). If you know you’ll store N entries, create the map with `HashMap.newHashMap(N)` to avoid resizing.

**Why tree buckets exist.** Before Java 8, a bucket was always a list, so a poor `hashCode`, or an attacker sending keys that deliberately collide, made lookups O(n). Tree buckets cap the worst case at O(log n).

**What HashMap is not:** thread-safe. Concurrent writes can lose entries or corrupt the structure. Part 6 covers `ConcurrentHashMap`.

`HashSet` is simply a `HashMap` whose keys are the set’s elements and whose values are a shared placeholder object. Everything above, including the dependence on correct `equals` and `hashCode`, applies to sets too.

**Connects to:** Q49, Q50, Q51, Q54

### 3.6 Ordered and specialised maps and sets

- **`LinkedHashMap`** adds a doubly linked list through its entries, so iteration follows **insertion order**, or **access order** if you ask for it. Access order plus the `removeEldestEntry` hook gives you an LRU cache in a few lines:

```java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }   // true = access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > max; }
}
```

- **`TreeMap`** and **`TreeSet`** are red-black trees: self-balancing binary search trees with O(log n) operations and keys always sorted. They add navigation methods (`floorKey`, `ceilingKey`, `headMap`, `subMap`), which are ideal for ranges such as “all bookings between two dates”. They decide equality with `compareTo` or the comparator, **not** `equals`, so a comparator that treats two different objects as equal will silently drop one. They reject `null` keys under natural ordering.
- **`EnumMap`** and **`EnumSet`**: array and bit-vector implementations for enum keys. Extremely fast.
- **`WeakHashMap`**: entries disappear once the key is no longer strongly referenced elsewhere. Used for metadata caches that shouldn’t keep objects alive.
- **`IdentityHashMap`**: compares keys with `==` rather than `equals`. Used by serializers and graph-walking code that tracks particular object instances.
- Null handling differs: `HashMap` allows one null key, `TreeMap` doesn’t under natural ordering, and `ConcurrentHashMap` allows no nulls at all (Part 6 explains why).

**Connects to:** Q55, Q56, Q62, Q63

### 3.7 Queues and deques

**`ArrayDeque`** is a growable circular array that works as both a stack (`push`, `pop`, `peek`) and a queue (`offer`, `poll`). It is faster than `LinkedList` and far better than the legacy `Stack` class, which extends `Vector`, synchronises every method, and exposes index operations a stack shouldn’t have.

**`PriorityQueue`** is a binary **min-heap** stored in an array: `offer` and `poll` are O(log n), and `peek` returns the smallest element in O(1). Iterating over it does *not* give sorted order. A classic use is finding the K largest items from a large input by keeping a min-heap of size K: each new item goes in, and when the heap grows past K, the smallest is removed. That costs O(n log k) instead of sorting everything. For a max-heap, pass `Comparator.reverseOrder()`.

**Connects to:** Q60, Q61

### 3.8 Iterating and modifying safely

Most collections track a modification count. Their iterators are **fail-fast**: if the collection is structurally changed by anything other than the iterator itself, the next call to `next()` throws `ConcurrentModificationException`. This is a bug detector, not a concurrency mechanism; it happens with a single thread too, most often when removing inside a for-each loop.

The correct ways to remove while iterating:

```java
orders.removeIf(o -> o.status() == CANCELLED);                     // clearest
for (Iterator<Order> it = orders.iterator(); it.hasNext(); )
    if (it.next().status() == CANCELLED) it.remove();               // the iterator's own remove
List<Order> active = orders.stream().filter(o -> o.status() != CANCELLED).toList();   // build a new list
```

Concurrent collections (Part 6) use **weakly consistent** (sometimes called fail-safe) iterators that never throw, either by iterating a snapshot or by tolerating concurrent changes.

**Connects to:** Q57, Q58

### 3.9 Unmodifiable and immutable collections

Three similar-looking options behave quite differently:

- **`List.of(...)`** creates a truly **immutable** list. Every modification throws, and `null` elements are rejected. `List.copyOf(other)` does the same from an existing collection, and `Stream.toList()` returns an unmodifiable list too.
- **`Arrays.asList(...)`** gives a **fixed-size view** of an array: `set` works and writes into the array, but `add` and `remove` throw.
- **`Collections.unmodifiableList(list)`** gives a **read-only view** of another list. You can’t change it through the view, but if someone changes the underlying list, the view shows the change.

For defensive copies (Part 2.9), `List.copyOf` is usually what you want.

**Connects to:** Q59

### 3.10 Choosing a collection

Ask what you need to do most often, then pick the structure that makes that cheap:

| Need | Choose |
| --- | --- |
| Ordered list, access by index | `ArrayList` |
| No duplicates, fast membership checks | `HashSet` |
| No duplicates, keep insertion order | `LinkedHashSet` |
| Sorted, or range queries | `TreeSet` / `TreeMap` |
| Look up by key | `HashMap` |
| Count occurrences | `HashMap` with `merge(word, 1, Integer::sum)` |
| Stack or FIFO queue in one thread | `ArrayDeque` |
| Always take the smallest or largest next | `PriorityQueue` |
| Cache with eviction | `LinkedHashMap` in access order, or the Caffeine library |
| Keys are enum constants | `EnumMap` / `EnumSet` |
| Shared between threads | the concurrent collections in Part 6 |

**Connects to:** Q65

### 3.11 Generics

**Why they exist.** Before Java 5, collections held plain `Object`s. Every read needed a cast, and a wrong type was only discovered at runtime as a `ClassCastException`, often far from the mistake. Generics let the compiler check types instead, and remove the casts.

**Generic types and methods.** A class declares type parameters (`class Box<T>`); a method declares its own before the return type (`static <T> List<T> repeat(T item, int n)`). **Bounds** restrict them: `<T extends Comparable<? super T>> T max(List<? extends T> list)` accepts any list of mutually comparable elements. That is the JDK’s own signature for `Collections.max`.

**Variance and wildcards.** Generic types are **invariant**: a `List<Integer>` is *not* a `List<Number>`. If it were, you could add a `Double` to a list of integers through the `List<Number>` reference. (Arrays are covariant, which is why they fail at runtime instead; see 1.7.) Wildcards restore flexibility, and the rule of thumb is **PECS: Producer `extends`, Consumer `super`**:

- `List<? extends Number>` **produces** values: you can read `Number`s from it, but not add (it might really be a `List<Double>`).
- `List<? super Integer>` **consumes** values: you can add `Integer`s, but reads give only `Object`.
- `Collections.copy(List<? super T> dest, List<? extends T> src)` shows both at once.

`List<?>` means “a list of some specific but unknown type”: readable as `Object`, not writable. A **raw** `List` switches generic checking off entirely and exists only for compatibility with pre-2004 code.

**Type erasure.** Generics exist only at compile time. The compiler checks the types, inserts casts, then **erases** type parameters to their bounds, so `List<String>` and `List<Integer>` are the same `ArrayList` class at runtime. This kept old and new bytecode compatible, at a price:

- you can’t write `new T()`, `new T[10]` or `obj instanceof List<String>` (pass a `Class<T>` or `Supplier<T>` instead);
- primitives can’t be type arguments (`List<int>`);
- two overloads that differ only in type arguments, `print(List<String>)` and `print(List<Integer>)`, clash, because both erase to `print(List)`;
- the compiler sometimes generates synthetic **bridge methods**. When `Name implements Comparable<Name>` defines `compareTo(Name)`, the compiler adds `compareTo(Object)`, which casts and delegates, so polymorphic calls through `Comparable` still work.

Type information written in **declarations** does survive in the class file, which is how Jackson’s `TypeReference<List<User>>` and Spring’s `ParameterizedTypeReference` recover it.

**Heap pollution** happens when a variable of a parameterised type points at something of the wrong type, usually through raw types or unchecked casts; the failure then appears somewhere unrelated. Generic varargs (`T... items`) can cause it, so the compiler warns. `@SafeVarargs` tells it that your method doesn’t store or expose the array.

**Connects to:** Q66, Q67, Q68, Q69, Q70, Q71, Q72, Q73, Q74, Q75

## Part 4 — Handling failure

### 4.1 The exception model

When something goes wrong, Java creates a `Throwable` object holding a message, an optional **cause** and a stack trace, and unwinds the call stack until a matching `catch` is found. If none is found, the thread dies and the error is printed.

The hierarchy has two branches:

- **`Error`**: problems in the JVM or environment that application code usually cannot recover from: `OutOfMemoryError`, `StackOverflowError`, `NoClassDefFoundError`. Don’t catch these, except perhaps to log at the very top of a thread.
- **`Exception`**: problems a program might handle. Its subclass `RuntimeException` and everything below it are **unchecked**; every other `Exception` is **checked**.

Two errors are worth knowing well. A **`StackOverflowError`** means a thread’s stack is full, nearly always from recursion that never stops (a missing base case, or two `toString` methods that call each other across a bidirectional relationship). An **`OutOfMemoryError`** means a memory area is exhausted: the heap, Metaspace, direct buffers, or the OS’s thread limit. Its message says which; Part 7 covers how to diagnose it.

Since Java 14, a `NullPointerException` message names exactly what was null: `Cannot invoke "String.length()" because "user.name" is null`.

**Connects to:** Q76, Q84

### 4.2 Checked vs unchecked exceptions

For a **checked** exception, the compiler forces the caller to catch it or declare it with `throws`. The intent is to make recoverable conditions impossible to ignore: a missing file, a network failure. **Unchecked** exceptions signal programming errors or broken preconditions (`IllegalArgumentException`, `IllegalStateException`, `NullPointerException`), and the compiler leaves them alone.

In practice, modern Java and especially Spring lean towards unchecked exceptions. Checked exceptions don’t fit lambdas and streams, they force every layer to mention exceptions it can’t handle, and they leak implementation details. (Spring converts JDBC’s checked `SQLException` into its unchecked `DataAccessException` hierarchy for this reason.) Reserve checked exceptions for conditions a caller can realistically recover from.

`throw` and `throws` are easy to mix up: `throw new X()` raises an exception now, while `throws X` in a signature declares that a method may let one escape. An **overriding** method may throw fewer or narrower checked exceptions than the method it overrides, never new or broader ones, so code written against the parent type still compiles and stays correct.

**Connects to:** Q77, Q80, Q83

### 4.3 try, catch, finally and try-with-resources

A `finally` block runs after `try` and `catch`, whether they finish normally, return early or throw. It doesn’t run if the JVM halts (`System.exit`, a crash, `kill -9`), if the thread never leaves the `try` (an infinite loop or a deadlock), or if a daemon thread is cut off as the JVM exits.

Never `return` from a `finally` block. It overrides the `try` block’s return value and **silently discards** any exception in flight. Also note that a value returned from `try` is captured before `finally` runs, so changing the variable in `finally` doesn’t change what is returned.

**Try-with-resources** is how resources should be managed. Anything implementing `AutoCloseable` declared in the header is closed automatically, in reverse order, however the block exits:

```java
try (var in = Files.newBufferedReader(path);
     var out = Files.newBufferedWriter(target)) {
    in.lines().map(String::strip).forEach(line -> write(out, line));
}   // out is closed, then in, even if an exception was thrown
```

If the body throws and `close()` throws too, the body’s exception wins, and the `close()` failure is attached to it as a **suppressed** exception (`e.getSuppressed()`). The older `try`/`finally` style lost the original exception in that situation, which hid the real cause.

Use **multi-catch** (`catch (IOException | TimeoutException e)`) for alternatives handled the same way, and order separate `catch` blocks from most specific to most general; the compiler rejects unreachable catches.

**Connects to:** Q78, Q79

### 4.4 Designing your own exceptions

Create a custom exception when a caller needs to tell a condition apart from others, such as `OrderNotFoundException` (which a web layer maps to HTTP 404) or `InsufficientStockException` (409 or 422). Give it a clear message and useful fields, and in a Spring application extend `RuntimeException`.

```java
public class OrderNotFoundException extends RuntimeException {
    private final long orderId;
    public OrderNotFoundException(long orderId) {
        super("Order " + orderId + " not found");
        this.orderId = orderId;
    }
    public long orderId() { return orderId; }
}
```

When you translate a low-level exception into a higher-level one, **always pass the original as the cause**: `throw new PaymentFailedException("Charge failed for order " + id, e);`. The stack trace then ends with `Caused by: java.net.SocketTimeoutException`, which is often the only clue to the real problem in production.

**Connects to:** Q81, Q82

### 4.5 Exception handling in a layered application

A few habits make exception handling clean in real systems:

1. **Don’t swallow exceptions.** An empty `catch` block hides failures until they surface somewhere confusing.
2. **Catch specific types** where you can act on them, and let the rest propagate.
3. **Translate at layer boundaries.** Data access throws data exceptions, the service layer throws domain exceptions, and the web layer turns them into HTTP responses in one central place.
4. **Log once**, where the exception is finally handled. Logging and rethrowing at every layer prints the same stack trace five times.
5. **Fail fast on bad input** with `Objects.requireNonNull` and `IllegalArgumentException`.
6. **Don’t use exceptions for ordinary control flow.** Building a stack trace is expensive. Return `Optional` for “not found” lookups.
7. **Restore the interrupt flag** when catching `InterruptedException` (Part 6).
8. **Never expose stack traces** to API clients. Return a consistent error format and keep the details in your logs.

**Connects to:** Q85

## Part 5 — Functional Java

### 5.1 Lambdas and functional interfaces

A lambda is a short way to write an implementation of an interface that has **exactly one abstract method**: a *functional interface*. It may have default and static methods as well. `@FunctionalInterface` is optional; it makes the compiler reject a second abstract method.

```java
@FunctionalInterface
interface DiscountRule { Money apply(Order order); }

DiscountRule tenPercentOff = order -> order.total().times("0.90");
```

A lambda is not compiled into an anonymous class. The compiler puts its body into a private synthetic method and emits an `invokedynamic` instruction; at runtime `LambdaMetafactory` produces an object implementing the interface. There’s no extra `.class` file, and `this` inside a lambda refers to the **enclosing** object, whereas in an anonymous class it means the anonymous object itself.

A lambda can use local variables from the surrounding method only if they are **effectively final**, never reassigned after initialisation. The lambda receives a **copy of the value**, because it may run later, or on another thread, after the method that created it has returned. Allowing reassignment would let the copy and the original drift apart.

**Connects to:** Q86, Q87, Q88

### 5.2 Method references and the built-in interfaces

When a lambda just calls an existing method, a **method reference** says the same thing more briefly. There are four kinds: a static method (`Integer::parseInt`), an instance method of a particular object (`System.out::println`), an instance method of whichever object is passed in (`String::toUpperCase`), and a constructor (`ArrayList::new`).

The `java.util.function` package provides the common shapes, so you rarely need to declare your own:

| Interface | Shape | Typical use |
| --- | --- | --- |
| `Function<T, R>` | T → R | `map(Order::customer)` |
| `BiFunction<T, U, R>` | (T, U) → R | combining two values |
| `UnaryOperator<T>` / `BinaryOperator<T>` | T → T / (T, T) → T | `String::trim` / `BigDecimal::add` |
| `Supplier<T>` | () → T | lazy defaults, factories |
| `Consumer<T>` | T → nothing | `forEach(log::info)` |
| `Predicate<T>` | T → boolean | `filter(Order::isPaid)` |

Primitive versions such as `IntPredicate` and `ToLongFunction` avoid boxing. Functions compose: `f.andThen(g)`, `p.and(q).negate()`, `Predicate.not(String::isBlank)`.

**Connects to:** Q89, Q90

### 5.3 How streams work

A stream is a **pipeline of operations** over a source, such as a collection, array, file or generator. It doesn’t store data, it doesn’t modify its source, and it can be consumed only once; a second terminal operation throws `IllegalStateException`.

A pipeline has three parts: a source, zero or more **intermediate** operations (`filter`, `map`, `flatMap`, `sorted`, `distinct`, `limit`), and one **terminal** operation (`collect`, `toList`, `reduce`, `count`, `forEach`, `findFirst`, `anyMatch`).

Intermediate operations are **lazy**: they only describe the work. Nothing happens until the terminal operation pulls elements through, and elements then travel **one at a time** through the whole chain. This is what allows **short-circuiting**:

```java
Optional<Order> firstBig = orders.stream()
        .filter(Order::isPaid)                         // runs only until a match is found
        .filter(o -> o.total().isOver("1000"))
        .findFirst();                                  // stops the pipeline at the first match
```

Short-circuiting operations (`findFirst`, `anyMatch`, `limit`, `takeWhile`) are also what make **infinite** streams usable: `Stream.iterate(1, n -> n * 2).limit(10)`, `Stream.generate(UUID::randomUUID).limit(5)`, or the bounded `Stream.iterate(seed, hasNext, next)`. `takeWhile` stops at the first element that fails its test, and `dropWhile` skips until then, unlike `filter`, which tests every element. Some intermediate operations are **stateful**: `sorted` must see every element before it emits any, which matters for large or infinite inputs.

**Connects to:** Q91, Q92, Q99, Q103

### 5.4 Transforming and reducing

`map` turns each element into exactly one new element. `flatMap` turns each element into a **stream** of zero or more elements and flattens them into one stream, for example from orders to all their lines:

```java
BigDecimal revenue = orders.stream()
        .flatMap(o -> o.lines().stream())
        .map(OrderLine::subtotal)
        .reduce(BigDecimal.ZERO, BigDecimal::add);
```

`reduce` combines elements with an associative function, starting from an identity value. For numbers, `mapToInt(...).sum()` is clearer and avoids boxing. For building collections, use collectors: `reduce` is meant for combining immutable values, and using it to fill a mutable list goes wrong in parallel.

**Connects to:** Q93, Q96

### 5.5 Collectors

Collectors describe how to gather a stream’s results, and they compose like building blocks:

```java
import static java.util.stream.Collectors.*;

Map<OrderStatus, Long> countByStatus = orders.stream().collect(groupingBy(Order::status, counting()));
Map<String, BigDecimal> revenueByCustomer = orders.stream()
        .collect(groupingBy(Order::customerId, reducing(BigDecimal.ZERO, Order::total, BigDecimal::add)));
Map<Boolean, List<Order>> bigAndSmall = orders.stream().collect(partitioningBy(o -> o.total().isOver("500")));
String skus = lines.stream().map(OrderLine::sku).distinct().collect(joining(", "));

Map<Character, Long> letterCounts = "programming".chars().mapToObj(c -> (char) c)
        .collect(groupingBy(Function.identity(), LinkedHashMap::new, counting()));
```

`toMap` deserves care. With duplicate keys it throws `IllegalStateException`, and it rejects `null` values. Supply a **merge function** for duplicates, and a map factory if you need ordering:

```java
Map<String, Order> latestPerCustomer = orders.stream().collect(toMap(
        Order::customerId, Function.identity(),
        BinaryOperator.maxBy(Comparator.comparing(Order::createdAt))));
```

**Connects to:** Q94, Q95

### 5.6 Optional

`Optional<T>` is designed as a **return type** that says “this may have no result”, forcing the caller to decide what to do instead of risking a null.

```java
String city = repo.findCustomer(id)
        .flatMap(Customer::primaryAddress)
        .map(Address::city)
        .orElse("Unknown");
Customer c = repo.findCustomer(id).orElseThrow(() -> new CustomerNotFoundException(id));
```

The argument to `orElse(x)` is **always evaluated**, even when a value is present. If producing the default is expensive or has side effects (a database call, creating a record), use `orElseGet(supplier)`, which only runs when the Optional is empty.

Optional is not meant for fields (it isn’t serialisable and adds an allocation per object), method parameters (callers must wrap arguments, and the parameter itself can still be null), or collections (return an empty collection instead). Avoid calling `get()` without a check; use `orElseThrow()` so the intent is explicit.

**Connects to:** Q100, Q101

### 5.7 Parallel streams and side effects

`parallelStream()` splits the source and processes the pieces on the shared **common `ForkJoinPool`**, which by default has one fewer thread than the machine has cores. It helps when there is a lot of data, each element needs substantial CPU work, the source splits cheaply (arrays, `ArrayList`, ranges), and the operations are independent and order doesn’t matter. It hurts when the work involves **blocking I/O** (it starves the shared pool for the whole JVM), when the source splits badly (`LinkedList`, I/O streams), inside busy web servers that already use every core, or when operations depend on order. Measure before using it.

Streams should be free of **side effects**. Lambdas that change outside state, such as adding to an external list, give wrong results in parallel and are hard to reason about even sequentially. `peek` exists for debugging only, and the stream may skip it: `List.of(1, 2, 3).stream().peek(System.out::println).count()` prints nothing in modern Java, because the count is known without visiting the elements.

A typical exercise that brings these ideas together, the second-highest paid employee in each department:

```java
Map<String, Optional<Employee>> secondHighest = employees.stream()
        .collect(groupingBy(Employee::department,
                collectingAndThen(toList(), list -> list.stream()
                        .sorted(Comparator.comparing(Employee::salary).reversed())
                        .skip(1)
                        .findFirst())));
```

In an interview, talk through the edge cases: a department with one employee, ties in salary, and null salaries.

**Connects to:** Q97, Q98, Q102

## Part 6 — Concurrency: from threads to virtual threads

Concurrency is hard because of one fact: **threads in a process share the heap**. Each thread has its own stack and program counter, but any object reachable from two threads can be read and written by both at once. Everything in this part is about controlling that sharing.

### 6.1 Threads and their lifecycle

A **process** has its own memory space; separate processes talk through sockets, pipes or files. **Threads** are units of execution *inside* a process, cheap to create relative to processes and able to communicate through shared objects.

There are several ways to start one, from lowest level to most practical:

```java
new Thread(() -> process(batch)).start();              // a Runnable lambda
Thread.ofPlatform().name("importer").start(task);      // builder API (Java 21)
executor.submit(() -> priceFor(sku));                   // through a thread pool: the normal way (6.5)
Thread.ofVirtual().start(task);                         // a virtual thread (6.11)
```

`Runnable.run()` returns nothing and can’t throw checked exceptions. `Callable<V>.call()` returns a value and may throw, and submitting it to an executor gives you a `Future<V>`.

Calling `start()` asks the JVM to create a new thread, which then runs `run()`. Calling `run()` yourself is just an ordinary method call on the **current** thread. Starting the same thread twice throws.

A thread moves through the states of `Thread.State`: `NEW` (created, not started), `RUNNABLE` (running or ready to run), `BLOCKED` (waiting to enter a `synchronized` block), `WAITING` (in `wait()`, `join()` or `park()` with no timeout), `TIMED_WAITING` (`sleep`, or a wait with a timeout) and `TERMINATED`.

**Daemon** threads don’t keep the JVM alive: once only daemon threads remain, the JVM exits, without necessarily running their `finally` blocks. **Interruption** is how one thread politely asks another to stop. `interrupt()` sets a flag; blocking calls such as `sleep`, `wait` and `BlockingQueue.take` respond by throwing `InterruptedException` and clearing the flag. Code that catches it should either stop or call `Thread.currentThread().interrupt()` to restore the flag, so callers can see the request.

**Connects to:** Q104, Q105, Q106, Q107, Q125

### 6.2 Visibility, ordering and the Java Memory Model

Two things make shared memory surprising. CPUs keep values in **caches and registers**, so one core’s write may not be visible to another core yet. And compilers and CPUs **reorder** instructions when the result looks the same to a single thread. Without rules, a thread might never see a flag another thread set, or might see an object’s reference before its fields are filled in.

The **Java Memory Model** defines when a write in one thread is guaranteed visible to a read in another, through the **happens-before** relationship. If A happens-before B, B sees everything A did. The main rules:

- within one thread, each action happens-before the next one;
- **unlocking** a monitor happens-before every later **lock** of that same monitor;
- a **write to a `volatile` field** happens-before every later read of it;
- `Thread.start()` happens-before anything in the started thread, and everything in a thread happens-before another thread’s return from `join()` on it;
- the relationship is **transitive**;
- `java.util.concurrent` classes add their own edges: putting into a `BlockingQueue` happens-before taking out, completing a `Future` happens-before `get()` returns.

A **data race** is two threads accessing the same variable, at least one writing, with no happens-before order between them. A program without data races behaves as if its actions ran in some single sequential order, which is much easier to reason about.

**`volatile`** is the lightest tool. It guarantees **visibility** (reads always see the latest write) and **ordering** (writes before a volatile write cannot be moved after it), and makes 64-bit `long` and `double` reads and writes atomic. It does **not** make compound actions atomic: `volatile int count; count++;` is still a race, because it is a read, an add and a write. Use `volatile` for flags and published references:

```java
private volatile boolean running = true;
void stop() { running = false; }
void loop() { while (running) pollQueue(); }   // without volatile, this thread might never see the change
```

**Connects to:** Q110, Q111

### 6.3 Locks: synchronized, wait/notify and explicit locks

Every object has a built-in lock, its **monitor**. A `synchronized` method or block takes that lock, giving **mutual exclusion** (one thread at a time inside) and **visibility** (everything done before releasing it is seen by the next thread to take it). Locks are **reentrant**: a thread holding a lock can take it again.

An instance `synchronized` method locks `this`; a `static synchronized` method locks the `Class` object. These are independent locks. A `synchronized` **block** lets you lock less code, and lock on a private object that outside code can’t also lock on:

```java
private final Object lock = new Object();
void reserve(String sku, int qty) {
    validate(sku, qty);                            // outside the lock
    synchronized (lock) { stock.merge(sku, -qty, Integer::sum); }
}
```

**Waiting for a condition.** `wait()` releases the monitor and sleeps until another thread calls `notify()` or `notifyAll()` on the same object. `sleep()`, by contrast, keeps any locks it holds and just pauses. You must hold the monitor to call `wait`, and you must call it **in a loop** that rechecks the condition, because threads can wake spuriously, and another thread may have consumed the item first:

```java
synchronized (lock) {
    while (queue.isEmpty()) lock.wait();
    return queue.poll();
}
```

Modern code rarely needs raw `wait`/`notify`: `BlockingQueue` and `Condition` do this more safely.

**Explicit locks.** `ReentrantLock` does what `synchronized` does, plus `tryLock()` (with or without a timeout), waiting that can be interrupted, optional fairness, and several `Condition`s per lock. The price is that you must release it yourself, always in `finally`:

```java
if (lock.tryLock(500, TimeUnit.MILLISECONDS)) {
    try { transfer(from, to, amount); } finally { lock.unlock(); }
} else { throw new BusyException(); }
```

`ReentrantReadWriteLock` allows **many readers or one writer**, which suits read-heavy shared data. `StampedLock` adds *optimistic reads*: read with no lock, then check the stamp is still valid, and only take a real lock if a write happened meanwhile. It is fast, but not reentrant. Default to `synchronized`, and reach for the explicit locks when you need one of their features.

**Connects to:** Q108, Q109, Q114, Q115

### 6.4 Atomics and compare-and-swap

`count++` loses updates under concurrency: two threads both read 5 and both write 6. Locking fixes it, but there is a lighter mechanism. Modern CPUs provide **compare-and-swap (CAS)**, a single instruction meaning “if this memory still holds the value I expect, replace it with the new value, and tell me whether it worked”. `AtomicInteger`, `AtomicLong` and `AtomicReference` build lock-free operations from CAS in a retry loop:

```java
private final AtomicInteger reserved = new AtomicInteger();
reserved.incrementAndGet();
reserved.updateAndGet(x -> Math.min(x + qty, MAX));
```

Under heavy contention, many threads keep failing and retrying. **`LongAdder`** spreads updates across several internal cells and adds them up when read, which scales much better for counters and metrics.

CAS has one known weakness, the **ABA problem**: a value changes from A to B and back to A, and a CAS that expected A succeeds without noticing anything happened. That matters in lock-free data structures where “A” may be a recycled node. `AtomicStampedReference` pairs the value with a version number to detect it.

**Connects to:** Q112, Q113

### 6.5 Executors and thread pools

Creating a platform thread is expensive: it is an operating-system thread with its own stack, often about 1 MB of reserved memory. Thread pools **reuse** threads, **cap** how many run at once, and **queue** extra work, and they separate *submitting* a task from deciding *how* it runs.

`ThreadPoolExecutor` is configured with a core size, a maximum size, a keep-alive time for extra threads, a work queue, a thread factory and a rejection policy. How it handles a new task explains most production surprises:

1. if fewer than *core* threads are running, start a new thread for it;
2. otherwise, put it in the **queue**;
3. only if the queue is full, start threads up to *maximum*;
4. if that’s full too, apply the **rejection policy**: throw (the default), run the task on the caller’s thread (`CallerRunsPolicy`, which naturally slows the producer), or discard it.

So a pool with an **unbounded queue never grows past its core size**. The convenience factories hide such choices: `Executors.newFixedThreadPool` uses an unbounded queue, which can fill memory under load, and `newCachedThreadPool` allows an unlimited number of threads. In production, create pools with bounded queues, named threads and an explicit rejection policy. As a starting point, size CPU-bound pools at about the number of cores; I/O-bound work needs many more threads, or virtual threads (6.11).

To shut a pool down, `shutdown()` stops new submissions and lets queued work finish; `shutdownNow()` also interrupts running tasks and returns the ones that never started. A graceful pattern is `shutdown()`, then `awaitTermination(timeout)`, then `shutdownNow()` if it hasn’t finished. Since Java 19, an `ExecutorService` can be used in try-with-resources, which does this for you.

**Connects to:** Q117, Q118, Q119

### 6.6 Composing asynchronous work with CompletableFuture

A plain `Future` can only be checked or blocked on with `get()`. **`CompletableFuture`** lets you build pipelines of asynchronous steps that run without blocking:

```java
Executor io = Executors.newVirtualThreadPerTaskExecutor();

CompletableFuture<Customer> customer = CompletableFuture.supplyAsync(() -> customers.get(id), io);
CompletableFuture<List<Order>> orders = customer.thenCompose(c ->           // dependent async step
        CompletableFuture.supplyAsync(() -> orderClient.forCustomer(c.id()), io));
CompletableFuture<Score> credit = CompletableFuture.supplyAsync(() -> creditClient.score(id), io);

CompletableFuture<Dashboard> dashboard = orders
        .thenCombine(credit, Dashboard::new)                                 // join two independent results
        .orTimeout(2, TimeUnit.SECONDS)
        .exceptionally(ex -> Dashboard.unavailable());                       // recover from any failure
```

The key distinctions are `thenApply` (transform a value, like `map`), `thenCompose` (chain another asynchronous call, like `flatMap`), and `thenCombine` (merge two independent futures). `allOf` waits for many, and `anyOf` takes the first. For errors, `exceptionally` recovers, `handle` sees both the result and the exception, and `whenComplete` just observes. A failure skips the later transformation steps until it reaches a handler, and arrives wrapped in a `CompletionException`.

The `...Async` methods without an executor argument run on the common `ForkJoinPool`. For blocking I/O, always pass your own executor.

**Connects to:** Q120, Q121

### 6.7 Coordination tools and producer–consumer

`java.util.concurrent` includes ready-made coordination tools:

- **`CountDownLatch`**: one or more threads wait until a count reaches zero, for example until three services have warmed up. It is single-use.
- **`CyclicBarrier`**: a fixed group of threads waits for each other at a meeting point, then all continue. It resets for the next round, so it suits phased computations.
- **`Semaphore`**: limits how many threads use a resource at once (`acquire` and `release` permits), such as at most 10 concurrent calls to a rate-limited partner API.
- **`Phaser`** (a flexible, reusable barrier) and **`Exchanger`** (two threads swap objects) cover rarer cases.

The **producer–consumer** pattern shows how much a good abstraction helps. A `BlockingQueue` handles all the locking: `put` blocks when the queue is full, which gives **back-pressure**, and `take` blocks when it is empty.

```java
BlockingQueue<Order> queue = new ArrayBlockingQueue<>(100);      // bounded
Runnable producer = () -> {
    try { for (Order o : incoming()) queue.put(o); queue.put(Order.POISON); }
    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};
Runnable consumer = () -> {
    try { for (Order o; (o = queue.take()) != Order.POISON; ) fulfil(o); }
    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};
```

The special “poison pill” value tells a consumer to stop; with several consumers, send one per consumer.

**Connects to:** Q122, Q124

### 6.8 Concurrent collections

Ordinary collections aren’t thread-safe. The old fixes, `Hashtable` and `Collections.synchronizedMap`, put one lock around everything, so every thread queues for every operation.

**`ConcurrentHashMap`** scales far better. In Java 8 and later:

- **reads take no lock**: nodes use `volatile` fields, so a reader always sees completed writes;
- writing into an **empty bucket** uses a single CAS, again with no lock;
- writing into an occupied bucket locks **only that bucket’s first node**, so writers to different buckets don’t block each other;
- resizing is shared: threads that arrive during a resize help move buckets;
- `size()` adds up spread-out counters, so under concurrent writes it is an estimate.

It refuses `null` keys and values, because in a concurrent map `get(k) == null` would be ambiguous (absent, or mapped to null?), and you couldn’t follow up with `containsKey` without a race. Most importantly, use its **atomic compound operations** instead of check-then-act code:

```java
stock.merge(sku, -qty, Integer::sum);                                  // atomic update
hitsByPage.computeIfAbsent(page, p -> new LongAdder()).increment();   // atomic create-if-missing
// Wrong: if (!map.containsKey(k)) map.put(k, v);  -- another thread can act between the two calls
```

**`CopyOnWriteArrayList`** copies its whole array on every write, so reads and iteration never lock and never throw. That is ideal for small, read-mostly lists such as listener registries, and wasteful for anything written often. **`BlockingQueue`** implementations (6.7) round out the set.

**Connects to:** Q52, Q53, Q64

### 6.9 Deadlock, livelock and starvation

A **deadlock** needs four conditions at once: mutual exclusion, holding one lock while waiting for another, no way to force a lock away from its holder, and a **circular wait**. The classic case is two transfers, one locking account A then B and the other B then A. The standard cure breaks the circle by always taking locks in a **global order**:

```java
void transfer(Account from, Account to, BigDecimal amount) {
    Account first = from.id() < to.id() ? from : to;
    Account second = first == from ? to : from;
    synchronized (first) { synchronized (second) { from.debit(amount); to.credit(amount); } }
}
```

Other prevention techniques: `tryLock` with a timeout and back off, hold fewer locks for shorter periods, never call unknown code (callbacks, listeners) while holding a lock, and prefer higher-level tools such as concurrent collections and message passing. To **detect** a deadlock in a running system, take a thread dump (`jcmd <pid> Thread.print` or `jstack`). The JVM reports “Found one Java-level deadlock” and lists which thread holds and wants which lock.

**Livelock** is threads endlessly reacting to each other without progressing, like two people stepping aside in a corridor; randomised back-off fixes it. **Starvation** is a thread that never gets the CPU or the lock because others keep winning; fair locks or a redesign help.

**Connects to:** Q116

### 6.10 ThreadLocal and scoped values

A **`ThreadLocal`** gives each thread its own independent copy of a value. Frameworks use it to carry per-request context without passing it through every method: Spring Security’s current user, Spring’s current transaction, and the logging MDC (correlation and trace ids).

The danger appears with **thread pools**. Pool threads live for the whole application, so a value that is `set()` and never `remove()`d stays on that thread. The next request served by the same thread can then see the previous user’s data, which is a real security bug, and large values never get freed. Always clear it:

```java
try { REQUEST_CONTEXT.set(ctx); chain.doFilter(request, response); }
finally { REQUEST_CONTEXT.remove(); }
```

Java 25 finalised **scoped values** (`ScopedValue`), an immutable alternative bound for the duration of one call: `ScopedValue.where(CURRENT_USER, user).run(() -> handle(request));`. They can’t be changed or leak past their scope, and they are cheap with millions of virtual threads.

**Connects to:** Q123

### 6.11 Virtual threads

Platform threads are scarce, so a server handling thousands of slow, I/O-bound requests runs out of threads long before it runs out of CPU. That problem drove the reactive programming style. **Virtual threads** (final in Java 21) solve it differently, while keeping ordinary blocking code.

A virtual thread is managed by the JVM, not the operating system. Many virtual threads run on a small pool of **carrier** platform threads (a `ForkJoinPool` sized to the CPU count). When a virtual thread blocks on I/O, a lock, `sleep` or a queue, the JVM **unmounts** it: it saves its stack to the heap and frees the carrier to run another virtual thread. Each one costs a few hundred bytes to a few kilobytes, so **millions** can exist.

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    List<Future<Price>> prices = skus.stream().map(sku -> executor.submit(() -> priceClient.get(sku))).toList();
}   // 10,000 blocking HTTP calls run concurrently on a handful of OS threads
```

The rules of thumb:

- create one per task and **never pool them**; pooling exists to ration expensive threads;
- they help **I/O-bound** work and do nothing for **CPU-bound** work (use a fixed pool of platform threads for that);
- to protect a scarce resource, such as a database pool of 20 connections or a partner’s rate limit, use a `Semaphore` or the pool’s own limit, because the bottleneck simply moves downstream;
- watch memory if code stores large values in `ThreadLocal`s, since there can now be millions of threads;
- **pinning**: a virtual thread that can’t unmount blocks its carrier. In Java 21, blocking inside `synchronized` caused this. JDK 24 fixed that case, so on Java 25 only native (JNI) frames and a few rarer paths still pin. The JFR event `jdk.VirtualThreadPinned` reports it.

**Structured concurrency**, still in preview in Java 25, builds on virtual threads: it treats a group of related subtasks as one unit, cancelling the rest if one fails and waiting for all of them before continuing.

**Connects to:** Q146, Q147

## Part 7 — Inside the JVM

### 7.1 The JVM’s architecture

The JVM has three main parts. The **class loader subsystem** finds, loads, verifies and initialises classes (7.3). The **runtime data areas** hold everything the program uses while it runs. The **execution engine** runs bytecode with the interpreter and the JIT compilers (7.6) and reclaims memory with the garbage collector (7.4).

The runtime data areas are split by who can see them:

- **Shared by all threads:** the **heap**, where every object and array lives and which the garbage collector manages, and **Metaspace**, in native memory, which holds class metadata, method bytecode and the runtime constant pool.
- **One per thread:** the **JVM stack**, with one **frame** per active method call holding its local variables and operand stack; the **program counter**; and a **native method stack** for native code.

The JVM also uses native memory outside the heap: the **code cache** for JIT-compiled machine code, **direct buffers** used by NIO and Netty, thread stacks, and the garbage collector’s own bookkeeping. That is why a container’s memory limit must be comfortably larger than the maximum heap.

**Connects to:** Q126

### 7.2 Stack, heap and Metaspace

When a method runs `Order o = new Order();`, the **reference** `o` sits in that method’s stack frame and the **`Order` object** sits on the heap. When the method returns, its frame is popped and the reference disappears, but the object stays on the heap until nothing refers to it and the garbage collector reclaims it.

|  | Stack | Heap |
| --- | --- | --- |
| Holds | Frames: primitive locals, references, return addresses | All objects and arrays, including their fields |
| Shared? | No, one per thread, so inherently thread-safe | Yes, by every thread, so it needs synchronisation |
| Lifetime | Popped when the method returns | Until the object is unreachable and collected |
| Size setting | `-Xss` | `-Xms` and `-Xmx` |
| Failure | `StackOverflowError` | `OutOfMemoryError: Java heap space` |

Before Java 8, class metadata lived in **PermGen**, a fixed-size region whose limit applications that loaded many classes kept hitting (`OutOfMemoryError: PermGen space`). Java 8 replaced it with **Metaspace**, in native memory, which grows as needed; interned strings and static fields moved to the ordinary heap. Setting `-XX:MaxMetaspaceSize` makes a class-loader leak fail clearly instead of consuming all the host’s memory.

**Connects to:** Q127, Q128

### 7.3 How classes are loaded

Three built-in class loaders form a parent chain:

- **bootstrap**, built into the JVM, which loads the core platform modules such as `java.lang` and `java.util`;
- **platform**, which loads the remaining Java SE and JDK modules;
- **application** (system), which loads your classpath or module path.

Frameworks add their own: Spring Boot’s launcher reads jars nested inside your executable jar, and servlet containers give each web application its own loader.

Loading follows **parent delegation**: a loader first asks its parent, and loads the class itself only if no ancestor can. This stops application code from replacing core classes (your own `java.lang.String` will never be used) and stops classes being loaded twice. A class’s identity is its **name plus the loader that defined it**, so the same class loaded by two loaders is two different types. That explains the baffling `ClassCastException: com.acme.Foo cannot be cast to com.acme.Foo`.

Classes are initialised **lazily**, on first active use: creating an instance, calling a static method, or reading a non-constant static field. This is the property the holder-idiom singleton relies on (Part 2.10). `ClassNotFoundException` comes from explicit loading such as `Class.forName`. `NoClassDefFoundError` means a class that existed at compile time is missing, or failed to initialise, at runtime.

**Connects to:** Q129

### 7.4 How garbage collection works

Java does not count references. Instead, an object is **live** if there is a chain of references to it from a **GC root**: a local variable in an active stack frame, a static field of a loaded class, an active thread, a JNI reference or an object being used as a monitor. Anything unreachable is garbage, including groups of objects that only point to each other. Collectors **mark** live objects by tracing from the roots, then reclaim the rest, usually **compacting** or **copying** survivors to avoid fragmentation.

Modern collectors exploit the **generational hypothesis**: most objects die young. The heap is divided accordingly:

- new objects go into **Eden**, in the **young generation**;
- a **minor collection** copies Eden’s surviving objects into a **survivor** space. Its cost depends on the number of *survivors*, so collecting a mostly-dead Eden is cheap;
- objects that survive enough minor collections are **promoted** to the **old generation**;
- collecting the old generation (a major or full collection) is much more expensive, and older collectors stop every application thread to do it.

`System.gc()` is only a request, and well-tuned applications never need it.

**Connects to:** Q130, Q131

### 7.5 Garbage collectors and reference types

The JVM ships several collectors that trade throughput against pause time:

| Collector | How it works | Pauses | Good for |
| --- | --- | --- | --- |
| Serial | One thread, stops the application | Long, on small heaps | Tiny containers, one CPU |
| Parallel | Many threads, stops the application | Can reach hundreds of ms on large heaps | Batch jobs that care about throughput |
| **G1** (the default) | Splits the heap into regions and collects the most garbage-filled regions first, aiming at a pause target (200 ms by default) | Usually tens of ms | Most server applications |
| **ZGC** | Marks and moves objects **while the application runs**, using coloured pointers and load barriers; generational by default since JDK 23 | Under 1 ms, regardless of heap size | Low-latency services, very large heaps |
| Shenandoah | Concurrent compaction; generational mode is a product feature in JDK 25 | Very low | Low latency |

A sensible approach is to start with G1, measure tail latency and GC logs, and move to ZGC if GC pauses appear in your p99. Many apparent GC problems are really an allocation rate or heap size problem.

Java also lets you choose how strongly you hold an object:

- **strong** references (ordinary assignments) keep an object alive;
- **soft** references are cleared only when memory is running low, which suits memory-sensitive caches;
- **weak** references are cleared at the next collection once no strong references remain, which `WeakHashMap` keys and listener registries use;
- **phantom** references tell you after an object has been collected, for cleaning up native resources. `java.lang.ref.Cleaner` builds on them and replaces `finalize()`.

**Connects to:** Q132, Q133

### 7.6 The JIT compiler

The interpreter is slow but starts instantly. As code runs, the JVM profiles it, and **tiered compilation** sends hot methods first to **C1** (quick to compile, lightly optimised, with profiling added) and then the hottest to **C2**, which uses the profile to optimise aggressively:

- **inlining** copies small, hot methods into their callers. It is the most important optimisation, because it opens the door to all the others;
- **escape analysis** notices objects that never leave a method or thread. The JIT can then skip the heap allocation altogether (*scalar replacement*, keeping the fields in registers) and remove locks on that object;
- loop unrolling, dead-code elimination, and turning interface calls that only ever see one implementation into direct calls;
- **intrinsics**: hand-written machine code for methods such as `System.arraycopy` and many `Math` functions.

C2’s optimisations are speculative. If an assumption breaks, for example a second implementation of an interface is loaded, the JVM **deoptimises** back to the interpreter and recompiles. This is why benchmarks need warm-up (use JMH), and why a freshly started service is slower for its first minutes. CDS and AOT caches and GraalVM native images address that start-up cost.

**Connects to:** Q137

### 7.7 Sizing the JVM and running in containers

The flags that matter most:

| Flag | Purpose |
| --- | --- |
| `-Xms`, `-Xmx` | Initial and maximum heap; often set equal on servers |
| `-XX:MaxRAMPercentage=75` | Heap as a share of the **container’s** memory, better than a fixed `-Xmx` in Kubernetes or ECS |
| `-XX:+UseG1GC`, `-XX:+UseZGC` | Choose the collector |
| `-Xss` | Thread stack size |
| `-XX:MaxMetaspaceSize` | Cap Metaspace |
| `-XX:+HeapDumpOnOutOfMemoryError` | Write a heap dump on OOM |
| `-Xlog:gc*` | GC logging |
| `-XX:+ExitOnOutOfMemoryError` | Exit at once, so the orchestrator restarts the service cleanly |

Since Java 10 the JVM is **container-aware**: it reads the container’s CPU and memory limits rather than the host’s. By default, though, it uses only **25%** of the container’s memory for the heap, which is usually too little; around 70–80% is a common setting. Leave headroom for Metaspace, thread stacks, the code cache and direct buffers. If the process as a whole exceeds the container’s limit, the container is killed (exit code 137) with no Java error at all.

**Connects to:** Q138

### 7.8 Diagnosing memory leaks and slow or stuck services

Garbage collection frees only *unreachable* objects. A **memory leak** in Java is an object that is still reachable but will never be used again. Typical causes are unbounded caches or static maps, `ThreadLocal` values never removed, listeners that are registered but never unregistered (including inner classes holding their outer object), `HashMap` keys changed after insertion, unclosed resources, class-loader leaks on redeploys, and loading huge result sets into memory.

**When a service throws `OutOfMemoryError`:**

1. Read the message: it names the exhausted area (heap, Metaspace, direct buffers, native threads). A container kill leaves no Java message, only exit code 137.
2. Make sure evidence is captured: run with `-XX:+HeapDumpOnOutOfMemoryError` and GC logging. If the process is alive, take a dump with `jcmd <pid> GC.heap_dump`, or a quick histogram with `jcmd <pid> GC.class_histogram`.
3. Look at the trend in metrics: heap usage **after** collections creeping upwards means a leak; a sudden spike means one huge request or query.
4. Open the heap dump in Eclipse MAT: the leak suspects report, the dominator tree, and the **path to GC roots** of the largest objects lead you to the code holding them.
5. Fix it (bound caches, clear `ThreadLocal`s, stream large results) and add an alert on heap usage after GC.
6. Java Flight Recorder (`jcmd <pid> JFR.start`) shows where allocations come from, at about 1–2% overhead.

**When CPU is pinned or requests hang:** find the busy native thread (`top -H -p <pid>`), convert its id to hex, and take several **thread dumps** a few seconds apart (`jcmd <pid> Thread.print`). The same frames in every dump mean a hot loop. Many threads `BLOCKED` on one lock mean contention. “Found one Java-level deadlock” means a deadlock. Threads all waiting for a database connection or a socket read point to an exhausted pool or a slow downstream service without timeouts. Busy GC threads mean memory pressure rather than your code. JFR with JDK Mission Control, async-profiler flame graphs and VisualVM help for deeper analysis.

**Connects to:** Q134, Q135, Q136

### 7.9 Serialization and reflection

**Serialization** turns an object into bytes and back. A class opts in by implementing the marker interface `Serializable`. Declare a `serialVersionUID`, because otherwise the JVM computes one from the class’s structure and almost any change breaks reading old data. Mark fields that shouldn’t be saved (passwords, caches) as `transient`; they come back with default values, and static fields are never serialised. Deserialisation does not run your constructor. Java serialisation of untrusted data has caused many remote-code-execution vulnerabilities, so for data exchange use JSON or Protobuf, and if you must accept serialized objects, configure an `ObjectInputFilter`.

**Reflection** lets code inspect and use classes at runtime: list fields, methods, constructors and annotations, read private fields, call methods, and create instances from names known only at runtime.

```java
Class<?> type = Class.forName("com.acme.OrderService");
Object service = type.getDeclaredConstructor().newInstance();
Method find = type.getMethod("findById", long.class);
Object order = find.invoke(service, 42L);
boolean transactional = find.isAnnotationPresent(Transactional.class);
```

It is how frameworks work. Spring scans for annotated classes, creates beans and injects dependencies, and reads annotations like `@Transactional` to build proxies; Jackson and Hibernate read and write fields. The costs are speed (much of it optimised away after warm-up, and `MethodHandle` is faster), no compile-time checking, broken encapsulation, and the module system refusing deep reflection into packages that aren’t opened. Spring’s ahead-of-time processing moves much of this work to build time for faster starts and native images.

**Connects to:** Q139, Q140

## Part 8 — The modern platform

### 8.1 How Java has evolved

Java now ships a feature release every March and September, and a **long-term-support** (LTS) release every two years. Most companies run LTS releases in production.

| LTS | Year | What it changed for everyday code |
| --- | --- | --- |
| 8 | 2014 | Lambdas, streams, `Optional`, default methods, `java.time`, `CompletableFuture` |
| 11 | 2018 | The standard `HttpClient`, new `String` methods, running a source file directly with `java Hello.java`, Java EE modules removed from the JDK |
| 17 | 2021 | Records, sealed classes, switch expressions, text blocks, `instanceof` patterns, helpful NPE messages, JDK internals locked down. The minimum for Spring Boot 3 and 4 |
| 21 | 2023 | Virtual threads, pattern matching for `switch`, record patterns, sequenced collections, generational ZGC |
| 25 | 2025 | Scoped values, flexible constructor bodies, compact source files and instance `main`, module import declarations, compact object headers, start-up improvements |

Java 25 contains [18 JEPs](https://www.infoq.com/news/2025/09/java25-released), and some of its features are still in preview, notably structured concurrency and stable values. **Compact object headers** are worth knowing: they shrink each object’s header to 8 bytes on 64-bit JVMs, a noticeable memory saving for object-heavy applications (`-XX:+UseCompactObjectHeaders`).

**Connects to:** Q141, Q150

### 8.2 Local type inference with var

`var` (Java 10) lets the compiler infer a local variable’s type from its initialiser. The variable is still statically typed; `var` just saves typing. It works for local variables with initialisers, loop variables, try-with-resources and lambda parameters. It does not work for fields, method parameters, return types, uninitialised variables or `null`.

The pitfalls are about readability and inference: `var list = new ArrayList<>();` infers `ArrayList<Object>`, and `var user = service.load(id);` hides the type from a reader. Use `var` where the type is obvious from the right-hand side or the full name is long.

**Connects to:** Q142

### 8.3 Records, sealed types and pattern matching

These three features were designed to work together, and they change how Java models data.

A **record** is a transparent carrier of immutable data. From one line, the compiler generates a `final` class with `private final` fields, a canonical constructor, accessors named after the components, and `equals`, `hashCode` and `toString` based on every component. A **compact constructor** validates or normalises the inputs:

```java
public record Money(BigDecimal amount, String currency) {
    public Money {
        if (amount.signum() < 0) throw new IllegalArgumentException("negative amount");
        currency = currency.toUpperCase();
    }
    public Money plus(Money other) { return new Money(amount.add(other.amount), currency); }
}
```

Records can implement interfaces and have static members, but cannot extend a class or declare extra instance fields, and their immutability is shallow, so copy mutable components. They make excellent DTOs, API payloads, configuration objects and map keys, but poor JPA entities, which need mutable state and proxies.

A **sealed** type lists exactly which types may extend or implement it, so the compiler knows the complete set:

```java
public sealed interface PaymentResult permits Approved, Declined, Pending {}
public record Approved(String transactionId) implements PaymentResult {}
public record Declined(String reason) implements PaymentResult {}
public record Pending(Instant retryAt) implements PaymentResult {}
```

**Pattern matching** then lets you test a type and pull values out of it in one step, with `instanceof` (`if (obj instanceof Approved a)`) or in a `switch`. Because the type is sealed, the switch is **exhaustive** with no `default`, and adding a fourth result makes every switch that doesn’t handle it fail to compile:

```java
String message = switch (result) {
    case Approved a -> "Paid: " + a.transactionId();
    case Declined(String reason) when reason.contains("fraud") -> "Held for review";
    case Declined(var reason) -> "Declined: " + reason;
    case Pending p -> "Retrying at " + p.retryAt();
};
```

Cases are checked from top to bottom, and the compiler rejects a case made unreachable by an earlier, more general one. Together, these features give Java the algebraic data types familiar from functional languages, replacing long `instanceof` chains and the Visitor pattern.

**Connects to:** Q143, Q144, Q145

### 8.4 Dates and times with java.time

The old `Date` and `Calendar` classes are mutable, confusing (months start at zero, and `Date` is really an instant), and their formatter isn’t thread-safe. `java.time` replaced them in Java 8 with immutable, thread-safe types, each with one clear meaning:

| Type | Meaning | Use for |
| --- | --- | --- |
| `Instant` | A point on the UTC timeline | Timestamps: when something happened. Store these |
| `LocalDate` | A date with no time or zone | Birthdays, due dates |
| `LocalDateTime` | A date and time with no zone | Rarely right for events, because it can’t be placed on the timeline |
| `ZonedDateTime` | A date and time in a region such as `Australia/Melbourne`, with daylight-saving rules | Showing times to users; scheduling in local time |
| `OffsetDateTime` | A date and time with a fixed offset (`+11:00`) | API payloads and database columns |
| `Duration` / `Period` | An amount of time / of calendar days, months and years | Timeouts / subscriptions |

Inject a `java.time.Clock` rather than calling `Instant.now()` directly, so tests can fix the time.

**Connects to:** Q148

### 8.5 Modules

The **Java Platform Module System** (Java 9) groups packages into modules with explicit dependencies and strong encapsulation. A module’s `module-info.java` declares what it `requires`, which packages it `exports`, which it `opens` for reflection, and which services it `uses` or `provides`:

```java
module com.acme.orders {
    requires java.sql;
    exports com.acme.orders.api;                                   // only this package is visible to others
    opens com.acme.orders.model to com.fasterxml.jackson.databind; // allow reflection for JSON mapping
}
```

Modules check dependencies when the program starts, really hide non-exported packages (even their public classes), and let `jlink` build small custom runtimes. The JDK itself has been modular since Java 9, which is why reflective access to JDK internals now needs explicit `--add-opens` flags. Most Spring Boot applications still run on the classpath without a `module-info.java`; for interviews, knowing what modules do and why those flags appear after upgrades is usually enough.

**Connects to:** Q149

## Question finder

Start from a question number in [Java interview questions (150)](https://claude.ai/artifact/WmJu9SRdg9YECF8gHs6eS2) and go to the chapter that explains it.

| Questions | Chapters |
| --- | --- |
| Q1–Q3 | 1.1 |
| Q4–Q5 | 1.2 |
| Q6, Q7, Q12, Q15 | 1.3 |
| Q8 | 1.5 |
| Q9–Q11 | 1.4 |
| Q13 | 1.6 |
| Q14 | 1.7 |
| Q16 | 2.2 |
| Q17–Q18 | 2.3 |
| Q19, Q20, Q23 | 2.4 |
| Q21–Q22 | 2.1 |
| Q24–Q25 | 2.5 |
| Q26 | 2.6 |
| Q27–Q29 | 2.10 (and 2.7 for enum singletons) |
| Q30, Q42 | 2.9 |
| Q31–Q35, Q43, Q44 | 3.1 |
| Q36–Q37 | 3.2 |
| Q38–Q41, Q45 | 2.8 |
| Q46 | 3.3 |
| Q47–Q48 | 3.4 |
| Q49–Q51, Q54 | 3.5 |
| Q52–Q53, Q64 | 6.8 |
| Q55, Q56, Q62, Q63 | 3.6 |
| Q57–Q58 | 3.8 |
| Q59 | 3.9 |
| Q60–Q61 | 3.7 |
| Q65 | 3.10 |
| Q66–Q75 | 3.11 |
| Q76, Q84 | 4.1 |
| Q77, Q80, Q83 | 4.2 |
| Q78–Q79 | 4.3 |
| Q81–Q82 | 4.4 |
| Q85 | 4.5 |
| Q86–Q88 | 5.1 |
| Q89–Q90 | 5.2 |
| Q91, Q92, Q99, Q103 | 5.3 |
| Q93, Q96 | 5.4 |
| Q94–Q95 | 5.5 |
| Q97, Q98, Q102 | 5.7 |
| Q100–Q101 | 5.6 |
| Q104–Q107, Q125 | 6.1 |
| Q108–Q109, Q114–Q115 | 6.3 |
| Q110–Q111 | 6.2 |
| Q112–Q113 | 6.4 |
| Q116 | 6.9 |
| Q117–Q119 | 6.5 |
| Q120–Q121 | 6.6 |
| Q122, Q124 | 6.7 |
| Q123 | 6.10 |
| Q126 | 7.1 |
| Q127–Q128 | 7.2 |
| Q129 | 7.3 |
| Q130–Q131 | 7.4 |
| Q132–Q133 | 7.5 |
| Q134–Q136 | 7.8 |
| Q137 | 7.6 |
| Q138 | 7.7 |
| Q139–Q140 | 7.9 |
| Q141, Q150 | 8.1 |
| Q142 | 8.2 |
| Q143–Q145 | 8.3 |
| Q146–Q147 | 6.11 |
| Q148 | 8.4 |
| Q149 | 8.5 |
