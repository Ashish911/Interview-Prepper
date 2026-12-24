# Java interview questions (150)

Dec 19, 2026 · @Ashish Dongol

Source Document for the Questions of the Java Module (Tech Stack → Java), beside `Java masterclass (topic-led edition).md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

There are 150 questions in 10 sections. Each section matches one module of the Java masterclass, and the masterclass section numbers (for example 4.3) point to where each answer is taught.

Answers are taught in the [Java masterclass](https://claude.ai/artifact/4N1J4X95KK6pKApnLWWVKV). The companion bank is [Spring Boot interview questions (150)](https://claude.ai/artifact/CohP8aGg1oCH4qsjrciNGJ).

**Level key:** B = basic, asked in almost every screen. I = intermediate, typical for 2–5 years of experience. A = advanced, used to tell mid-level candidates apart from senior ones.

**How to practise:** answer out loud in about 60–90 seconds. Cover what it is, why it exists, a code example and one trade-off or pitfall. Then check yourself against the masterclass section.

## 1. Core language and JVM basics (Q1–15)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 1 | What is the difference between the JDK, the JRE and the JVM? | B | 1.1 |
| 2 | Why is Java platform independent when the JVM itself is not? | B | 1.1 |
| 3 | Walk through what happens from a `.java` file to running code: javac, bytecode, class loading, interpreter and JIT. | I | 1.1 |
| 4 | Explain every keyword in `public static void main(String[] args)`. Can `main` be overloaded? | B | 1.2 |
| 5 | Explain the four access levels, including default (package-private). | B | 1.2 |
| 6 | List the eight primitive types with their sizes and default values. | B | 1.3 |
| 7 | What are widening and narrowing conversions? What does `(byte) 200` print, and why? | I | 1.3 |
| 8 | Is Java pass-by-value or pass-by-reference? Prove it with a code example. | B | 1.5 |
| 9 | Explain `static` for variables, methods, blocks and nested classes. | B | 1.4 |
| 10 | What is the difference between `final`, `finally` and `finalize()`? | B | 1.4 |
| 11 | Can you override a static method? What is method hiding? | I | 1.4 |
| 12 | Why is `0.1 + 0.2 == 0.3` false? How should you handle money in Java? | I | 1.3 |
| 13 | Compare the classic `switch` statement with switch expressions. Which types can you switch on? | B | 1.6 |
| 14 | What are the default values in a new array? What is the `Arrays.asList` pitfall? | I | 1.7 |
| 15 | What happens when an `int` overflows? How do `Math.addExact` and `char` arithmetic behave? | I | 1.3 |

## 2. OOP and design (Q16–30)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 16 | Explain the four pillars of OOP with a real example from code you have written. | B | 2.2 |
| 17 | Overloading vs overriding: which is compile-time polymorphism and which is runtime? | B | 2.3 |
| 18 | What are the rules for overriding (access modifier, checked exceptions, covariant return type)? | I | 2.3 |
| 19 | Abstract class vs interface: when do you use each, now that interfaces have default methods? | B | 2.4 |
| 20 | What are default methods? How does Java resolve the diamond problem when two interfaces define the same default? | I | 2.4 |
| 21 | Explain constructor chaining with `this()` and `super()`. Can a constructor be private? Final? | B | 2.1 |
| 22 | In what order do static blocks, instance blocks and constructors run in a parent and child class? | I | 2.1 |
| 23 | Why does Java not support multiple inheritance of classes? | B | 2.4 |
| 24 | Composition vs inheritance: give an example where inheritance breaks (the fragile base class problem). | I | 2.5 |
| 25 | Explain the SOLID principles with a Java example for each. | I | 2.5 |
| 26 | Static nested class vs inner class: how do they differ, and how can an inner class leak memory? | I | 2.6 |
| 27 | Write a thread-safe singleton. How can reflection, serialization or cloning break it? Why is an enum singleton safest? | A | 2.7, 2.10 |
| 28 | When do you use the Builder pattern? How does Lombok `@Builder` implement it? | I | 2.10 |
| 29 | Strategy vs Factory pattern: show how each appears in real application code. | I | 2.10 |
| 30 | Shallow copy vs deep copy. What is wrong with `Cloneable`, and what do you use instead? | I | 2.9 |

## 3. Strings, wrappers, immutability and Object methods (Q31–45)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 31 | Why is `String` immutable? Give at least three reasons. | B | 3.1 |
| 32 | What is the String pool? How many objects does `new String("abc")` create? | B | 3.1 |
| 33 | Explain `==` vs `equals()` for strings, with an example that surprises people. | B | 3.1 |
| 34 | String vs StringBuilder vs StringBuffer: when do you use each? | B | 3.1 |
| 35 | Why is `+` concatenation in a loop slow? What does the compiler generate for `a + b` today? | A | 3.1 |
| 36 | What are autoboxing and unboxing? Show how unboxing can throw a `NullPointerException`. | I | 3.2 |
| 37 | `Integer a = 127, b = 127; a == b` is true. Why is it false for 128? | I | 3.2 |
| 38 | List the methods of `java.lang.Object` and what each one is for. | B | 2.8 |
| 39 | What is the `equals`/`hashCode` contract? What breaks if you override only `equals`? | B | 2.8 |
| 40 | What happens if you use a mutable object as a `HashMap` key and then change it? | I | 2.8 |
| 41 | Comparable vs Comparator. Write a comparator that sorts by department, then salary descending. | B | 2.8 |
| 42 | How do you design an immutable class? Why do you need defensive copies? | I | 2.9 |
| 43 | Is `String` thread-safe? Why are passwords often held in `char[]` instead of `String`? | I | 3.1 |
| 44 | Explain `strip()` vs `trim()`, `isBlank()`, `repeat()` and text blocks. | B | 3.1 |
| 45 | How can `equals` break symmetry with inheritance? Should you use `getClass()` or `instanceof`? | A | 2.8 |

## 4. Collections framework (Q46–65)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 46 | Draw the Collection hierarchy. What is the difference between `Collection` and `Collections`? | B | 3.3 |
| 47 | ArrayList vs LinkedList: compare the time complexity of get, add and remove. | B | 3.4 |
| 48 | How does an ArrayList grow? What are its default capacity and growth factor? | I | 3.4 |
| 49 | How does `HashMap` work internally for `put` and `get`? | B | 3.5 |
| 50 | What happens on a hash collision? When does a bucket turn into a red-black tree? | I | 3.5 |
| 51 | What are load factor and rehashing? Why is HashMap capacity always a power of two? | A | 3.5 |
| 52 | HashMap vs Hashtable vs ConcurrentHashMap. | B | 6.8 |
| 53 | How does ConcurrentHashMap stay thread-safe in Java 8+ without locking the whole map? | A | 6.8 |
| 54 | How is `HashSet` implemented internally? | B | 3.5 |
| 55 | How do TreeMap and TreeSet keep order? Why must the comparator be consistent with `equals`? | I | 3.6 |
| 56 | What is LinkedHashMap? Implement an LRU cache with it. | I | 3.6 |
| 57 | Fail-fast vs fail-safe iterators. What causes `ConcurrentModificationException`? | I | 3.8 |
| 58 | Show three correct ways to remove elements from a list while iterating. | B | 3.8 |
| 59 | `List.of` vs `Arrays.asList` vs `Collections.unmodifiableList`. | I | 3.9 |
| 60 | How does a PriorityQueue work? Use it to find the top K elements. | I | 3.7 |
| 61 | Why prefer ArrayDeque over Stack and LinkedList for stacks and queues? | I | 3.7 |
| 62 | Which maps allow a null key: HashMap, TreeMap, ConcurrentHashMap? Why? | I | 3.6 |
| 63 | When would you use WeakHashMap, IdentityHashMap or EnumMap? | A | 2.7, 3.6 |
| 64 | When is CopyOnWriteArrayList the right choice, and when is it a bad one? | I | 6.8 |
| 65 | Pick a collection for: unique items in insertion order; sorted keys; counting word frequency; a FIFO work queue. | I | 3.10 |

## 5. Generics (Q66–75)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 66 | Why were generics added? What problem do they solve? | B | 3.11 |
| 67 | Write a generic method with a bounded type, e.g. `<T extends Comparable<T>>`. | I | 3.11 |
| 68 | `? extends T` vs `? super T`. Explain PECS with `Collections.copy`. | I | 3.11 |
| 69 | `List<Object>` vs `List<?>` vs raw `List`. | I | 3.11 |
| 70 | What is type erasure? Why can’t you write `new T()` or `obj instanceof List<String>`? | A | 3.11 |
| 71 | Why is `List<Integer>` not a subtype of `List<Number>`, when `Integer[]` is a subtype of `Number[]`? | I | 3.11 |
| 72 | Why won’t two overloads `print(List<String>)` and `print(List<Integer>)` compile? | A | 3.11 |
| 73 | What are bridge methods, and when does the compiler generate them? | A | 3.11 |
| 74 | What are raw types and heap pollution? What does `@SafeVarargs` do? | A | 3.11 |
| 75 | Write a generic method that returns the maximum element of any list. | I | 3.11 |

## 6. Exceptions (Q76–85)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 76 | Draw the exception hierarchy. What is the difference between `Error` and `Exception`? | B | 4.1 |
| 77 | Checked vs unchecked exceptions: which do you use for what? | B | 4.2 |
| 78 | Does `finally` always run? When does it not? What happens if `finally` contains a `return`? | I | 4.3 |
| 79 | How does try-with-resources work? What are suppressed exceptions? | I | 4.3 |
| 80 | `throw` vs `throws`. | B | 4.2 |
| 81 | Write a custom exception. Should it be checked or unchecked? | B | 4.4 |
| 82 | What is exception chaining? Why must you keep the original cause? | I | 4.4 |
| 83 | What exception rules apply when you override a method? | I | 4.2 |
| 84 | Name five common runtime exceptions. What causes `OutOfMemoryError` vs `StackOverflowError`? | I | 4.1 |
| 85 | What are your exception-handling best practices in a layered application? | I | 4.5 |

## 7. Lambdas, streams and Optional (Q86–103)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 86 | What is a functional interface? What does `@FunctionalInterface` add? | B | 5.1 |
| 87 | How does a lambda differ from an anonymous class (meaning of `this`, how it is compiled)? | I | 5.1 |
| 88 | What does “effectively final” mean, and why do lambdas require it? | I | 5.1 |
| 89 | Name the four kinds of method reference, with an example of each. | B | 5.2 |
| 90 | Explain Function, Supplier, Consumer, Predicate, BiFunction and UnaryOperator. | B | 5.2 |
| 91 | How is a Stream different from a Collection? What does lazy evaluation mean here? | B | 5.3 |
| 92 | Intermediate vs terminal operations. Which operations short-circuit? | I | 5.3 |
| 93 | `map` vs `flatMap`, with an example. | B | 5.4 |
| 94 | Count the frequency of each character in a string using streams. | I | 5.5 |
| 95 | Why can `Collectors.toMap` throw `IllegalStateException`? How do you fix it? | I | 5.5 |
| 96 | Write a `reduce` example. When should you use `sum()` or a collector instead? | I | 5.4 |
| 97 | Find the employee with the second-highest salary in each department using streams. | I | 5.7 |
| 98 | When do parallel streams help, and when do they hurt? Which thread pool do they use? | A | 5.7 |
| 99 | Can you reuse a stream after a terminal operation? | B | 5.3 |
| 100 | How should Optional be used? What is the difference between `orElse` and `orElseGet`? | I | 5.6 |
| 101 | Why shouldn’t Optional be used as a field, method parameter or collection element? | I | 5.6 |
| 102 | What is `peek` for? Why are side effects and stateful lambdas dangerous in streams? | A | 5.7 |
| 103 | Explain `Stream.iterate`, `generate`, infinite streams, and `takeWhile`/`dropWhile`. | I | 5.3 |

## 8. Concurrency and multithreading (Q104–125)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 104 | Process vs thread. What are the ways to create a thread in Java? | B | 6.1 |
| 105 | Runnable vs Callable. | B | 6.1 |
| 106 | Name the thread lifecycle states and what moves a thread between them. | B | 6.1 |
| 107 | What is the difference between calling `start()` and calling `run()`? | B | 6.1 |
| 108 | Synchronized method vs synchronized block. Object lock vs class lock. | I | 6.3 |
| 109 | `wait()`/`notify()` vs `sleep()`. Why must `wait()` be called in a loop? | I | 6.3 |
| 110 | What does `volatile` guarantee, and what does it not guarantee? | I | 6.2 |
| 111 | Explain the Java Memory Model and the happens-before relationship. | A | 6.2 |
| 112 | Why is `count++` not thread-safe? Give three ways to fix it. | I | 6.4 |
| 113 | How do AtomicInteger and compare-and-swap (CAS) work? What is the ABA problem? | A | 6.4 |
| 114 | ReentrantLock vs `synchronized`: what extra features does the lock give you? | I | 6.3 |
| 115 | When would you use a ReadWriteLock or StampedLock? | I | 6.3 |
| 116 | What is a deadlock? How do you prevent it, and how do you detect it in production? | I | 6.9 |
| 117 | What is the Executor framework? Why use thread pools instead of `new Thread()`? | B | 6.5 |
| 118 | Explain the `ThreadPoolExecutor` parameters. Why is `Executors.newFixedThreadPool` risky in production? | A | 6.5 |
| 119 | `shutdown()` vs `shutdownNow()`. How do you shut down a pool gracefully? | I | 6.5 |
| 120 | Future vs CompletableFuture. | I | 6.6 |
| 121 | `thenApply` vs `thenCompose` vs `thenCombine`, plus `allOf`. How do you handle errors in a CompletableFuture chain? | A | 6.6 |
| 122 | CountDownLatch vs CyclicBarrier vs Semaphore. | I | 6.7 |
| 123 | What is ThreadLocal? How does it leak memory in thread pools? | A | 6.10 |
| 124 | Implement producer–consumer with a BlockingQueue. | I | 6.7 |
| 125 | What are daemon threads? How does thread interruption work? | I | 6.1 |

## 9. JVM internals, memory and garbage collection (Q126–140)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 126 | Describe the JVM architecture: class loader subsystem, runtime data areas and execution engine. | B | 1.1, 7.1 |
| 127 | Stack vs heap: what lives where? | B | 7.2 |
| 128 | PermGen vs Metaspace: what changed in Java 8, and why? | I | 7.2 |
| 129 | Name the class loaders and explain the parent delegation model. | I | 7.3 |
| 130 | How does garbage collection decide what to collect? What are GC roots? | B | 7.4 |
| 131 | Young vs old generation. Minor GC vs major/full GC. | I | 7.4 |
| 132 | Compare the Parallel, G1 and ZGC collectors. Which would you pick for a low-latency API? | A | 7.5 |
| 133 | Strong, soft, weak and phantom references, with a use case for each. | A | 7.5 |
| 134 | Can a Java program leak memory? Give three realistic examples. | I | 7.8 |
| 135 | A service throws `OutOfMemoryError` in production. Walk through how you diagnose it. | A | 7.8 |
| 136 | CPU is at 100% or requests hang. How do you use thread dumps (jstack, jcmd) to find the cause? | A | 7.8 |
| 137 | What does the JIT compiler do? Explain tiered compilation and escape analysis. | A | 7.6 |
| 138 | Which JVM flags matter most (`-Xms`, `-Xmx`, `MaxRAMPercentage`)? How does the JVM behave in containers? | I | 7.7 |
| 139 | How does serialization work? What are `serialVersionUID` and `transient`? | I | 7.9 |
| 140 | What is reflection? What does it cost, and how do frameworks like Spring use it? | I | 7.9 |

## 10. Modern Java: 17, 21 and 25 LTS (Q141–150)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 141 | What were the headline features of each LTS release: 8, 11, 17, 21 and 25? | B | 8.1 |
| 142 | Where can you use `var`, where can’t you, and what are its pitfalls? | B | 8.2 |
| 143 | What does a `record` generate for you? What are its restrictions? What is a compact constructor? | I | 8.3 |
| 144 | What are sealed classes and interfaces? What problem do they solve? | I | 8.3 |
| 145 | Show pattern matching for `instanceof`, pattern matching for `switch`, and record patterns. | I | 8.3 |
| 146 | What are virtual threads? How do they differ from platform threads? What is pinning? | A | 6.11 |
| 147 | When should you not use virtual threads? Should you pool them? | A | 6.11 |
| 148 | Why replace `Date`/`Calendar` with `java.time`? When do you use Instant, LocalDateTime and ZonedDateTime? | B | 8.4 |
| 149 | What is the Java Platform Module System (JPMS), and what does `module-info.java` declare? | I | 8.5 |
| 150 | What did Java 25 LTS finalise (scoped values, flexible constructor bodies, compact source files and instance main methods, compact object headers)? | A | 8.1 |
