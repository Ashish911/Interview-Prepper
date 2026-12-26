import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 3, section 3.11, with Questions from its interview bank,
 * Q66–75 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const compare = compareVisual({
  pecs: {
    title: 'PECS',
    sides: [{ name: '? extends T', holds: 'P', tone: 'blue' }, { name: '? super T', holds: 'C', tone: 'green' }],
    rows: [
      { id: 'role', label: 'Role', values: ['Producer', 'Consumer'] },
      { id: 'read', label: 'Read gives', values: ['T', 'Object only'], win: 0 },
      { id: 'write', label: 'Can add a T?', values: ['No', 'Yes'], win: 1 },
      { id: 'example', label: 'In copy(dest, src)', values: ['src', 'dest'] },
    ],
    caption: 'Producer extends, Consumer super. List<? extends Number> might really be a List<Double>.',
  },
})

const board = boardVisual({
  erasure: {
    title: 'What erasure costs',
    items: [
      { id: 'new', name: 'No new T() or new T[10]', detail: 'Pass a Class<T> or a Supplier<T>', mark: 'NO', markTone: 'rose', tone: 'rose' },
      { id: 'instanceof', name: 'No instanceof List<String>', mark: 'NO', markTone: 'rose', tone: 'orange' },
      { id: 'prims', name: 'No List<int>', detail: 'Primitives can’t be type arguments', mark: 'NO', markTone: 'rose', tone: 'violet' },
      { id: 'clash', name: 'Overloads clash', detail: 'print(List<String>) vs print(List<Integer>)', mark: 'CLASH', markTone: 'rose', tone: 'blue' },
      { id: 'bridge', name: 'Bridge methods', detail: 'compareTo(Object) generated for you', mark: 'SYNTHETIC', markTone: 'muted', tone: 'paper' },
    ],
    caption: 'List<String> and List<Integer> are the same ArrayList class at runtime.',
  },
})

export const javaGenerics: TechnicalTopic = {
  kind: 'technical',
  id: 'java-generics',
  title: 'Generics',
  summary: 'Why generics exist, bounds, invariance and PECS wildcards, type erasure and heap pollution.',
  steps: [
    {
      id: 'why',
      heading: 'Why generics exist',
      explanation:
        'Before Java 5, collections held plain `Object`s. Every read needed a cast, and a wrong type surfaced only at runtime as a `ClassCastException`, often far from the mistake. Generics let the **compiler** check types and remove the casts.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `List names = new ArrayList();          // raw, pre-Java 5 style
names.add(42);
String s = (String) names.get(0);      // ClassCastException at runtime

List<String> typed = new ArrayList<>();
typed.add(42);                         // compile error: caught early`,
      },
    },
    {
      id: 'bounds',
      heading: 'Generic types, methods and bounds',
      explanation:
        'A class declares type parameters (`class Box<T>`); a method declares its own before the return type. **Bounds** restrict them. The JDK’s own `Collections.max` accepts any list of mutually comparable elements.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `static <T> List<T> repeat(T item, int n) { ... }

static <T extends Comparable<? super T>> T max(List<? extends T> list) { ... }`,
      },
    },
    {
      id: 'invariance',
      heading: 'Generics are invariant',
      explanation:
        'A `List<Integer>` is **not** a `List<Number>`. If it were, you could add a `Double` to a list of integers through the `List<Number>` reference.\n\nArrays are covariant, which is exactly why they fail at runtime with `ArrayStoreException` instead of at compile time.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `List<Integer> ints = new ArrayList<>();
List<Number> nums = ints;   // compile error, and for good reason:
nums.add(3.14);             // …a Double inside a List<Integer>`,
      },
    },
    {
      id: 'pecs',
      heading: 'Wildcards and PECS',
      explanation:
        '**Producer `extends`, Consumer `super`.** `List<? extends Number>` produces numbers: you can read them but not add. `List<? super Integer>` consumes integers: you can add them, but reads give only `Object`. `Collections.copy(List<? super T> dest, List<? extends T> src)` shows both.\n\n`List<?>` is a list of some unknown type. A **raw** `List` switches checking off entirely.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'erasure',
      heading: 'Type erasure',
      explanation:
        'Generics exist only at **compile time**. The compiler checks types, inserts casts, then erases type parameters to their bounds. That kept old and new bytecode compatible, at a price.\n\nDeclared types do survive in the class file, which is how Jackson’s `TypeReference<List<User>>` and Spring’s `ParameterizedTypeReference` recover them.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'heap-pollution',
      heading: 'Heap pollution',
      explanation:
        'Heap pollution is a variable of a parameterised type pointing at something of the wrong type, usually through raw types or unchecked casts. The failure then appears somewhere unrelated.\n\nGeneric varargs (`T... items`) can cause it, so the compiler warns. `@SafeVarargs` says your method neither stores nor exposes the array.',
      callout: { kind: 'watch-out', text: 'A raw type or an unchecked cast moves the ClassCastException somewhere far away.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `List<String> strings = new ArrayList<>();
List raw = strings;
raw.add(42);                    // unchecked: compiles with a warning
String s = strings.get(0);      // ClassCastException, far from the cause

@SafeVarargs
static <T> List<T> listOf(T... items) { return List.of(items); }`,
      },
    },
  ],
  questions: [
    {
      id: 'java-gen-why',
      prompt: 'What problem did generics solve?',
      options: ['Slow collections', 'Thread safety', 'Type errors found only at runtime as ClassCastException, plus casts everywhere', 'Missing primitive collections'],
      answer: 'Type errors found only at runtime as ClassCastException, plus casts everywhere',
      explanation: 'The compiler now checks the types.',
      stepId: 'why',
    },
    {
      id: 'java-gen-invariant',
      prompt: 'Is List<Integer> a subtype of List<Number>?',
      options: ['Yes', 'Only at runtime', 'No: generics are invariant', 'Only for reading'],
      answer: 'No: generics are invariant',
      explanation: 'Otherwise you could add a Double to a list of integers.',
      stepId: 'invariance',
    },
    {
      id: 'java-gen-extends-add',
      prompt: 'Can you add an Integer to a List<? extends Number>?',
      options: ['Only with a cast', 'Yes', 'No: it might really be a List<Double>', 'Only through an iterator'],
      answer: 'No: it might really be a List<Double>',
      explanation: 'Producer extends: you can only read Numbers from it.',
      stepId: 'pecs',
    },
    {
      id: 'java-gen-super',
      prompt: 'Which parameter type lets a method add Integers to the list it receives?',
      options: ['List<Number> only', 'List<? super Integer>', 'List<?>', 'List<? extends Integer>'],
      answer: 'List<? super Integer>',
      explanation: 'Consumer super: it accepts Integers; reads give only Object.',
      stepId: 'pecs',
    },
    {
      id: 'java-gen-new-t',
      prompt: 'Why can’t you write new T() in a generic class?',
      options: ['T might be abstract', 'It needs a cast', 'T is erased at runtime, so the JVM doesn’t know which class to create', 'Constructors can’t be generic'],
      answer: 'T is erased at runtime, so the JVM doesn’t know which class to create',
      explanation: 'Pass a Class<T> or a Supplier<T> instead.',
      stepId: 'erasure',
    },
    {
      id: 'java-gen-overload',
      prompt: 'Why do print(List<String>) and print(List<Integer>) clash?',
      options: ['String and Integer are related', 'They don’t', 'Both erase to print(List)', 'Lists can’t be overloaded'],
      answer: 'Both erase to print(List)',
      explanation: 'After erasure they have the same signature.',
      stepId: 'erasure',
    },
    {
      id: 'java-gen-bridge',
      prompt: 'Name implements Comparable<Name>. What does the compiler add?',
      options: ['Nothing', 'An equals method', 'A hashCode method', 'A bridge method compareTo(Object) that casts and delegates'],
      answer: 'A bridge method compareTo(Object) that casts and delegates',
      explanation: 'So polymorphic calls through Comparable still work after erasure.',
      stepId: 'erasure',
    },
    {
      id: 'java-gen-pollution',
      prompt: 'What usually causes heap pollution?',
      options: ['Raw types or unchecked casts', 'Using wildcards', 'Large generic classes', 'Too many objects'],
      answer: 'Raw types or unchecked casts',
      explanation: 'The ClassCastException then appears somewhere unrelated.',
      stepId: 'heap-pollution',
    },
  ],
}
