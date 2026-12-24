import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 8, with Questions from its interview bank, Q141–150
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const timeline = timelineVisual({
  lts: {
    title: 'LTS releases',
    ends: ['2014', '2025'],
    events: [
      { id: 'j8', at: 0.02, label: 'Java 8', detail: 'lambdas, streams', tone: 'paper' },
      { id: 'j11', at: 0.36, label: 'Java 11', detail: 'HttpClient', tone: 'blue' },
      { id: 'j17', at: 0.64, label: 'Java 17', detail: 'records, sealed', tone: 'violet' },
      { id: 'j21', at: 0.82, label: 'Java 21', detail: 'virtual threads', tone: 'green' },
      { id: 'j25', at: 0.98, label: 'Java 25', detail: 'scoped values', tone: 'orange' },
    ],
    caption: 'A feature release every March and September, and an LTS every two years. Java 17 is the minimum for Spring Boot 3 and 4.',
  },
})

const board = boardVisual({
  time: {
    title: 'java.time types',
    items: [
      { id: 'instant', name: 'Instant', detail: 'A point on the UTC timeline: store these', mark: 'STORE', markTone: 'green', tone: 'green' },
      { id: 'local', name: 'LocalDate', detail: 'Birthdays, due dates', tone: 'blue' },
      { id: 'ldt', name: 'LocalDateTime', detail: 'No zone: rarely right for events', mark: 'CAREFUL', markTone: 'rose', tone: 'rose' },
      { id: 'zoned', name: 'ZonedDateTime', detail: 'Australia/Melbourne, with DST rules', tone: 'violet' },
      { id: 'offset', name: 'OffsetDateTime', detail: 'Fixed offset: API payloads, DB columns', tone: 'orange' },
    ],
    caption: 'Inject a java.time.Clock instead of calling Instant.now(), so tests can fix the time.',
  },
  var: {
    title: 'Where var works',
    items: [
      { id: 'locals', name: 'Locals with initialisers', mark: 'YES', markTone: 'green', tone: 'green' },
      { id: 'loops', name: 'Loops, try-with-resources', mark: 'YES', markTone: 'green', tone: 'green' },
      { id: 'lambda', name: 'Lambda parameters', mark: 'YES', markTone: 'green', tone: 'green' },
      { id: 'fields', name: 'Fields, parameters, returns', mark: 'NO', markTone: 'rose', tone: 'rose' },
      { id: 'null', name: 'Uninitialised, or = null', mark: 'NO', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'var list = new ArrayList<>() infers ArrayList<Object>. Use var where the type is obvious.',
  },
})

export const javaModernPlatform: TechnicalTopic = {
  kind: 'technical',
  id: 'java-modern-platform',
  title: 'The Modern Platform',
  summary: 'How Java evolved, var, records, sealed types and pattern matching, java.time and modules.',
  steps: [
    {
      id: 'lts',
      heading: 'How Java has evolved',
      explanation:
        'Most companies run **LTS** releases. 8 brought lambdas, streams and `java.time`; 17 records, sealed classes and switch expressions; 21 virtual threads and pattern matching for `switch`; 25 scoped values, flexible constructor bodies and compact source files.\n\nJava 25’s **compact object headers** shrink each header to 8 bytes on 64-bit JVMs (`-XX:+UseCompactObjectHeaders`).',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'var',
      heading: 'var',
      explanation:
        '`var` (Java 10) infers a local’s type from its initialiser. The variable is still **statically typed**. The pitfalls are readability and inference: `var user = service.load(id)` hides the type from a reader.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'records',
      heading: 'Records',
      explanation:
        'A **record** is a transparent carrier of immutable data. From one line the compiler generates a `final` class, `private final` fields, a canonical constructor, accessors, and `equals`, `hashCode` and `toString` over every component. A **compact constructor** validates or normalises.\n\nRecords can’t extend a class or add instance fields, and their immutability is shallow. Great DTOs and map keys; poor JPA entities.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public record Money(BigDecimal amount, String currency) {
    public Money {
        if (amount.signum() < 0) throw new IllegalArgumentException("negative amount");
        currency = currency.toUpperCase();
    }
    public Money plus(Money other) {
        return new Money(amount.add(other.amount), currency);
    }
}`,
      },
    },
    {
      id: 'sealed',
      heading: 'Sealed types and pattern matching',
      explanation:
        'A **sealed** type lists exactly which types may implement it, so a `switch` over it is **exhaustive** with no `default`. Add a fourth result and every switch that misses it stops compiling.\n\nCases run top to bottom, can deconstruct records, and take `when` guards. Together these give Java algebraic data types, replacing `instanceof` chains and the Visitor pattern.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public sealed interface PaymentResult permits Approved, Declined, Pending {}
public record Approved(String transactionId) implements PaymentResult {}
public record Declined(String reason) implements PaymentResult {}
public record Pending(Instant retryAt) implements PaymentResult {}

String message = switch (result) {
    case Approved a -> "Paid: " + a.transactionId();
    case Declined(String reason) when reason.contains("fraud") -> "Held for review";
    case Declined(var reason) -> "Declined: " + reason;
    case Pending p -> "Retrying at " + p.retryAt();
};`,
      },
    },
    {
      id: 'time',
      heading: 'Dates and times with java.time',
      explanation:
        'The old `Date` and `Calendar` are mutable and confusing: months start at zero, and `Date` is really an instant. `java.time` (Java 8) replaced them with immutable, thread-safe types, each with one clear meaning.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'modules',
      heading: 'Modules',
      explanation:
        'The module system (Java 9) groups packages into modules with explicit dependencies and **strong encapsulation**: non-exported packages are hidden, even their public classes. `jlink` builds small custom runtimes.\n\nThe JDK is modular, which is why reflective access to its internals needs `--add-opens`. Most Spring Boot apps still run on the classpath.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `module com.acme.orders {
    requires java.sql;
    exports com.acme.orders.api;                                  // visible to others
    opens com.acme.orders.model to com.fasterxml.jackson.databind; // reflection for JSON
}`,
      },
    },
  ],
  questions: [
    {
      id: 'java-modern-lts',
      prompt: 'Which LTS release made virtual threads final?',
      options: ['Java 21', 'Java 17', 'Java 11', 'Java 25'],
      answer: 'Java 21',
      explanation: 'It also brought pattern matching for switch and sequenced collections.',
      stepId: 'lts',
    },
    {
      id: 'java-modern-var-static',
      prompt: 'Is a variable declared with var dynamically typed?',
      options: ['No: it is still statically typed, inferred from the initialiser', 'Yes', 'Only in lambdas', 'Only for primitives'],
      answer: 'No: it is still statically typed, inferred from the initialiser',
      explanation: 'var just saves typing.',
      stepId: 'var',
    },
    {
      id: 'java-modern-var-field',
      prompt: 'Can you use var for a field?',
      options: ['No: only locals, loop variables, try-with-resources and lambda parameters', 'Yes', 'Only for static fields', 'Only in records'],
      answer: 'No: only locals, loop variables, try-with-resources and lambda parameters',
      explanation: 'Not for fields, parameters, return types or uninitialised variables.',
      stepId: 'var',
    },
    {
      id: 'java-modern-record-gen',
      prompt: 'What does a record generate?',
      options: ['Private final fields, a canonical constructor, accessors, equals, hashCode and toString', 'Setters', 'A builder', 'A no-argument constructor'],
      answer: 'Private final fields, a canonical constructor, accessors, equals, hashCode and toString',
      explanation: 'A compact constructor can validate the inputs.',
      stepId: 'records',
    },
    {
      id: 'java-modern-record-jpa',
      prompt: 'Why are records poor JPA entities?',
      options: ['JPA needs mutable state and proxies; records are final and immutable', 'Records can’t have fields', 'JPA forbids constructors', 'They aren’t serialisable'],
      answer: 'JPA needs mutable state and proxies; records are final and immutable',
      explanation: 'They make excellent DTOs instead.',
      stepId: 'records',
    },
    {
      id: 'java-modern-sealed',
      prompt: 'Why does a switch over a sealed interface need no default?',
      options: ['The compiler knows every permitted subtype, so it can check exhaustiveness', 'default is forbidden', 'Sealed types have one subtype', 'It always needs one'],
      answer: 'The compiler knows every permitted subtype, so it can check exhaustiveness',
      explanation: 'Adding a subtype breaks every switch that misses it.',
      stepId: 'sealed',
    },
    {
      id: 'java-modern-instant',
      prompt: 'Which java.time type should you store for when something happened?',
      options: ['Instant', 'LocalDateTime', 'LocalDate', 'Date'],
      answer: 'Instant',
      explanation: 'LocalDateTime has no zone, so it can’t be placed on the timeline.',
      stepId: 'time',
    },
    {
      id: 'java-modern-clock',
      prompt: 'How do you make time-dependent code testable?',
      options: ['Inject a java.time.Clock instead of calling Instant.now()', 'Use System.currentTimeMillis()', 'Mock the OS clock', 'Sleep in tests'],
      answer: 'Inject a java.time.Clock instead of calling Instant.now()',
      explanation: 'Tests can then fix the time.',
      stepId: 'time',
    },
    {
      id: 'java-modern-add-opens',
      prompt: 'Why do --add-opens flags appear after upgrading Java?',
      options: ['The JDK is modular and blocks deep reflection into its internals', 'Old jars are corrupt', 'The heap layout changed', 'They are for performance'],
      answer: 'The JDK is modular and blocks deep reflection into its internals',
      explanation: 'Libraries reflecting into JDK packages need them opened.',
      stepId: 'modules',
    },
  ],
}
