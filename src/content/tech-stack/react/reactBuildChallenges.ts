import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 11 and
 * the interview playbook, with Questions from its interview bank, Q141–150
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  watched: {
    title: 'What they watch',
    items: [
      { id: 'split', name: 'How you split components', holds: '1', tone: 'blue' },
      { id: 'state', name: 'Where state lives', detail: 'Say it out loud before you type', holds: '2', tone: 'violet' },
      { id: 'states', name: 'Loading and errors', detail: 'Handled without being asked', holds: '3', tone: 'orange' },
      { id: 'keys', name: 'Keys', holds: '4', tone: 'green' },
      { id: 'a11y', name: 'Accessibility', detail: 'Labels, roles, focus', holds: '5', tone: 'paper' },
    ],
    caption: 'Live builds take 30–45 minutes: a todo list, debounced search, a sortable table.',
  },
  'table-cart': {
    title: 'Two designs to explain',
    items: [
      { id: 'table', name: 'Sortable, paginated table', detail: 'sort and page in state or the URL; rows derived', tone: 'blue' },
      { id: 'aria', name: 'Sortable headers', detail: 'Buttons inside <th aria-sort>', tone: 'violet' },
      { id: 'products', name: 'Cart: product data', detail: 'Server state, in a query library', tone: 'orange' },
      { id: 'totals', name: 'Cart: totals', detail: 'Derived, never stored', tone: 'green' },
      { id: 'checkout', name: 'Cart: checkout', detail: 'An Action; prices validated on the server', tone: 'rose' },
    ],
    caption: 'Quantity changes are optimistic; the server stays the authority on prices.',
  },
})

export const reactBuildChallenges: TechnicalTopic = {
  kind: 'technical',
  id: 'react-build-challenges',
  title: 'React Build Challenges',
  summary: 'Live builds: a todo list, debounced search with useFetch, a modal, infinite scroll and a timer.',
  steps: [
    {
      id: 'watched',
      heading: 'What interviewers watch',
      explanation:
        'React live rounds are small apps built in 30–45 minutes. Interviewers watch how you split components, where you put state, and whether you handle loading, errors, keys and accessibility **without being asked**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'todos',
      heading: 'A todo list',
      explanation:
        'The visible list is **derived** from `todos` and `filter`, never stored. Updates use updater functions and copies. The delete button gets an `aria-label`, and every input has a label.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Todos() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all');
  const visible = todos.filter(t =>
    filter === 'all' || (filter === 'done' ? t.done : !t.done));   // derived
  function add(formData) {
    const title = formData.get('title').trim();
    if (title) setTodos(ts => [...ts, { id: crypto.randomUUID(), title, done: false }]);
  }
  const toggle = (id) => setTodos(ts => ts.map(x => x.id === id ? { ...x, done: !x.done } : x));
  return (
    <>
      <form action={add}><label>New todo <input name="title" /></label><button>Add</button></form>
      <ul>{visible.map(t => (
        <li key={t.id}>
          <label><input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} /> {t.title}</label>
          <button onClick={() => setTodos(ts => ts.filter(x => x.id !== t.id))}
            aria-label={\`Delete \${t.title}\`}>×</button>
        </li>))}
      </ul>
    </>
  );
}`,
      },
    },
    {
      id: 'use-fetch',
      heading: 'A useFetch hook',
      explanation:
        'Track one `status` (idle, loading, success, error), throw on a non-OK response, and **abort** in the cleanup so a stale response can’t land.\n\nSay in the interview that production code would use TanStack Query for caching, retries and de-duplication.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function useFetch(url) {
  const [state, setState] = useState({ status: 'idle' });
  useEffect(() => {
    if (!url) return;
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    fetch(url, { signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(\`HTTP \${r.status}\`); return r.json(); })
      .then(data => setState({ status: 'success', data }))
      .catch(e => { if (e.name !== 'AbortError') setState({ status: 'error', error: e.message }); });
    return () => ctrl.abort();
  }, [url]);
  return state;
}`,
      },
    },
    {
      id: 'search',
      heading: 'Search as you type',
      explanation:
        'Debounce the text before it reaches the URL, encode the query, and render each status: searching, an alert on error, results or “No results”.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Search() {
  const [text, setText] = useState('');
  const query = useDebouncedValue(text, 300);
  const result = useFetch(query ? \`/api/products?q=\${encodeURIComponent(query)}\` : null);
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} aria-label="Search products" />
      {result.status === 'loading' && <p>Searching…</p>}
      {result.status === 'error' && <p role="alert">{result.error}</p>}
      {result.status === 'success' &&
        (result.data.length ? <ProductList items={result.data} /> : <p>No results</p>)}
    </>
  );
}`,
      },
    },
    {
      id: 'modal',
      heading: 'An accessible modal',
      explanation:
        'Drive a native `<dialog>` from an effect. It traps focus, closes on Escape and returns focus to the opener. Label it with its heading.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; open ? d.showModal() : d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="modal-title">
      <h2 id="modal-title">{title}</h2>{children}
      <button onClick={onClose}>Close</button>
    </dialog>
  );
}`,
      },
    },
    {
      id: 'scroll-timer',
      heading: 'Infinite scroll and a drift-free timer',
      explanation:
        'Watch a sentinel element with `IntersectionObserver` and fetch the next page when it appears; virtualise if the list gets long.\n\nFor a countdown, **compute from the clock** rather than counting ticks, so it never drifts.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `useEffect(() => {
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && hasNextPage) fetchNextPage();
  });
  io.observe(sentinel.current);
  return () => io.disconnect();
}, [hasNextPage, fetchNextPage]);

function Countdown({ target }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{Math.ceil(Math.max(0, target - now) / 1000)}s</span>;
}`,
      },
    },
    {
      id: 'table-cart',
      heading: 'A table, a wizard and a cart',
      explanation:
        'A sortable table derives its rows from `sort` and `page`. A multi-step form keeps `{ step, values }` in a reducer and validates each step before moving on.\n\nIn a cart, product data is server state, totals are derived, quantity changes are optimistic, and checkout is an Action that validates prices on the server.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'react-build-first',
      prompt: 'What should you say before typing in a React live build?',
      options: ['Nothing: start coding', 'Where each piece of state will live', 'Which CSS framework you prefer', 'Your test coverage target'],
      answer: 'Where each piece of state will live',
      explanation: 'Interviewers watch how you split components and place state.',
      stepId: 'watched',
    },
    {
      id: 'react-build-derived',
      prompt: 'In the todo list, why isn’t the filtered list kept in state?',
      options: ['Filtering must happen in an effect', 'State can’t hold arrays', 'It would break keys', 'It can be derived from todos and filter during render'],
      answer: 'It can be derived from todos and filter during render',
      explanation: 'Don’t store what you can compute.',
      stepId: 'todos',
    },
    {
      id: 'react-build-fetch-ok',
      prompt: 'Why does useFetch throw when r.ok is false?',
      options: ['React requires it', 'To abort the request', 'fetch doesn’t reject on HTTP errors, so a 404 would otherwise look like success', 'To retry'],
      answer: 'fetch doesn’t reject on HTTP errors, so a 404 would otherwise look like success',
      explanation: 'fetch only rejects on network failure.',
      stepId: 'use-fetch',
    },
    {
      id: 'react-build-encode',
      prompt: 'Why wrap the search text in encodeURIComponent?',
      options: ['To debounce it', 'So characters such as & and spaces don’t break the query string', 'To encrypt it', 'To lowercase it'],
      answer: 'So characters such as & and spaces don’t break the query string',
      explanation: 'User text is never safe to drop straight into a URL.',
      stepId: 'search',
    },
    {
      id: 'react-build-dialog',
      prompt: 'Why use the native dialog element for a modal?',
      options: ['It works without JavaScript entirely', 'It’s the only way to overlay content', 'It traps focus, closes on Escape and returns focus to the opener', 'It renders faster'],
      answer: 'It traps focus, closes on Escape and returns focus to the opener',
      explanation: 'Accessibility comes built in when you call showModal().',
      stepId: 'modal',
    },
    {
      id: 'react-build-drift',
      prompt: 'Why does the countdown compute from Date.now() instead of decrementing each tick?',
      options: ['Date.now() is faster', 'Timers aren’t exact, so counting ticks drifts', 'setInterval can’t decrement', 'To support time zones'],
      answer: 'Timers aren’t exact, so counting ticks drifts',
      explanation: 'Compute the remaining time from the clock each tick.',
      stepId: 'scroll-timer',
    },
    {
      id: 'react-build-cart-totals',
      prompt: 'In a cart, how should totals be handled?',
      options: ['Fetched on every render', 'Kept in localStorage', 'Derived from the items, never stored', 'Stored in their own state'],
      answer: 'Derived from the items, never stored',
      explanation: 'Checkout validates prices on the server.',
      stepId: 'table-cart',
    },
  ],
}
