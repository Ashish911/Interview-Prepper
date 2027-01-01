import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Java/Java masterclass (topic-led
 * edition).md, Part 3, sections 3.3–3.10, with Questions from its interview
 * bank, Q46–65 (ADR-0001). Nothing here may contradict them; new facts go back
 * into them.
 */

const stack = stackVisual({
  tour: {
    title: 'The framework',
    layers: [
      { id: 'collection', name: 'Collection', note: 'The root for groups of elements', tone: 'paper' },
      { id: 'list', name: 'List', note: 'Ordered, indexed: ArrayList', tone: 'blue' },
      { id: 'set', name: 'Set', note: 'No duplicates: HashSet, TreeSet', tone: 'green' },
      { id: 'queue', name: 'Queue, Deque', note: 'ArrayDeque, PriorityQueue', tone: 'orange' },
      { id: 'map', name: 'Map (separate)', note: 'HashMap, TreeMap, LinkedHashMap', tone: 'violet' },
    ],
    caption: 'Program against the interface; choose the implementation for its performance. Java 21 adds sequenced collections.',
  },
})

const compare = compareVisual({
  lists: {
    title: 'ArrayList or LinkedList',
    sides: [{ name: 'ArrayList', holds: '[ ]', tone: 'green' }, { name: 'LinkedList', holds: '→', tone: 'orange' }],
    rows: [
      { id: 'get', label: 'get(i)', values: ['O(1)', 'O(n): walk the chain'], win: 0 },
      { id: 'add', label: 'Add at end', values: ['O(1) amortised', 'O(1)'] },
      { id: 'middle', label: 'Insert in middle', values: ['O(n), arraycopy', 'O(n) to get there'] },
      { id: 'memory', label: 'Per element', values: ['A slot in an array', 'A node object'], win: 0 },
      { id: 'cache', label: 'CPU caches', values: ['Friendly', 'Pointer chasing'], win: 0 },
    ],
    caption: 'Use ArrayList almost always, and ArrayDeque for a queue or stack.',
  },
  unmodifiable: {
    title: 'Three “read-only” lists',
    sides: [{ name: 'List.of', holds: 'IM', tone: 'green' }, { name: 'unmodifiableList', holds: 'VW', tone: 'orange' }],
    rows: [
      { id: 'kind', label: 'What it is', values: ['Truly immutable', 'A read-only view'] },
      { id: 'source', label: 'Source changes?', values: ['No source', 'Shows through'] },
      { id: 'nulls', label: 'null elements', values: ['Rejected', 'Whatever the source has'] },
      { id: 'aslist', label: 'Arrays.asList', values: ['–', 'Fixed size; set writes'] },
    ],
    caption: 'For defensive copies, List.copyOf is usually what you want. Stream.toList() is unmodifiable too.',
  },
})

const timeline = timelineVisual({
  hashmap: {
    title: 'put(key, value)',
    ends: ['hashCode()', 'maybe resize'],
    events: [
      { id: 'hash', at: 0.04, label: 'hash', detail: 'h ^ (h >>> 16)', tone: 'blue' },
      { id: 'bucket', at: 0.24, label: 'bucket', detail: '(n - 1) & hash', tone: 'violet' },
      { id: 'walk', at: 0.46, label: 'walk bucket', detail: 'hash, then equals', tone: 'green' },
      { id: 'tree', at: 0.7, label: 'treeify at 8', detail: 'if table ≥ 64', tone: 'orange' },
      { id: 'resize', at: 0.94, label: 'resize', detail: 'past 0.75 load', tone: 'rose' },
    ],
    caption: 'A power-of-two table makes the bit mask do the work of hash % length, only faster.',
  },
})

const board = boardVisual({
  'special-maps': {
    title: 'Specialised maps and sets',
    items: [
      { id: 'linked', name: 'LinkedHashMap', detail: 'Insertion or access order: an LRU cache', tone: 'blue' },
      { id: 'tree', name: 'TreeMap, TreeSet', detail: 'Sorted, O(log n), ranges; equality by compareTo', tone: 'green' },
      { id: 'enum', name: 'EnumMap, EnumSet', detail: 'Array and bit-vector: extremely fast', tone: 'violet' },
      { id: 'weak', name: 'WeakHashMap', detail: 'Entries go when keys are unreferenced', tone: 'orange' },
      { id: 'identity', name: 'IdentityHashMap', detail: 'Compares keys with ==', tone: 'paper' },
    ],
    caption: 'Nulls differ: HashMap allows one null key, TreeMap doesn’t, ConcurrentHashMap allows none.',
  },
  choosing: {
    title: 'Choosing a collection',
    items: [
      { id: 'list', name: 'By index', detail: 'ArrayList', tone: 'blue' },
      { id: 'set', name: 'Membership, no dups', detail: 'HashSet; LinkedHashSet keeps order', tone: 'green' },
      { id: 'sorted', name: 'Sorted or ranges', detail: 'TreeSet, TreeMap', tone: 'violet' },
      { id: 'count', name: 'Count occurrences', detail: 'merge(word, 1, Integer::sum)', tone: 'orange' },
      { id: 'heap', name: 'Smallest next', detail: 'PriorityQueue', tone: 'rose' },
    ],
    caption: 'Ask what you do most often, then pick the structure that makes it cheap.',
  },
})

export const javaCollections: TechnicalTopic = {
  kind: 'technical',
  id: 'java-collections',
  title: 'Collections and HashMap',
  summary: 'The framework, lists, how HashMap works, ordered maps, queues, safe iteration and choosing well.',
  steps: [
    {
      id: 'tour',
      heading: 'A tour of the framework',
      explanation:
        '`Collection` splits into **List** (ordered, indexed, duplicates allowed), **Set** (no duplicates) and **Queue/Deque** (processing order). **Map** is a separate hierarchy for key–value pairs.\n\nJava 21’s **sequenced collections** give ordered types `getFirst()`, `getLast()`, `addFirst()` and `reversed()`. `Collections` (plural) is a utility class of static helpers.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'lists',
      heading: 'ArrayList and LinkedList',
      explanation:
        'An `ArrayList` wraps an array: O(1) reads by index, and O(1) amortised appends, growing **1.5×** when full. The first `add` allocates room for 10. A `LinkedList` walks the chain to reach index *i*, costs a node object per element, and is slow for CPU caches.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'hashmap',
      heading: 'How HashMap works',
      explanation:
        'An array of **buckets**, each a short linked list or, when crowded, a red-black tree. `put` spreads the hash, masks it to pick a bucket, and walks the bucket comparing the **hash first** and `equals` only on a match. A `null` key goes to bucket 0.\n\nA bucket of **8** nodes becomes a tree if the table has at least **64** buckets; it shrinks back at 6.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'resizing',
      heading: 'Resizing and tree buckets',
      explanation:
        'Defaults are capacity **16** and load factor **0.75**, so the first resize comes with the 13th entry. A resize doubles the array, and each node either stays or moves by the old capacity: no rehashing.\n\nTree buckets cap the worst case at O(log n) when keys collide, deliberately or not. `HashMap` isn’t thread-safe, and `HashSet` is a `HashMap` with a placeholder value.',
      callout: { kind: 'key-idea', text: 'Expect N entries? HashMap.newHashMap(N) avoids every resize.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Map<String, Integer> counts = HashMap.newHashMap(10_000); // no resizes

for (String w : words) counts.merge(w, 1, Integer::sum);   // count words`,
      },
    },
    {
      id: 'special-maps',
      heading: 'Ordered and specialised maps',
      explanation:
        '**TreeMap** and **TreeSet** decide equality with `compareTo`, **not** `equals`, so a comparator that treats two different objects as equal silently drops one. Their navigation methods (`floorKey`, `subMap`) are ideal for ranges.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lru',
      heading: 'An LRU cache in five lines',
      explanation: 'A `LinkedHashMap` in **access order** plus the `removeEldestEntry` hook evicts the least recently used entry automatically.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; } // access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) {
        return size() > max;
    }
}`,
      },
    },
    {
      id: 'queues',
      heading: 'Queues and the top K',
      explanation:
        '`ArrayDeque` is a circular array that works as a stack and a queue, faster than `LinkedList` and far better than the legacy `Stack`. `PriorityQueue` is a binary **min-heap**: O(log n) offer and poll, O(1) peek, and iteration is **not** sorted.\n\nFor the K largest of a big input, keep a min-heap of size K: O(n log k).',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap
for (int x : input) {
    heap.offer(x);
    if (heap.size() > k) heap.poll();                  // drop the smallest
}
// heap now holds the k largest`,
      },
    },
    {
      id: 'iterating',
      heading: 'Removing while iterating',
      explanation:
        'Iterators are **fail-fast**: change a collection other than through the iterator and the next `next()` throws `ConcurrentModificationException`, even on one thread. Use `removeIf`, the iterator’s own `remove`, or build a new list.\n\nConcurrent collections use weakly consistent iterators that never throw.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `for (Order o : orders) if (o.cancelled()) orders.remove(o); // CME

orders.removeIf(o -> o.status() == CANCELLED);               // clearest
for (Iterator<Order> it = orders.iterator(); it.hasNext(); )
    if (it.next().status() == CANCELLED) it.remove();`,
      },
    },
    {
      id: 'unmodifiable',
      heading: 'Unmodifiable and immutable',
      explanation:
        '`List.of` is truly **immutable** and rejects `null`. `Arrays.asList` is a **fixed-size view** of an array. `Collections.unmodifiableList` is a **read-only view**: if the underlying list changes, the view shows it.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'choosing',
      heading: 'Choosing a collection',
      explanation:
        'Pick by your most common operation. A cache with eviction is a `LinkedHashMap` in access order or the Caffeine library; enum keys mean `EnumMap`; shared data between threads means the concurrent collections.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'java-coll-map-root',
      prompt: 'Is Map a subtype of Collection?',
      options: ['Yes', 'No: Map is a separate hierarchy', 'Only HashMap', 'Only SortedMap'],
      answer: 'No: Map is a separate hierarchy',
      explanation: 'Collection covers List, Set and Queue.',
      stepId: 'tour',
    },
    {
      id: 'java-coll-arraylist-grow',
      prompt: 'How does an ArrayList grow when full?',
      options: ['By adding one slot', 'It can’t grow', 'By doubling in place', 'A new array 1.5 times the size, with everything copied'],
      answer: 'A new array 1.5 times the size, with everything copied',
      explanation: 'That makes appends O(1) amortised.',
      stepId: 'lists',
    },
    {
      id: 'java-coll-linkedlist',
      prompt: 'Why is LinkedList rarely the right choice?',
      options: ['It can’t hold nulls', 'It is synchronised', 'It has no iterator', 'Index access walks the chain, and each element costs a node and cache misses'],
      answer: 'Index access walks the chain, and each element costs a node and cache misses',
      explanation: 'ArrayDeque beats it for queues and stacks too.',
      stepId: 'lists',
    },
    {
      id: 'java-coll-equals-check',
      prompt: 'When does HashMap call equals during get?',
      options: ['On every node in the table', 'Only when a node’s hash matches', 'Before computing the hash', 'Never'],
      answer: 'Only when a node’s hash matches',
      explanation: 'It compares the hash first, as a cheap filter.',
      stepId: 'hashmap',
    },
    {
      id: 'java-coll-treeify',
      prompt: 'When does a HashMap bucket become a red-black tree?',
      options: ['At 8 nodes, if the table has at least 64 buckets', 'Always', 'When the load factor is passed', 'At 2 nodes'],
      answer: 'At 8 nodes, if the table has at least 64 buckets',
      explanation: 'With a smaller table it resizes instead.',
      stepId: 'hashmap',
    },
    {
      id: 'java-coll-first-resize',
      prompt: 'With default settings, when does a HashMap first resize?',
      options: ['Never', 'At 16 entries', 'At 8 entries', 'When the 13th entry arrives'],
      answer: 'When the 13th entry arrives',
      explanation: 'Capacity 16 × load factor 0.75 = 12.',
      stepId: 'resizing',
    },
    {
      id: 'java-coll-treeset',
      prompt: 'A TreeSet’s comparator says two different objects are equal. What happens?',
      options: ['One is silently dropped: TreeSet uses compareTo, not equals', 'Both are kept', 'They are merged', 'An exception is thrown'],
      answer: 'One is silently dropped: TreeSet uses compareTo, not equals',
      explanation: 'Keep comparators consistent with equals.',
      stepId: 'special-maps',
    },
    {
      id: 'java-coll-pq-iter',
      prompt: 'Does iterating a PriorityQueue give sorted order?',
      options: ['Yes', 'Only for Integers', 'No: only poll returns elements in order', 'Only after sort()'],
      answer: 'No: only poll returns elements in order',
      explanation: 'It’s a heap stored in an array.',
      stepId: 'queues',
    },
    {
      id: 'java-coll-cme',
      prompt: 'Removing inside a for-each loop throws ConcurrentModificationException on one thread. Why?',
      options: ['Fail-fast iterators detect changes made outside the iterator', 'for-each is synchronised', 'Another thread interfered', 'The list is immutable'],
      answer: 'Fail-fast iterators detect changes made outside the iterator',
      explanation: 'Use removeIf or the iterator’s own remove.',
      stepId: 'iterating',
    },
    {
      id: 'java-coll-view',
      prompt: 'You wrap a list with Collections.unmodifiableList and then add to the original. What does the view show?',
      options: ['The new element: it is a read-only view', 'It depends on the JVM', 'Nothing new: it is a copy', 'An exception'],
      answer: 'The new element: it is a read-only view',
      explanation: 'List.copyOf makes a true immutable copy.',
      stepId: 'unmodifiable',
    },
  ],
}
