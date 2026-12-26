import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 7, sections 7.1–7.3 and 7.9, with Questions from its
 * interview bank, Q126–129 and Q139–140 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const stack = stackVisual({
  architecture: {
    title: 'Inside the JVM',
    layers: [
      { id: 'native', name: 'Native memory', note: 'Code cache, direct buffers, thread stacks', tone: 'paper' },
      { id: 'meta', name: 'Metaspace', note: 'Class metadata and bytecode; shared', tone: 'violet' },
      { id: 'heap', name: 'Heap', note: 'Every object and array; shared; GC-managed', tone: 'blue', focus: true },
      { id: 'stacks', name: 'Per thread', note: 'JVM stack, program counter, native stack', tone: 'green' },
      { id: 'engine', name: 'Execution engine', note: 'Interpreter, JIT, garbage collector', tone: 'orange' },
    ],
    caption: 'The JVM uses memory outside the heap too, so a container’s limit must be comfortably larger than -Xmx.',
  },
  loaders: {
    title: 'Parent delegation',
    layers: [
      { id: 'bootstrap', name: 'Bootstrap', note: 'java.lang, java.util: built into the JVM', tone: 'rose' },
      { id: 'platform', name: 'Platform', note: 'Other Java SE and JDK modules', tone: 'violet' },
      { id: 'app', name: 'Application', note: 'Your classpath or module path', tone: 'blue', focus: true },
    ],
    caption: 'A loader asks its parent first, so your own java.lang.String will never be used.',
  },
})

const compare = compareVisual({
  'stack-heap': {
    title: 'Stack and heap',
    sides: [{ name: 'Stack', holds: 'S', tone: 'green' }, { name: 'Heap', holds: 'H', tone: 'blue' }],
    rows: [
      { id: 'holds', label: 'Holds', values: ['Frames, locals, refs', 'Objects and arrays'] },
      { id: 'shared', label: 'Shared?', values: ['No: one per thread', 'Yes: every thread'] },
      { id: 'life', label: 'Lifetime', values: ['Until return', 'Until unreachable'] },
      { id: 'size', label: 'Size flag', values: ['-Xss', '-Xms, -Xmx'] },
      { id: 'fail', label: 'Failure', values: ['StackOverflowError', 'OOM: heap space'] },
    ],
    caption: 'In Order o = new Order(), the reference o is on the stack and the Order object is on the heap.',
  },
})

export const javaJvmMemory: TechnicalTopic = {
  kind: 'technical',
  id: 'java-jvm-memory',
  title: 'JVM Memory, Class Loading and Reflection',
  summary: 'The JVM’s runtime areas, stack against heap, Metaspace, class loaders, serialization and reflection.',
  steps: [
    {
      id: 'architecture',
      heading: 'The JVM’s architecture',
      explanation:
        'Three parts: the **class loader subsystem**, the **runtime data areas** and the **execution engine**. The heap and Metaspace are shared by all threads; each thread has its own stack, program counter and native stack.\n\nThe JVM also uses native memory for the code cache, direct buffers used by NIO and Netty, thread stacks and GC bookkeeping.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'stack-heap',
      heading: 'Stack, heap and Metaspace',
      explanation:
        'When a method returns, its frame pops and the reference disappears, but the object stays on the heap until nothing refers to it.\n\nBefore Java 8, class metadata lived in fixed-size **PermGen**. **Metaspace** replaced it, in native memory that grows as needed; set `-XX:MaxMetaspaceSize` so a class-loader leak fails clearly.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'loaders',
      heading: 'How classes are loaded',
      explanation:
        'Three built-in loaders form a parent chain, and **parent delegation** stops application code replacing core classes. A class’s identity is its **name plus its loader**, which explains `ClassCastException: com.acme.Foo cannot be cast to com.acme.Foo`.\n\nClasses initialise **lazily**, on first active use: the property the holder-idiom singleton relies on.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'class-errors',
      heading: 'ClassNotFound or NoClassDefFound',
      explanation:
        '`ClassNotFoundException` comes from **explicit** loading, such as `Class.forName`. `NoClassDefFoundError` means a class that existed at **compile time** is missing at runtime, or failed to initialise.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Class.forName("com.acme.Plugin");   // ClassNotFoundException if absent

new ReportService();                // NoClassDefFoundError if ReportService's
                                    // dependency jar is missing at runtime`,
      },
    },
    {
      id: 'serialization',
      heading: 'Serialization',
      explanation:
        'A class opts in with `Serializable`. Declare a `serialVersionUID`, or almost any change breaks old data. `transient` fields come back with defaults; statics are never serialised; your constructor doesn’t run.\n\nJava serialisation of untrusted data has caused many remote-code-execution bugs: exchange JSON or Protobuf, and configure an `ObjectInputFilter` if you must accept it.',
      callout: { kind: 'watch-out', text: 'Never deserialise untrusted bytes with ObjectInputStream unfiltered.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public class Session implements Serializable {
    private static final long serialVersionUID = 1L;
    private String userId;
    private transient String password;   // not saved: comes back null
}`,
      },
    },
    {
      id: 'reflection',
      heading: 'Reflection',
      explanation:
        'Reflection inspects and uses classes at runtime. It is how Spring scans for beans and builds `@Transactional` proxies, and how Jackson and Hibernate read fields.\n\nThe costs: speed, no compile-time checking, broken encapsulation, and the module system refusing deep reflection into packages that aren’t opened. Spring’s ahead-of-time processing moves much of it to build time.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Class<?> type = Class.forName("com.acme.OrderService");
Object service = type.getDeclaredConstructor().newInstance();
Method find = type.getMethod("findById", long.class);
Object order = find.invoke(service, 42L);
boolean tx = find.isAnnotationPresent(Transactional.class);`,
      },
    },
  ],
  questions: [
    {
      id: 'java-jvm-shared',
      prompt: 'Which runtime areas are shared by all threads?',
      options: ['The program counters', 'The native method stacks', 'The JVM stacks', 'The heap and Metaspace'],
      answer: 'The heap and Metaspace',
      explanation: 'Each thread has its own stack, program counter and native stack.',
      stepId: 'architecture',
    },
    {
      id: 'java-jvm-container',
      prompt: 'Why must a container’s memory limit be well above -Xmx?',
      options: ['It needn’t be', 'The JVM also uses native memory: Metaspace, code cache, buffers, thread stacks', 'GC needs twice the heap', 'The heap doubles at startup'],
      answer: 'The JVM also uses native memory: Metaspace, code cache, buffers, thread stacks',
      explanation: 'Exceed the container limit and it is killed with no Java error.',
      stepId: 'architecture',
    },
    {
      id: 'java-jvm-where',
      prompt: 'In Order o = new Order(), where do o and the Order object live?',
      options: ['o on the stack, the Order on the heap', 'o in Metaspace', 'Both on the heap', 'Both on the stack'],
      answer: 'o on the stack, the Order on the heap',
      explanation: 'The object outlives the frame until it becomes unreachable.',
      stepId: 'stack-heap',
    },
    {
      id: 'java-jvm-permgen',
      prompt: 'What replaced PermGen in Java 8?',
      options: ['Metaspace, in native memory', 'Nothing', 'The young generation', 'The code cache'],
      answer: 'Metaspace, in native memory',
      explanation: 'It grows as needed, so cap it with -XX:MaxMetaspaceSize.',
      stepId: 'stack-heap',
    },
    {
      id: 'java-jvm-delegation',
      prompt: 'Why can’t your own java.lang.String replace the real one?',
      options: ['It can', 'The compiler forbids it', 'Parent delegation: the bootstrap loader loads it first', 'Strings are final'],
      answer: 'Parent delegation: the bootstrap loader loads it first',
      explanation: 'A loader asks its parent before loading a class itself.',
      stepId: 'loaders',
    },
    {
      id: 'java-jvm-foo-cast',
      prompt: '“com.acme.Foo cannot be cast to com.acme.Foo”. What’s happening?',
      options: ['The class was loaded by two different loaders, making two types', 'A typo in the package', 'Generics erasure', 'A corrupt jar'],
      answer: 'The class was loaded by two different loaders, making two types',
      explanation: 'A class’s identity is its name plus its loader.',
      stepId: 'loaders',
    },
    {
      id: 'java-jvm-ncdfe',
      prompt: 'What does NoClassDefFoundError usually mean?',
      options: ['Class.forName got a wrong name', 'A class present at compile time is missing at runtime, or failed to initialise', 'Out of memory', 'A syntax error'],
      answer: 'A class present at compile time is missing at runtime, or failed to initialise',
      explanation: 'ClassNotFoundException comes from explicit loading.',
      stepId: 'class-errors',
    },
    {
      id: 'java-jvm-transient',
      prompt: 'What happens to a transient field when an object is deserialised?',
      options: ['It keeps its saved value', 'It comes back with its default value', 'Deserialisation fails', 'It is recomputed by the constructor'],
      answer: 'It comes back with its default value',
      explanation: 'Deserialisation doesn’t run your constructor.',
      stepId: 'serialization',
    },
    {
      id: 'java-jvm-reflection-cost',
      prompt: 'Which is a cost of reflection?',
      options: ['No compile-time checking, and it breaks encapsulation', 'It can’t read annotations', 'It only works on public classes', 'It disables the JIT'],
      answer: 'No compile-time checking, and it breaks encapsulation',
      explanation: 'It’s also slower, and modules may refuse deep reflection.',
      stepId: 'reflection',
    },
  ],
}
