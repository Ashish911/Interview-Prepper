import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 4, with
 * Questions from its interview bank, Q43–60 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  'core-hooks': {
    title: 'The core hooks',
    items: [
      { id: 'state', name: 'useState, useReducer', detail: 'Values the UI shows', mark: 'RE-RENDERS', markTone: 'blue', tone: 'blue' },
      { id: 'ref', name: 'useRef', detail: 'Survives renders, not shown: timers, DOM', mark: 'SILENT', markTone: 'paper', tone: 'paper' },
      { id: 'context', name: 'useContext, use', detail: 'A value from a provider far up', mark: 'RE-RENDERS', markTone: 'blue', tone: 'violet' },
      { id: 'effect', name: 'useEffect', detail: 'Sync with something outside React', tone: 'orange' },
      { id: 'memo', name: 'useMemo, useCallback', detail: 'Cache a value or a function', tone: 'green' },
    ],
    caption: 'useId gives stable ids for htmlFor and aria-* that match on server and client.',
  },
  'more-hooks': {
    title: 'More to recognise',
    items: [
      { id: 'lazy', name: 'useState(() => …)', detail: 'Lazy init: runs on the first render only', tone: 'blue' },
      { id: 'layout', name: 'useLayoutEffect', detail: 'Before paint: measure layout; blocks painting', tone: 'orange' },
      { id: 'external', name: 'useSyncExternalStore', detail: 'Subscribe to an outside store safely', tone: 'violet' },
      { id: 'imperative', name: 'useImperativeHandle', detail: 'Limit what a parent can do through a ref', tone: 'green' },
    ],
    caption: 'useLayoutEffect blocks painting, so use it only to avoid a visible flicker.',
  },
})

const stack = stackVisual({
  rules: {
    title: 'Hooks by call order',
    layers: [
      { id: 'one', name: 'Slot 1: useState', note: 'name', tone: 'blue' },
      { id: 'two', name: 'Slot 2: useState', note: 'age', tone: 'blue' },
      { id: 'three', name: 'Slot 3: useEffect', tone: 'orange' },
      { id: 'four', name: 'Slot 4: useRef', tone: 'paper' },
    ],
    caption: 'React stores hook state in a list ordered by call position. Skip one call and every later hook lands in the wrong slot.',
  },
})

export const reactHooks: TechnicalTopic = {
  kind: 'technical',
  id: 'react-hooks',
  title: 'Hooks in Depth',
  summary: 'The rules of hooks, useReducer, refs, context, custom hooks and the hooks worth recognising.',
  steps: [
    {
      id: 'rules',
      heading: 'The rules of hooks',
      explanation:
        'React identifies each hook by its **call order**. That’s why hooks must be called only at the **top level** of a component or custom hook, never inside conditions, loops or nested functions.\n\n`use` is the one exception, because it doesn’t store state.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'core-hooks',
      heading: 'The core hooks',
      explanation:
        'Use `useState` for a value the UI shows and `useReducer` for related values with many ways to update them. Both re-render when they change. `useRef` survives renders **without** re-rendering. `use` reads a promise (with Suspense) or a context, even inside a condition.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'reducer',
      heading: 'useReducer: state with rules',
      explanation:
        'The reducer is a **pure function** of state and action, which you can unit test without React: the same idea as Redux, at component scale.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function cartReducer(state, action) {
  switch (action.type) {
    case 'added':   return { ...state, items: [...state.items, action.item] };
    case 'removed': return { ...state, items: state.items.filter(i => i.id !== action.id) };
    case 'cleared': return { ...state, items: [] };
    default: throw new Error(\`Unknown action \${action.type}\`);
  }
}
const [cart, dispatch] = useReducer(cartReducer, { items: [] });
dispatch({ type: 'added', item });`,
      },
    },
    {
      id: 'refs',
      heading: 'useRef: an escape hatch',
      explanation:
        'A ref is a **mutable box**: changing `ref.current` doesn’t re-render. Use it for DOM nodes and values such as timer ids.\n\nDon’t read or write `ref.current` during rendering, except to initialise it: output would then depend on something React doesn’t track.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const inputRef = useRef(null);
<input ref={inputRef} />
inputRef.current.focus();      // in a handler or effect

const renders = useRef(0);
renders.current++;             // changing it doesn't re-render`,
      },
    },
    {
      id: 'context',
      heading: 'Context',
      explanation:
        'Context passes a value to every component below a provider. In React 19 the context itself is the provider: no `.Provider` needed.\n\nEvery consumer re-renders when the value changes, so keep fast-changing state (form input, mouse position) out of one big context: split contexts, or use a store.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const ThemeContext = createContext('light');
function App() {
  const [theme, setTheme] = useState('dark');
  return <ThemeContext value={theme}><Page /></ThemeContext>;
}
function Button() {
  const theme = use(ThemeContext);   // or useContext
}`,
      },
    },
    {
      id: 'custom-hooks',
      heading: 'Custom hooks',
      explanation:
        'A custom hook is a function whose name starts with `use` and that calls other hooks. It shares **logic, not state**: each component that calls it gets its own copy.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function useDebouncedValue(value, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);   // cancel the previous timer
  }, [value, ms]);
  return debounced;
}
const query = useDebouncedValue(searchText);`,
      },
    },
    {
      id: 'more-hooks',
      heading: 'More hooks to recognise',
      explanation:
        'A **lazy initialiser**, `useState(() => parseCsv(raw))`, runs only on the first render. `useSyncExternalStore` subscribes to a store outside React safely under concurrent rendering. `useLayoutEffect` runs after DOM changes but before paint.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'react-hooks-if',
      prompt: 'Why can’t you call useState inside an if?',
      options: ['React matches hooks by call order, so skipping one shifts the rest', 'if blocks are not allowed in components', 'It creates a global variable', 'It works, just slowly'],
      answer: 'React matches hooks by call order, so skipping one shifts the rest',
      explanation: 'use is the one hook allowed in a condition, because it stores no state.',
      stepId: 'rules',
    },
    {
      id: 'react-hooks-ref-render',
      prompt: 'Changing ref.current does what?',
      options: ['Nothing visible: it doesn’t re-render', 'Re-renders the component', 'Re-renders the whole app', 'Throws in Strict Mode'],
      answer: 'Nothing visible: it doesn’t re-render',
      explanation: 'A ref is a mutable box that survives renders.',
      stepId: 'refs',
    },
    {
      id: 'react-hooks-reducer-test',
      prompt: 'Why is a reducer easy to test?',
      options: ['It is a pure function of state and action, testable without React', 'React generates tests for it', 'It has no inputs', 'It runs on the server'],
      answer: 'It is a pure function of state and action, testable without React',
      explanation: 'The same idea as Redux, at component scale.',
      stepId: 'reducer',
    },
    {
      id: 'react-hooks-useref-when',
      prompt: 'Which value belongs in useRef rather than useState?',
      options: ['A timer id', 'The text shown in a heading', 'A list rendered on screen', 'The selected tab'],
      answer: 'A timer id',
      explanation: 'It must survive renders but isn’t shown.',
      stepId: 'core-hooks',
    },
    {
      id: 'react-hooks-context-cost',
      prompt: 'Why not keep mouse position in a big app-wide context?',
      options: ['Every consumer re-renders whenever the value changes', 'Context can’t hold numbers', 'It leaks memory', 'Context is read-only'],
      answer: 'Every consumer re-renders whenever the value changes',
      explanation: 'Split contexts or use a store for fast-changing state.',
      stepId: 'context',
    },
    {
      id: 'react-hooks-custom-share',
      prompt: 'Two components call the same custom hook. Do they share its state?',
      options: ['No: each gets its own copy', 'Yes: custom hooks are singletons', 'Only if they share a parent', 'Only in development'],
      answer: 'No: each gets its own copy',
      explanation: 'Custom hooks share logic, not state.',
      stepId: 'custom-hooks',
    },
    {
      id: 'react-hooks-lazy',
      prompt: 'What is the difference between useState(parseCsv(raw)) and useState(() => parseCsv(raw))?',
      options: ['The function form only parses on the first render', 'There is none', 'The function form re-parses every render', 'The first form is lazy'],
      answer: 'The function form only parses on the first render',
      explanation: 'The first form parses on every render and throws the result away.',
      stepId: 'more-hooks',
    },
    {
      id: 'react-hooks-layout',
      prompt: 'When is useLayoutEffect the right choice?',
      options: ['To measure layout before paint and avoid a visible flicker', 'For all effects', 'For data fetching', 'For subscriptions'],
      answer: 'To measure layout before paint and avoid a visible flicker',
      explanation: 'It blocks painting, so use it sparingly.',
      stepId: 'more-hooks',
    },
  ],
}
