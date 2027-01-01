import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 1, with Questions from its interview bank, Q1–15
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const timeline = timelineVisual({
  journey: {
    title: 'From source to machine code',
    ends: ['.java', 'native code'],
    events: [
      { id: 'javac', at: 0.04, label: 'javac', detail: 'source → bytecode', tone: 'blue' },
      { id: 'load', at: 0.22, label: 'load', detail: 'class loader', tone: 'violet' },
      { id: 'link', at: 0.4, label: 'link', detail: 'verify, resolve', tone: 'violet' },
      { id: 'init', at: 0.56, label: 'initialise', detail: 'static blocks once', tone: 'green' },
      { id: 'interp', at: 0.74, label: 'interpret', detail: 'and profile', tone: 'orange' },
      { id: 'jit', at: 0.94, label: 'JIT: C1, C2', detail: 'hot code', tone: 'rose' },
    ],
    caption: 'Only the second stage depends on the OS and CPU, so the same .class files run anywhere a JVM exists.',
  },
})

const stack = stackVisual({
  toolkit: {
    title: 'JVM, JRE and JDK',
    layers: [
      { id: 'jvm', name: 'JVM', note: 'The engine that runs bytecode', tone: 'blue', size: 0.5 },
      { id: 'jre', name: 'JRE', note: 'JVM + standard library; not shipped since 11', tone: 'violet', size: 0.75, dim: true },
      { id: 'jdk', name: 'JDK', note: 'Runtime + javac, jar, jshell, jcmd, jstack', tone: 'green', size: 1, focus: true },
    ],
    caption: 'The JDK is the full kit for developers. The JRE no longer ships on its own.',
  },
})

const board = boardVisual({
  visibility: {
    title: 'Who can see it',
    items: [
      { id: 'private', name: 'private', detail: 'The same class only', holds: '1', tone: 'rose' },
      { id: 'package', name: '(none): package-private', detail: 'Classes in the same package', holds: '2', tone: 'orange' },
      { id: 'protected', name: 'protected', detail: 'Same package, plus subclasses anywhere', holds: '3', tone: 'violet' },
      { id: 'public', name: 'public', detail: 'Everyone', holds: '4', tone: 'green' },
    ],
    caption: 'Default to private fields and package-private classes. A smaller public surface is easier to change.',
  },
  primitives: {
    title: 'Primitive traps',
    items: [
      { id: 'narrow', name: '(byte) 200', detail: 'Keeps the low 8 bits: -56', mark: '-56', markTone: 'rose', tone: 'rose' },
      { id: 'overflow', name: 'MAX_VALUE + 1', detail: 'Wraps silently to MIN_VALUE', mark: 'WRAPS', markTone: 'rose', tone: 'orange' },
      { id: 'long', name: 'long t = a * b', detail: 'int multiply overflows before widening', mark: 'BUG', markTone: 'rose', tone: 'violet' },
      { id: 'float', name: '0.1 + 0.2', detail: '0.30000000000000004: never for money', mark: 'INEXACT', markTone: 'orange', tone: 'blue' },
      { id: 'bigdecimal', name: 'new BigDecimal("19.99")', detail: 'From a String; compare with compareTo', mark: 'MONEY', markTone: 'green', tone: 'green' },
    ],
    caption: 'Write (long) a * b, or Math.multiplyExact to get an exception instead of a wrong number.',
  },
})

export const javaHowJavaRuns: TechnicalTopic = {
  kind: 'technical',
  id: 'java-how-java-runs',
  title: 'How Java Runs',
  summary: 'Bytecode and the JVM, packages and visibility, primitives and overflow, static and final, pass-by-value.',
  steps: [
    {
      id: 'journey',
      heading: 'The journey of a Java program',
      explanation:
        '`javac` compiles source into **bytecode** for an imaginary stack machine. The JVM then **loads** the class, **links** it (the verifier checks the bytecode is safe), **initialises** it, and **interprets** it while counting how often each method runs.\n\nOnce a method is hot, the **JIT** compiles it to native code: C1 quickly first, then C2 heavily optimised from the profile.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'bytecode',
      heading: 'Seeing the bytecode',
      explanation: '`javap -c` shows the stack-machine instructions: push both arguments, add them, return the top of the stack.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `$ javac Greeter.java && javap -c Greeter
  static int add(int, int);
    Code:
       0: iload_0    // push a onto the operand stack
       1: iload_1    // push b
       2: iadd       // pop two ints, push their sum
       3: ireturn    // return the int on top`,
      },
    },
    {
      id: 'toolkit',
      heading: 'JVM, JRE and JDK',
      explanation:
        'The **JVM** is the engine. The **JRE** was the JVM plus the standard library, packaged to run programs, and hasn’t shipped separately since Java 11. The **JDK** is the full developer kit: the runtime plus `javac`, `jar`, `jshell`, `jcmd`, `jstack`, `jlink` and more.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'visibility',
      heading: 'main, packages and visibility',
      explanation:
        '`public static void main(String[] args)` is `public` so the launcher can call it, `static` because no object exists yet, and `void` because the exit code comes from `System.exit`. Java 25 finalised **compact source files**: `void main() { IO.println("Hello"); }`.\n\nPackages map to folders and are the unit of visibility.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'primitives',
      heading: 'Primitives and their traps',
      explanation:
        'Primitives hold the value directly; references point to heap objects and default to `null`. Fields get defaults, but **local variables** must be assigned before use.\n\nWidening is automatic. Narrowing needs a cast and keeps only the **low-order bits**. Overflow **wraps silently**. Floating point is binary, so use `BigDecimal` from a `String`, or `long` cents, for money.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'static-final',
      heading: 'static and final',
      explanation:
        'A **static** member belongs to the class, shared by every instance; a static method has no `this`. Static methods are bound by the **declared** type, so a subclass’s same-signature static method **hides** the parent’s rather than overriding it.\n\n`final` means assigned once: a final reference can’t move, but its object can still change. Don’t confuse it with `finally` or the deprecated `finalize()`.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `class Parent { static String who() { return "parent"; } }
class Child extends Parent { static String who() { return "child"; } }

Parent p = new Child();
p.who();               // "parent": static methods are hidden, not overridden

final List<String> names = new ArrayList<>();
names.add("Ada");      // fine: the object can change
names = List.of();     // compile error: the reference can't`,
      },
    },
    {
      id: 'pass-by-value',
      heading: 'Java passes everything by value',
      explanation:
        'For an object argument, the value copied is the **reference**. So a method can change the object the caller passed, but can’t make the caller’s variable point somewhere else.\n\nAlso: `==` on objects compares **references**; `&&` and `||` short-circuit; integer division truncates toward zero; and `%` takes the sign of the left operand.',
      callout: { kind: 'key-idea', text: 'This model explains defensive copying and why lambdas capture values.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `void rename(Customer c)  { c.setName("Bob"); }         // caller sees "Bob"
void replace(Customer c) { c = new Customer("Eve"); }  // caller sees no change`,
      },
    },
    {
      id: 'switch-arrays',
      heading: 'Modern switch and arrays',
      explanation:
        '**Switch expressions** (Java 14) never fall through, can share labels, produce a value, and must be exhaustive.\n\nArrays are **covariant**: a `String[]` can sit in an `Object[]` variable, so storing an `Integer` fails only at runtime with `ArrayStoreException`. `Arrays.asList` returns a **fixed-size view**: `set` writes through, `add` and `remove` throw.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `int shippingDays = switch (region) {
    case VIC, NSW, ACT -> 2;
    case QLD, SA -> 3;
    case WA, NT, TAS -> { int base = 5; yield remote ? base + 2 : base; }
};

Object[] objs = new String[1];
objs[0] = 42;                          // ArrayStoreException at runtime
Arrays.asList(new int[]{1, 2}).size(); // 1: the int[] itself`,
      },
    },
  ],
  questions: [
    {
      id: 'java-run-portable',
      prompt: 'Why can the same .class files run on Windows and Linux?',
      options: ['javac compiles for every platform at once', 'Java is interpreted line by line from source', 'Bytecode targets the JVM; only the JVM depends on the OS and CPU', 'The OS translates Java automatically'],
      answer: 'Bytecode targets the JVM; only the JVM depends on the OS and CPU',
      explanation: 'javac produces bytecode; a JVM on each platform runs it.',
      stepId: 'journey',
    },
    {
      id: 'java-run-jit',
      prompt: 'What does the JIT compiler do?',
      options: ['Verifies bytecode is safe', 'Loads classes from jars', 'Compiles hot methods to native code: C1 first, then C2 using the profile', 'Compiles source to bytecode'],
      answer: 'Compiles hot methods to native code: C1 first, then C2 using the profile',
      explanation: 'javac makes bytecode; the JIT turns hot bytecode into machine code at runtime.',
      stepId: 'journey',
    },
    {
      id: 'java-run-jdk',
      prompt: 'What is the difference between the JDK and the JVM?',
      options: ['The JVM includes javac', 'They are the same', 'The JDK runs only in IDEs', 'The JDK is the developer kit: the runtime plus tools such as javac'],
      answer: 'The JDK is the developer kit: the runtime plus tools such as javac',
      explanation: 'The JVM is the engine; the JRE no longer ships separately.',
      stepId: 'toolkit',
    },
    {
      id: 'java-run-protected',
      prompt: 'Who can see a protected member?',
      options: ['Everyone', 'Only the same class', 'The same package, plus subclasses anywhere', 'Only subclasses'],
      answer: 'The same package, plus subclasses anywhere',
      explanation: 'No modifier means package-private: the same package only.',
      stepId: 'visibility',
    },
    {
      id: 'java-run-byte',
      prompt: 'What is (byte) 200?',
      options: ['-56', 'A compile error', '200', '127'],
      answer: '-56',
      explanation: 'Narrowing keeps the low 8 bits, and as a signed byte the top bit means negative.',
      stepId: 'primitives',
    },
    {
      id: 'java-run-long-overflow',
      prompt: 'int a and b are large. Why can long total = a * b still be wrong?',
      options: ['It can’t: long is always safe', 'Java rounds the result', 'long can’t hold products', 'The int multiplication overflows before the result is widened to long'],
      answer: 'The int multiplication overflows before the result is widened to long',
      explanation: 'Write (long) a * b, or Math.multiplyExact.',
      stepId: 'primitives',
    },
    {
      id: 'java-run-bigdecimal-equals',
      prompt: 'Why compare BigDecimal values with compareTo rather than equals?',
      options: ['equals is slower', 'compareTo rounds', 'equals also compares scale, so 2.0 and 2.00 aren’t equal', 'equals compares references'],
      answer: 'equals also compares scale, so 2.0 and 2.00 aren’t equal',
      explanation: 'Create BigDecimal from a String, too, never from a double.',
      stepId: 'primitives',
    },
    {
      id: 'java-run-static-hide',
      prompt: 'Parent p = new Child(); p.staticMethod(). Which version runs?',
      options: ['It won’t compile', 'Parent’s: static methods are bound by the declared type', 'Child’s', 'Both'],
      answer: 'Parent’s: static methods are bound by the declared type',
      explanation: 'A subclass’s static method hides the parent’s; it doesn’t override it.',
      stepId: 'static-final',
    },
    {
      id: 'java-run-pass',
      prompt: 'Is Java pass-by-reference for objects?',
      options: ['Only for Strings', 'Yes, for all objects', 'No: everything is pass-by-value, and for objects the value is the reference', 'Only for arrays'],
      answer: 'No: everything is pass-by-value, and for objects the value is the reference',
      explanation: 'A method can change the object but can’t repoint the caller’s variable.',
      stepId: 'pass-by-value',
    },
    {
      id: 'java-run-aslist',
      prompt: 'What happens when you call add on the list returned by Arrays.asList?',
      options: ['ArrayStoreException', 'UnsupportedOperationException: it is a fixed-size view', 'It adds the element', 'It copies the array first'],
      answer: 'UnsupportedOperationException: it is a fixed-size view',
      explanation: 'set works and writes through to the array.',
      stepId: 'switch-arrays',
    },
  ],
}
