import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 2, with
 * Questions from its interview bank, Q15–30 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const timeline = timelineVisual({
  'render-cycle': {
    title: 'The render cycle',
    ends: ['setState', 'effects run'],
    events: [
      { id: 'trigger', at: 0.04, label: 'trigger', detail: 'state changes', tone: 'orange' },
      { id: 'render', at: 0.28, label: 'render', detail: 'call components', tone: 'blue' },
      { id: 'commit', at: 0.52, label: 'commit', detail: 'apply DOM diffs', tone: 'green' },
      { id: 'paint', at: 0.74, label: 'paint', detail: 'browser draws', tone: 'violet' },
      { id: 'effects', at: 0.96, label: 'effects', tone: 'paper' },
    ],
    caption: '“Rendering” means calling your function, not touching the DOM. React commits only the differences.',
  },
  batching: {
    title: 'Batched updates',
    ends: ['click', 'screen updates'],
    events: [
      { id: 'trigger', at: 0.06, label: 'setName', tone: 'orange' },
      { id: 'set2', at: 0.18, label: 'setAge', tone: 'orange' },
      { id: 'set3', at: 0.3, label: 'setSaved', tone: 'orange' },
      { id: 'render', at: 0.6, label: 'one render', detail: 'all three applied', tone: 'blue' },
      { id: 'commit', at: 0.84, label: 'commit', tone: 'green' },
    ],
    ranges: [{ id: 'handler', from: 0.04, to: 0.34, label: 'one handler', tone: 'violet' }],
    caption: 'Several setState calls in one event, timeout or promise callback produce one render.',
  },
})

const board = boardVisual({
  triggers: {
    title: 'Why it re-rendered',
    items: [
      { id: 'own', name: 'Its own state changed', holds: '1', tone: 'blue' },
      { id: 'parent', name: 'Its parent re-rendered', holds: '2', tone: 'violet' },
      { id: 'context', name: 'A context it reads changed', holds: '3', tone: 'green' },
      { id: 'props', name: 'Props changed?', detail: 'Not separate: new props only come from a parent render', mark: 'NOT A CAUSE', markTone: 'muted', tone: 'paper', dim: true },
    ],
    caption: 'A component re-renders for exactly three reasons.',
  },
  keys: {
    title: 'Index as key',
    items: [
      { id: 'a', name: 'key 0 → “Buy milk”', detail: 'Input text typed here: “2 litres”', holds: '0', tone: 'blue' },
      { id: 'b', name: 'key 1 → “Call Sam”', holds: '1', tone: 'blue' },
      { id: 'new', name: 'Insert “Pay rent” first', detail: 'It now gets key 0, and the typed “2 litres”', mark: 'WRONG ITEM', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'State stays with the position. Use a stable id from your data as the key.',
  },
})

export const reactStateAndRendering: TechnicalTopic = {
  kind: 'technical',
  id: 'react-state-and-rendering',
  title: 'State and Rendering',
  summary: 'Why components re-render, state as a snapshot, batching, immutable updates, keys and lifting state.',
  steps: [
    {
      id: 'triggers',
      heading: 'Three reasons to re-render',
      explanation:
        'A component re-renders for exactly three reasons: **its own state changed**, **its parent re-rendered**, or **a context it reads changed**.\n\nProps changing is not a separate trigger: new props only arrive because the parent rendered.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'render-cycle',
      heading: 'Render, then commit',
      explanation:
        '“Rendering” means **calling your function**, not touching the DOM. React compares the new JSX with the previous output and commits only the differences, so a re-render that produces the same output is cheap.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'snapshot',
      heading: 'State is a snapshot',
      explanation:
        '`setCount` doesn’t change `count` in the running function; it **schedules a render** where `count` has the new value. So three `setCount(count + 1)` calls in one handler all read 0 and give 1.\n\nWhen the next value depends on the previous one, pass an **updater function**: `setCount(c => c + 1)`.',
      callout: { kind: 'watch-out', text: 'Logging state straight after setState shows the old value. The new one arrives on the next render.' },
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Counter() {
  const [count, setCount] = useState(0);
  function addThree() {
    setCount(count + 1); setCount(count + 1); setCount(count + 1); // → 1
  }
  function addThreeCorrectly() {
    setCount(c => c + 1); setCount(c => c + 1); setCount(c => c + 1); // → 3
  }
  return <button onClick={addThreeCorrectly}>{count}</button>;
}`,
      },
    },
    {
      id: 'batching',
      heading: 'Updates are batched',
      explanation:
        'Several `setState` calls in one event, or in a timeout, or a promise callback, produce **one** render. React applies them together, then renders once with the final state.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'immutable',
      heading: 'Never mutate state',
      explanation:
        'React decides whether state changed with `Object.is`. Mutating an object and setting the **same reference** means “no change”, and nothing renders.\n\nCopy every level you change.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `setUser({ ...user, address: { ...user.address, city: 'Melbourne' } });
setItems(items.filter(i => i.id !== id));                          // remove
setItems([...items, newItem]);                                     // add
setItems(items.map(i => i.id === id ? { ...i, done: true } : i));  // update one

user.name = 'Sam'; setUser(user);   // same reference: nothing renders`,
      },
    },
    {
      id: 'keys',
      heading: 'Reconciliation and keys',
      explanation:
        'React matches old and new elements by **type and position**. A different element type at the same spot destroys the old subtree and its state. In lists, the `key` tells React which item is which.\n\n**Index as key breaks** when items are inserted, removed or reordered: an input’s text stays at the position and ends up on the wrong item.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'where-state-lives',
      heading: 'Where state lives',
      explanation:
        'State belongs to a **position in the tree**. Two components that need the same data get it from their closest common parent: **lifting state up**. Don’t copy props into state, and don’t store what you can compute while rendering.\n\nChanging a key **deliberately** resets a component: `<Profile key={userId} />` gives a fresh one per user.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function OrdersPage() {
  const [selectedId, setSelectedId] = useState(null);   // lifted up
  return (
    <>
      <OrderList onSelect={setSelectedId} />
      <OrderDetail key={selectedId} id={selectedId} />   {/* fresh per order */}
    </>
  );
}`,
      },
    },
  ],
  questions: [
    {
      id: 'react-state-triggers',
      prompt: 'Which of these is not one of the three reasons a component re-renders?',
      options: ['Its props object was mutated', 'Its own state changed', 'Its parent re-rendered', 'A context it reads changed'],
      answer: 'Its props object was mutated',
      explanation: 'New props only arrive because the parent rendered.',
      stepId: 'triggers',
    },
    {
      id: 'react-state-render-meaning',
      prompt: 'What does “rendering” mean in React?',
      options: ['Writing to the DOM', 'Calling your component function', 'Painting pixels', 'Running effects'],
      answer: 'Calling your component function',
      explanation: 'React then commits only the DOM differences.',
      stepId: 'render-cycle',
    },
    {
      id: 'react-state-three-sets',
      prompt: 'count is 0. A handler calls setCount(count + 1) three times. What is count after the render?',
      options: ['2', '3', '0', '1'],
      answer: '1',
      explanation: 'Each call reads the same snapshot, 0. Use setCount(c => c + 1) to get 3.',
      stepId: 'snapshot',
    },
    {
      id: 'react-state-log-old',
      prompt: 'You call setName("Sam") and log name on the next line. What does it show?',
      options: ['"Sam"', 'A promise', 'The old value', 'undefined'],
      answer: 'The old value',
      explanation: 'State is a snapshot per render; the new value arrives on the next render.',
      stepId: 'snapshot',
    },
    {
      id: 'react-state-batch',
      prompt: 'Three setState calls run in one click handler. How many renders follow?',
      options: ['None', 'One', 'Three', 'Two'],
      answer: 'One',
      explanation: 'Updates are batched, including in timeouts and promise callbacks.',
      stepId: 'batching',
    },
    {
      id: 'react-state-mutate',
      prompt: 'user.name = "Sam"; setUser(user). Why doesn’t the screen update?',
      options: ['Objects can’t be state', 'Same reference: Object.is says nothing changed', 'setUser is asynchronous', 'The name is too short'],
      answer: 'Same reference: Object.is says nothing changed',
      explanation: 'Create a new object: setUser({ ...user, name: "Sam" }).',
      stepId: 'immutable',
    },
    {
      id: 'react-state-index-key',
      prompt: 'Why does using the array index as a key break when you insert at the top?',
      options: ['State stays with the position, so it ends up on the wrong item', 'It doesn’t: indexes are fine', 'React forbids numeric keys', 'Indexes aren’t unique'],
      answer: 'State stays with the position, so it ends up on the wrong item',
      explanation: 'Use a stable, unique id from your data.',
      stepId: 'keys',
    },
    {
      id: 'react-state-reset',
      prompt: 'How do you reset a component’s state when the user it shows changes?',
      options: ['Unmount the parent', 'Call setState in an effect', 'Use forceUpdate', 'Give it key={userId}'],
      answer: 'Give it key={userId}',
      explanation: 'A new key gives a fresh component.',
      stepId: 'where-state-lives',
    },
  ],
}
