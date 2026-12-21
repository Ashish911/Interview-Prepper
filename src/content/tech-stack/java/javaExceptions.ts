import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 4, with Questions from its interview bank, Q76–85
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  hierarchy: {
    title: 'The Throwable family',
    layers: [
      { id: 'throwable', name: 'Throwable', note: 'Message, cause, stack trace', tone: 'paper' },
      { id: 'error', name: 'Error', note: 'OutOfMemoryError, StackOverflowError: don’t catch', tone: 'rose' },
      { id: 'exception', name: 'Exception', note: 'Checked: the compiler insists', tone: 'orange' },
      { id: 'runtime', name: 'RuntimeException', note: 'Unchecked: programming errors', tone: 'blue', focus: true },
    ],
    caption: 'RuntimeException and everything below it is unchecked; every other Exception is checked.',
  },
})

const board = boardVisual({
  habits: {
    title: 'Habits in a layered app',
    items: [
      { id: 'swallow', name: 'Never swallow', detail: 'An empty catch hides failures', tone: 'rose' },
      { id: 'translate', name: 'Translate at boundaries', detail: 'Data → domain → HTTP, centrally', tone: 'blue' },
      { id: 'log', name: 'Log once', detail: 'Where it’s finally handled', tone: 'violet' },
      { id: 'flow', name: 'Not for control flow', detail: 'Stack traces are expensive: return Optional', tone: 'orange' },
      { id: 'expose', name: 'Never expose traces', detail: 'Consistent errors out; details in logs', tone: 'green' },
    ],
    caption: 'Also fail fast on bad input, and restore the interrupt flag when catching InterruptedException.',
  },
})

export const javaExceptions: TechnicalTopic = {
  kind: 'technical',
  id: 'java-exceptions',
  title: 'Handling Failure',
  summary: 'The exception hierarchy, checked against unchecked, finally and try-with-resources, and good habits.',
  steps: [
    {
      id: 'hierarchy',
      heading: 'The exception model',
      explanation:
        'Java creates a `Throwable` with a message, an optional **cause** and a stack trace, and unwinds until a matching `catch`. **Errors** are JVM or environment problems you usually can’t recover from.\n\nA `StackOverflowError` is nearly always runaway recursion. An `OutOfMemoryError`’s message names the exhausted area. Since Java 14, an NPE says exactly what was null.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'checked',
      heading: 'Checked and unchecked',
      explanation:
        'For a **checked** exception, the compiler forces callers to catch it or declare it with `throws`. **Unchecked** exceptions signal programming errors and broken preconditions.\n\nModern Java and Spring lean unchecked: checked exceptions don’t fit lambdas, force every layer to mention them, and leak details. Spring turns JDBC’s checked `SQLException` into its unchecked `DataAccessException` for exactly this.',
      callout: { kind: 'key-idea', text: 'Reserve checked exceptions for conditions a caller can realistically recover from.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `void load(Path p) throws IOException {     // throws: declares it may escape
    if (p == null) throw new IllegalArgumentException("path"); // throw: raises now
    Files.readString(p);
}

orders.forEach(o -> save(o));   // if save throws a checked exception,
                                // this lambda won't compile`,
      },
    },
    {
      id: 'finally',
      heading: 'finally and its traps',
      explanation:
        '`finally` runs however `try` and `catch` end, unless the JVM halts, the thread never leaves the `try`, or a daemon thread is cut off at exit.\n\nNever `return` from `finally`: it overrides the `try`’s return and **silently discards** any exception in flight. And a value returned from `try` is captured **before** `finally` runs.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `int f() {
    int x = 1;
    try { return x; }          // 1 is captured here
    finally { x = 2; }         // doesn't change the result: returns 1
}

int g() {
    try { throw new IllegalStateException(); }
    finally { return 0; }      // the exception is silently lost
}`,
      },
    },
    {
      id: 'twr',
      heading: 'try-with-resources',
      explanation:
        'Anything `AutoCloseable` declared in the header is closed automatically, in **reverse** order, however the block exits.\n\nIf the body throws and `close()` throws too, the body’s exception wins and the close failure is attached as **suppressed**. The old `try/finally` style lost the original and hid the real cause.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `try (var in = Files.newBufferedReader(path);
     var out = Files.newBufferedWriter(target)) {
    in.lines().map(String::strip).forEach(line -> write(out, line));
}   // out closes, then in, even on an exception

try { fetchAll(); }
catch (IOException | TimeoutException e) { retryLater(e); }   // multi-catch`,
      },
    },
    {
      id: 'custom',
      heading: 'Your own exceptions',
      explanation:
        'Create one when callers must tell a condition apart, such as `OrderNotFoundException`, which the web layer maps to 404. In Spring, extend `RuntimeException`.\n\nWhen translating a low-level exception, **always pass the original as the cause**: the `Caused by:` line is often the only clue in production.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public class OrderNotFoundException extends RuntimeException {
    private final long orderId;
    public OrderNotFoundException(long orderId) {
        super("Order " + orderId + " not found");
        this.orderId = orderId;
    }
}

throw new PaymentFailedException("Charge failed for order " + id, e); // keep the cause`,
      },
    },
    {
      id: 'habits',
      heading: 'Exceptions in a layered app',
      explanation:
        'Catch specific types where you can act, and let the rest propagate. Data access throws data exceptions, services throw domain exceptions, and the web layer turns them into HTTP responses in **one** place.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-exc-error',
      prompt: 'Should application code catch OutOfMemoryError?',
      options: ['No, except perhaps to log at the very top of a thread', 'Yes, and retry', 'Yes, and continue normally', 'It can’t be caught'],
      answer: 'No, except perhaps to log at the very top of a thread',
      explanation: 'Errors are JVM or environment problems you usually can’t recover from.',
      stepId: 'hierarchy',
    },
    {
      id: 'java-exc-unchecked',
      prompt: 'Which of these is unchecked?',
      options: ['IllegalArgumentException', 'IOException', 'SQLException', 'TimeoutException'],
      answer: 'IllegalArgumentException',
      explanation: 'It extends RuntimeException.',
      stepId: 'checked',
    },
    {
      id: 'java-exc-spring',
      prompt: 'Why does Spring wrap SQLException in DataAccessException?',
      options: ['To turn a checked exception into an unchecked one every layer needn’t declare', 'To hide the SQL', 'For performance', 'To retry automatically'],
      answer: 'To turn a checked exception into an unchecked one every layer needn’t declare',
      explanation: 'Checked exceptions leak details and don’t fit lambdas.',
      stepId: 'checked',
    },
    {
      id: 'java-exc-finally-return',
      prompt: 'try { return x; } finally { x = 2; } with x = 1. What is returned?',
      options: ['1', '2', 'It doesn’t compile', 'It throws'],
      answer: '1',
      explanation: 'The return value is captured before finally runs.',
      stepId: 'finally',
    },
    {
      id: 'java-exc-return-in-finally',
      prompt: 'What does return inside finally do to an exception thrown in try?',
      options: ['Silently discards it', 'Rethrows it after returning', 'Wraps it', 'Nothing: it still propagates'],
      answer: 'Silently discards it',
      explanation: 'Never return from finally.',
      stepId: 'finally',
    },
    {
      id: 'java-exc-suppressed',
      prompt: 'In try-with-resources, the body throws and close() throws too. Which exception do you get?',
      options: ['The body’s, with the close failure attached as suppressed', 'close()’s', 'Both, as a list', 'Neither'],
      answer: 'The body’s, with the close failure attached as suppressed',
      explanation: 'Read them with getSuppressed().',
      stepId: 'twr',
    },
    {
      id: 'java-exc-close-order',
      prompt: 'In what order are try-with-resources resources closed?',
      options: ['Reverse order of declaration', 'Declaration order', 'Random', 'Only the first is closed'],
      answer: 'Reverse order of declaration',
      explanation: 'The writer closes before the reader it depends on.',
      stepId: 'twr',
    },
    {
      id: 'java-exc-cause',
      prompt: 'Why pass the original exception as the cause when translating?',
      options: ['The Caused by: line is often the only clue to the real problem', 'The compiler requires it', 'It makes the exception checked', 'It speeds up logging'],
      answer: 'The Caused by: line is often the only clue to the real problem',
      explanation: 'Otherwise the stack trace ends at your wrapper.',
      stepId: 'custom',
    },
    {
      id: 'java-exc-log-once',
      prompt: 'What’s wrong with logging and rethrowing at every layer?',
      options: ['The same stack trace is printed many times', 'It loses the exception', 'It makes exceptions checked', 'Nothing'],
      answer: 'The same stack trace is printed many times',
      explanation: 'Log once, where the exception is finally handled.',
      stepId: 'habits',
    },
  ],
}
