import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 3, sections 3.1–3.2, with Questions from its interview
 * bank, Q31–37 and Q43–44 (ADR-0001). Nothing here may contradict them; new
 * facts go back into them.
 */

const board = boardVisual({
  'why-immutable': {
    title: 'Why String is immutable',
    items: [
      { id: 'pool', name: 'Sharing', detail: 'One pooled instance for many references', tone: 'blue' },
      { id: 'safe', name: 'Safety', detail: 'Paths, URLs and credentials can’t change after checks', tone: 'rose' },
      { id: 'hash', name: 'Cached hash code', detail: 'Fast HashMap keys', tone: 'green' },
      { id: 'threads', name: 'Thread safety', detail: 'For free', tone: 'violet' },
    ],
    caption: 'Since Java 9, compact strings store Latin-1 text one byte per character, roughly halving memory.',
  },
  wrappers: {
    title: 'Boxing traps',
    items: [
      { id: 'npe', name: 'Unboxing null', detail: 'int qty = map.get("apple"): NPE if missing', mark: 'NPE', markTone: 'rose', tone: 'rose' },
      { id: 'cache', name: 'Integer cache', detail: '127 == 127 is true; 128 == 128 is false', mark: 'USE EQUALS', markTone: 'orange', tone: 'orange' },
      { id: 'alloc', name: 'Allocation', detail: 'Boxing in hot loops: use IntStream', tone: 'violet' },
      { id: 'remove', name: 'list.remove(1)', detail: 'Removes index 1, not the value 1', mark: 'INDEX', markTone: 'blue', tone: 'blue' },
    ],
    caption: 'Integer.valueOf caches −128 to 127, so == on wrappers works by accident in that range only.',
  },
})

const flow = cacheFlowVisual({
  pool: {
    title: 'The string pool',
    nodes: [
      { id: 'a', name: 'a = "java"', tone: 'blue' },
      { id: 'pool', name: 'Pool', holds: '"java"', tone: 'green' },
      { id: 'b', name: 'b = "java"', tone: 'blue' },
      { id: 'heap', name: 'Heap', sub: 'new String', holds: '"java"', tone: 'orange' },
    ],
    arrows: [
      { from: 'a', to: 'pool', label: 'literal' },
      { from: 'b', to: 'pool', label: 'same object: a == b' },
      { from: 'b', to: 'heap', label: 'new String("java")', later: true, tone: 'orange' },
    ],
    caption: 'Literals share one pooled object. new String makes a separate one, so == compares the wrong thing.',
  },
})

export const javaStringsAndWrappers: TechnicalTopic = {
  kind: 'technical',
  id: 'java-strings-and-wrappers',
  title: 'Strings and Wrappers',
  summary: 'Why String is immutable, the string pool, building strings efficiently, and boxing traps.',
  steps: [
    {
      id: 'why-immutable',
      heading: 'Why String is immutable',
      explanation:
        'A `String` is an immutable sequence of characters, and that is deliberate. It lets the JVM share instances, keeps checked values (paths, URLs, credentials) from changing afterwards, allows the hash code to be cached, and makes strings thread-safe.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pool',
      heading: 'The string pool',
      explanation:
        'String **literals** are interned: every `"java"` in your code refers to one pooled object. `new String("java")` deliberately creates a separate object, so it creates up to two in total.\n\nThat’s why `==` is the wrong way to compare strings. Constant expressions are joined at compile time, so `"ja" + "va" == "java"` is true, but the same built from a variable isn’t.',
      callout: { kind: 'key-idea', text: 'Always compare strings with equals.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'building',
      heading: 'Building strings',
      explanation:
        'Repeated `+=` in a loop copies the whole string each time: **O(n²)**. A single expression like `a + ":" + b` is fine, because since Java 9 the compiler uses `StringConcatFactory` and sizes the result once.\n\nIn loops, use `StringBuilder`, `String.join` or `Collectors.joining`. `StringBuffer` is the old synchronised version.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `String csv = "";
for (String s : items) csv += s + ",";    // O(n²): copies every time

var sb = new StringBuilder();
for (String s : items) sb.append(s).append(',');
String joined = String.join(",", items);  // or Collectors.joining`,
      },
    },
    {
      id: 'modern-api',
      heading: 'The modern String API',
      explanation:
        '`isBlank()`, `strip()` (Unicode-aware, unlike `trim()`), `repeat(n)`, `lines()` and `formatted(...)` replace many hand-written helpers. **Text blocks** hold multi-line literals such as JSON or SQL.\n\nA password in a `String` stays in memory until GC and may show up in a heap dump, which is why `Console.readPassword()` returns a `char[]` you can wipe.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `String sql = """
    SELECT id, total
    FROM orders
    WHERE status = 'PAID'
    """;
"  ".isBlank();               // true
"ab".repeat(3);               // "ababab"
"Hi %s".formatted(name);

char[] pw = console.readPassword();
try { login(pw); } finally { Arrays.fill(pw, ' '); }`,
      },
    },
    {
      id: 'wrappers',
      heading: 'Wrapper classes and boxing',
      explanation:
        'Generics only hold objects, so each primitive has a wrapper. **Autoboxing** turns `5` into `Integer.valueOf(5)`; unboxing calls `intValue()`.\n\nUnboxing `null` throws a `NullPointerException`. And because of the Integer cache, compare wrappers with `equals`, never `==`.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-str-immutable',
      prompt: 'Which is a reason String is immutable?',
      options: ['Its hash code can be computed once and cached', 'It saves CPU on every append', 'It allows += to be O(1)', 'It lets strings be primitives'],
      answer: 'Its hash code can be computed once and cached',
      explanation: 'Immutability also enables pooling, safety after checks, and thread safety.',
      stepId: 'why-immutable',
    },
    {
      id: 'java-str-eq',
      prompt: 'Why is == wrong for comparing Strings?',
      options: ['It compares references, and equal text may be different objects', 'It is slower than equals', 'It ignores case', 'It throws for null'],
      answer: 'It compares references, and equal text may be different objects',
      explanation: 'Use equals.',
      stepId: 'pool',
    },
    {
      id: 'java-str-new',
      prompt: 'How many objects can new String("java") create?',
      options: ['Up to two: the pooled literal, if new, plus the new String', 'Exactly one', 'None', 'Three'],
      answer: 'Up to two: the pooled literal, if new, plus the new String',
      explanation: 'new deliberately creates a separate object from the pooled literal.',
      stepId: 'pool',
    },
    {
      id: 'java-str-loop',
      prompt: 'Why is s += x inside a loop slow?',
      options: ['Each += copies the whole string: O(n²)', 'Strings are synchronised', 'It triggers garbage collection each time', 'It isn’t'],
      answer: 'Each += copies the whole string: O(n²)',
      explanation: 'Use a StringBuilder or String.join.',
      stepId: 'building',
    },
    {
      id: 'java-str-strip',
      prompt: 'How does strip() differ from trim()?',
      options: ['strip is Unicode-aware', 'strip removes all spaces', 'trim is newer', 'There is no difference'],
      answer: 'strip is Unicode-aware',
      explanation: 'trim only removes characters up to the space code point.',
      stepId: 'modern-api',
    },
    {
      id: 'java-str-password',
      prompt: 'Why does Console.readPassword() return a char[] rather than a String?',
      options: ['You can wipe a char[] after use; a String stays in memory until GC', 'char[] is encrypted', 'Strings can’t hold symbols', 'It is faster to compare'],
      answer: 'You can wipe a char[] after use; a String stays in memory until GC',
      explanation: 'A String might appear in a heap dump.',
      stepId: 'modern-api',
    },
    {
      id: 'java-str-cache',
      prompt: 'Integer a = 128, b = 128. What is a == b?',
      options: ['false', 'true', 'It doesn’t compile', 'It throws'],
      answer: 'false',
      explanation: 'Only −128 to 127 are cached. Compare wrappers with equals.',
      stepId: 'wrappers',
    },
    {
      id: 'java-str-unbox-null',
      prompt: 'int qty = stockMap.get("apple") and the key is missing. What happens?',
      options: ['NullPointerException from unboxing null', 'qty is 0', 'qty is -1', 'A compile error'],
      answer: 'NullPointerException from unboxing null',
      explanation: 'Use getOrDefault, or keep it as an Integer and check.',
      stepId: 'wrappers',
    },
  ],
}
