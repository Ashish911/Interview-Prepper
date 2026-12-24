import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, its opening
 * and Part 1, with Questions from its interview bank, Q1–14 (ADR-0001).
 * Nothing here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  'ui-is-f-of-state': {
    title: 'UI = f(state)',
    nodes: [
      { id: 'state', name: 'State', sub: 'and props', tone: 'violet' },
      { id: 'component', name: 'Component', sub: 'a function', tone: 'blue' },
      { id: 'dom', name: 'DOM', sub: 'only diffs', tone: 'green' },
    ],
    arrows: [
      { from: 'state', to: 'component', label: 'call it again' },
      { from: 'component', to: 'dom', label: 'update what differs' },
    ],
    caption: 'You describe the screen for the current state. When state changes, React calls your components again.',
  },
  props: {
    title: 'Props flow down',
    nodes: [
      { id: 'parent', name: 'OrderList', sub: 'owns orders', tone: 'violet' },
      { id: 'child', name: 'OrderRow', sub: 'read-only', tone: 'blue' },
    ],
    arrows: [
      { from: 'parent', to: 'child', label: 'order, onCancel' },
      { from: 'child', to: 'parent', label: 'onCancel(id)', later: true, tone: 'orange' },
    ],
    caption: 'Data goes down as props. To change the parent, a child calls a callback the parent passed.',
  },
})

const board = boardVisual({
  'jsx-rules': {
    title: 'JSX rules',
    items: [
      { id: 'calls', name: 'Function calls, not HTML', detail: 'className, htmlFor, onClick', tone: 'blue' },
      { id: 'expr', name: 'Expressions in { }', detail: 'Ternaries, && and .map(); if goes above return', tone: 'violet' },
      { id: 'root', name: 'One root', detail: 'Wrap siblings in a fragment <>…</>', tone: 'green' },
      { id: 'caps', name: 'Capitalised names', detail: 'Lowercase is treated as an HTML tag', tone: 'orange' },
      { id: 'and', name: '{count && <Badge />}', detail: 'Renders 0 when count is 0', mark: 'TRAP', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Write {count > 0 && <Badge />} instead.',
  },
  'strict-mode': {
    title: 'Why render must be pure',
    items: [
      { id: 'twice', name: 'Called more than once', detail: 'Strict Mode does it on purpose in development', tone: 'orange' },
      { id: 'pause', name: 'Paused or discarded', detail: 'Concurrent rendering may throw work away', tone: 'violet' },
      { id: 'order', name: 'Rendered in any order', tone: 'blue' },
    ],
    caption: 'Side effects during render would run unpredictably. Put them in handlers or effects.',
  },
})

export const reactComponents: TechnicalTopic = {
  kind: 'technical',
  id: 'react-components',
  title: 'Components, JSX and Props',
  summary: 'UI as a function of state, pure components, JSX rules, props and children, and composition.',
  steps: [
    {
      id: 'ui-is-f-of-state',
      heading: 'UI = f(state)',
      explanation:
        'React is one idea applied everywhere: **the UI is a function of state**. You describe what the screen should look like for the current state; when state changes, React calls your components again and updates only the DOM that differs.\n\nAlmost every React question, from re-renders to effects, keys and stale values, is a question about that loop.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'component',
      heading: 'A component is a function',
      explanation:
        'A component takes **props** and returns **JSX** describing the UI. It must be **pure**: the same props and state always return the same JSX, with no side effects while rendering.\n\nDerive values such as `overdue` while rendering, and use early returns for empty states.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function OrderRow({ order, onCancel }) {
  const overdue = order.dueDate < Date.now();   // derive while rendering
  return (
    <li className={overdue ? 'row overdue' : 'row'}>
      {order.customer}: \${order.total.toFixed(2)}
      {order.status === 'open' &&
        <button onClick={() => onCancel(order.id)}>Cancel</button>}
    </li>
  );
}

function OrderList({ orders, onCancel }) {
  if (orders.length === 0) return <p>No orders yet.</p>;
  return <ul>{orders.map(o =>
    <OrderRow key={o.id} order={o} onCancel={onCancel} />)}</ul>;
}`,
      },
    },
    {
      id: 'jsx-rules',
      heading: 'JSX rules',
      explanation:
        'JSX compiles to function calls; it isn’t HTML. Curly braces hold **expressions**, not statements, so use ternaries, `&&` and `.map()`, and put any `if` above the `return`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'props',
      heading: 'Props flow one way',
      explanation:
        'Props flow from **parent to child** and are **read-only**: a child never changes its props. To let a child affect the parent, pass a callback such as `onCancel`.\n\nIn React 19, `ref` is an ordinary prop for function components, so `forwardRef` is no longer needed.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'children',
      heading: 'children and composition',
      explanation:
        '`children` is the prop for nested content, and it is how you build layout components.\n\nReact has **no component inheritance**. Reuse behaviour by composing components and by extracting custom hooks. If you reach for `extends`, you want a custom hook.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Card({ title, children }) {
  return <section className="card"><h2>{title}</h2>{children}</section>;
}

<Card title="Today">
  <OrderList orders={orders} onCancel={cancel} />
</Card>`,
      },
    },
    {
      id: 'strict-mode',
      heading: 'Purity, classes and Strict Mode',
      explanation:
        'React may call a component **more than once**, pause or discard a render, and render in any order. `<StrictMode>` deliberately double-invokes renders and effects in development, so impure code and missing cleanups show up early.\n\nClass components (`this.state`, `componentDidMount`) appear in older code. Function components with hooks replaced them; only error boundaries are still written as classes.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'react-comp-pure',
      prompt: 'What does it mean for a React component to be pure?',
      options: ['The same props and state always give the same JSX, with no side effects while rendering', 'It has no props', 'It never re-renders', 'It uses no hooks'],
      answer: 'The same props and state always give the same JSX, with no side effects while rendering',
      explanation: 'React may render a component several times, so side effects during render run unpredictably.',
      stepId: 'component',
    },
    {
      id: 'react-comp-and-trap',
      prompt: 'count is 0. What does {count && <Badge />} render?',
      options: ['0', 'Nothing', '<Badge />', 'false'],
      answer: '0',
      explanation: 'React renders the number 0. Write {count > 0 && <Badge />}.',
      stepId: 'jsx-rules',
    },
    {
      id: 'react-comp-if',
      prompt: 'Why can’t you put an if statement inside JSX curly braces?',
      options: ['Braces hold expressions, not statements', 'React forbids conditionals', 'JSX is HTML', 'if is reserved for effects'],
      answer: 'Braces hold expressions, not statements',
      explanation: 'Use a ternary or &&, or put the if above the return.',
      stepId: 'jsx-rules',
    },
    {
      id: 'react-comp-lowercase',
      prompt: 'You name a component orderRow and render <orderRow />. What happens?',
      options: ['React treats it as an HTML tag', 'It works normally', 'It throws a syntax error', 'React capitalises it'],
      answer: 'React treats it as an HTML tag',
      explanation: 'Component names must start with a capital letter.',
      stepId: 'jsx-rules',
    },
    {
      id: 'react-comp-child-change',
      prompt: 'How does a child component change data owned by its parent?',
      options: ['It calls a callback the parent passed as a prop', 'It mutates its props', 'It sets the parent’s state directly', 'It dispatches a DOM event'],
      answer: 'It calls a callback the parent passed as a prop',
      explanation: 'Props are read-only and flow one way.',
      stepId: 'props',
    },
    {
      id: 'react-comp-forwardref',
      prompt: 'In React 19, how does a function component accept a ref?',
      options: ['As an ordinary prop', 'Only through forwardRef', 'Through context', 'Function components can’t take refs'],
      answer: 'As an ordinary prop',
      explanation: 'forwardRef is no longer needed.',
      stepId: 'props',
    },
    {
      id: 'react-comp-extends',
      prompt: 'You want two components to share behaviour. What does React offer instead of inheritance?',
      options: ['Composition and custom hooks', 'class extends', 'Mixins', 'Prototype chains'],
      answer: 'Composition and custom hooks',
      explanation: 'React has no component inheritance.',
      stepId: 'children',
    },
    {
      id: 'react-comp-strict',
      prompt: 'Why does Strict Mode render components twice in development?',
      options: ['To surface impure code and missing cleanups early', 'To warm the cache', 'It is a bug', 'To test production performance'],
      answer: 'To surface impure code and missing cleanups early',
      explanation: 'It only happens in development.',
      stepId: 'strict-mode',
    },
  ],
}
