import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 7, with
 * Questions from its interview bank, Q91–106 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  causes: {
    title: 'Why React apps are slow',
    items: [
      { id: 'bundle', name: 'Too much JavaScript', detail: 'Code-split by route; lazy()', holds: '1', tone: 'orange' },
      { id: 'renders', name: 'Too many re-renders', detail: 'Memoise, or keep state closer', holds: '2', tone: 'violet' },
      { id: 'blocking', name: 'Slow work blocks input', detail: 'Transitions and deferred values', holds: '3', tone: 'rose' },
    ],
    caption: 'Measure with the React DevTools Profiler first, then apply the matching fix.',
  },
  memo: {
    title: 'Memoisation by hand',
    items: [
      { id: 'memo', name: 'memo(Component)', detail: 'Skips re-render if props are Object.is-equal', tone: 'blue' },
      { id: 'usememo', name: 'useMemo(fn, deps)', detail: 'Same computed value between renders', tone: 'green' },
      { id: 'usecallback', name: 'useCallback(fn, deps)', detail: 'Same function between renders', tone: 'violet' },
    ],
    caption: 'memo is useless if the parent passes a new object, array or inline function each render: hence all three together.',
  },
  'other-fixes': {
    title: 'Other fixes',
    items: [
      { id: 'virtual', name: 'Virtualise long lists', detail: 'TanStack Virtual, react-window', tone: 'blue' },
      { id: 'close', name: 'Keep state close', detail: 'Updates re-render less of the tree', tone: 'green' },
      { id: 'activity', name: '<Activity mode="hidden">', detail: 'Hide a subtree but keep its state', tone: 'violet' },
      { id: 'split', name: 'Split by route', detail: 'Frameworks do it automatically', tone: 'orange' },
    ],
    caption: 'Wrapping every function in useCallback costs memory and comparisons, and rarely helps.',
  },
})

const timeline = timelineVisual({
  transitions: {
    title: 'Urgent first',
    ends: ['keypress', 'list ready'],
    events: [
      { id: 'key', at: 0.04, label: 'keypress', tone: 'blue' },
      { id: 'input', at: 0.12, label: 'input updates', detail: 'urgent', tone: 'green' },
      { id: 'key2', at: 0.4, label: 'next key', detail: 'interrupts list', tone: 'blue' },
      { id: 'list', at: 0.92, label: 'list renders', detail: '10,000 rows', tone: 'violet' },
    ],
    ranges: [{ id: 'bg', from: 0.14, to: 0.92, label: 'transition', tone: 'violet' }],
    caption: 'Typing is urgent; re-filtering 10,000 rows isn’t. React interrupts the slow render to keep the input responsive.',
  },
})

export const reactPerformance: TechnicalTopic = {
  kind: 'technical',
  id: 'react-performance',
  title: 'Performance',
  summary: 'Memoisation, the React Compiler, code splitting, Suspense, transitions and long lists.',
  steps: [
    {
      id: 'causes',
      heading: 'Three reasons for slowness',
      explanation:
        'Most React apps are slow because they ship too much JavaScript, re-render too many components, or let slow work block urgent updates.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'memo',
      heading: 'Memoisation by hand',
      explanation:
        '`memo` skips a child’s re-render when its props are equal. `useMemo` keeps a computed value, and `useCallback` a function’s identity, the same between renders.\n\nThey work together: a memoised child still re-renders if it receives a new array or function each time.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'memo-code',
      heading: 'memo, useMemo and useCallback together',
      explanation:
        '`points` and `onSelect` keep their identity between renders, so the expensive `Chart` re-renders only when `raw` changes.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const Chart = memo(function Chart({ points, onSelect }) { /* expensive */ });

function Dashboard({ raw }) {
  const points = useMemo(() => aggregate(raw), [raw]);      // same array
  const onSelect = useCallback(id => setSelected(id), []);  // same function
  return <Chart points={points} onSelect={onSelect} />;
}`,
      },
    },
    {
      id: 'compiler',
      heading: 'The React Compiler',
      explanation:
        'The **React Compiler** is a stable build-time plugin that inserts memoisation automatically, at a finer grain than people do by hand. In a project using it, write plain components and keep `useMemo`/`useCallback` as an escape hatch.\n\nIt relies on the rules of React (pure rendering, no mutation), so lint rules matter **more**, not less.',
      callout: { kind: 'key-idea', text: 'With the Compiler, don’t memoise by hand at all.' },
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `// With the React Compiler: no memo, useMemo or useCallback
function Dashboard({ raw }) {
  const points = aggregate(raw);
  return <Chart points={points} onSelect={id => setSelected(id)} />;
}`,
      },
    },
    {
      id: 'suspense',
      heading: 'Code splitting and Suspense',
      explanation:
        '`lazy` loads a component’s code on first use. `<Suspense>` shows a fallback while anything inside is waiting: lazy code, or data read with `use(promise)` or a Suspense-enabled library.\n\nPlace boundaries where a loading state makes sense to the user; nested boundaries reveal content progressively.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const AdminPanel = lazy(() => import('./AdminPanel'));

<Suspense fallback={<Spinner />}>
  <AdminPanel />
</Suspense>`,
      },
    },
    {
      id: 'transitions',
      heading: 'Transitions keep urgent updates urgent',
      explanation:
        '`startTransition` marks an update as **non-urgent**: React can interrupt it for typing or clicks and finish it in the background. `useDeferredValue` renders a slow list with a lagging value.\n\nReact 19.3’s `<ViewTransition>` animates changes made inside transitions.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'other-fixes',
      heading: 'Long lists and other fixes',
      explanation:
        '**Virtualise** long lists so only the visible rows render. Keep state close to where it’s used. `<Activity mode="hidden">` (React 19.2) hides a subtree while keeping its state, for tabs you’ll return to.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'react-perf-measure',
      prompt: 'What should you do before optimising a slow React screen?',
      options: ['Measure with the React DevTools Profiler', 'Wrap everything in memo', 'Add useCallback everywhere', 'Switch to class components'],
      answer: 'Measure with the React DevTools Profiler',
      explanation: 'Then apply the fix that matches the cause.',
      stepId: 'causes',
    },
    {
      id: 'react-perf-memo-useless',
      prompt: 'A memo’d child still re-renders on every parent render. What’s the likely cause?',
      options: ['The parent passes a new object, array or inline function each render', 'memo is broken', 'The child uses state', 'Keys are missing'],
      answer: 'The parent passes a new object, array or inline function each render',
      explanation: 'Stabilise them with useMemo and useCallback.',
      stepId: 'memo',
    },
    {
      id: 'react-perf-usecallback-all',
      prompt: 'Should you wrap every function in useCallback?',
      options: ['No: it only helps when identity matters, and costs memory and comparisons', 'Yes, always', 'Only in class components', 'Only for event handlers'],
      answer: 'No: it only helps when identity matters, and costs memory and comparisons',
      explanation: 'Identity matters for a memoised child or an effect dependency. With the Compiler, don’t do it by hand.',
      stepId: 'other-fixes',
    },
    {
      id: 'react-perf-compiler',
      prompt: 'What does the React Compiler do?',
      options: ['Inserts memoisation automatically at build time', 'Compiles JSX to WebAssembly', 'Removes unused components', 'Type-checks props'],
      answer: 'Inserts memoisation automatically at build time',
      explanation: 'It relies on code following the rules of React.',
      stepId: 'compiler',
    },
    {
      id: 'react-perf-suspense',
      prompt: 'What does <Suspense> show while a lazy component loads?',
      options: ['Its fallback', 'Nothing', 'The previous page', 'An error boundary'],
      answer: 'Its fallback',
      explanation: 'It also waits for data read with use(promise).',
      stepId: 'suspense',
    },
    {
      id: 'react-perf-transition',
      prompt: 'Filtering 10,000 rows makes typing laggy. Which fix keeps the input responsive?',
      options: ['Wrap the filter update in startTransition, or use useDeferredValue', 'useLayoutEffect', 'Put the rows in context', 'Use index keys'],
      answer: 'Wrap the filter update in startTransition, or use useDeferredValue',
      explanation: 'React can interrupt the non-urgent render for typing.',
      stepId: 'transitions',
    },
    {
      id: 'react-perf-virtual',
      prompt: 'How do you render a list of 50,000 rows smoothly?',
      options: ['Virtualise it, rendering only visible rows', 'memo every row', 'Use index keys', 'Render it in an effect'],
      answer: 'Virtualise it, rendering only visible rows',
      explanation: 'TanStack Virtual or react-window.',
      stepId: 'other-fixes',
    },
  ],
}
