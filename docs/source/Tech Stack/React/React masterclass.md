# React masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the React Module (Tech Stack → React). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–11 each have a Topic of their own, in order. Part 9’s line about your own Playwright work stays out of the site too. The closing “Interview playbook” joins the last Topic, Part 11’s. Its companion, `React interview questions (150).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

React is one idea applied everywhere: the UI is a function of state, `UI = f(state)`. You describe what the screen should look like for the current state; when state changes, React calls your components again and updates only the DOM that differs. Almost every React question — re-renders, effects, keys, stale values — is a question about that loop.

The parts run in learning order, each with a runnable example, the trap interviewers use, and a “Connects to” line pointing at the practice questions at the end. It assumes the [JavaScript masterclass](https://claude.ai/artifact/TGyz7c8LbDsLNvrKDNe6FW), especially closures (Part 2) and the event loop (Part 5).

### Where React stands (December 2026)

- **React 19 is the current major version**; 19.3 (September 2026) made `<ViewTransition>` and Fragment refs stable. There is no React 20 announced.
- **React Compiler** is stable and memoises components automatically, so most hand-written `useMemo`/`useCallback` is no longer needed in new projects.
- **Frameworks are the recommended start:** react.dev points new apps to a framework such as Next.js or React Router; Vite is the common choice for a client-only app.
- **Server Components and Actions** are part of React 19 itself, used through a framework.

### Mapping from what you know

| You know | React equivalent |
| --- | --- |
| A Thymeleaf/JSP template plus a controller | A component: markup and logic in one function |
| Spring dependency injection | Context for app-wide values; props for everything else |
| Mutating a model object | Never: create a new state object and React re-renders |
| An `@EventListener` | An `onClick` / `onSubmit` prop |
| Lifecycle callbacks | Effects — but only to sync with things outside React |

Parts 2, 4 and 5 carry most interview weight; do those first if time is short.

The companion [React interview questions (150)](https://claude.ai/artifact/CT1zBN454N7W16NjVNesSp) maps every question to a part here.

## Part 1 — Components, JSX and props

A component is a JavaScript function that takes props and returns JSX describing the UI. It must be pure: the same props and state always return the same JSX, with no side effects during rendering.

```jsx
function OrderRow({ order, onCancel }) {          // props arrive as one object
  const overdue = order.dueDate < Date.now();     // derive values while rendering
  return (
    <li className={overdue ? 'row overdue' : 'row'}>
      {order.customer} — ${order.total.toFixed(2)}
      {order.status === 'open' && <button onClick={() => onCancel(order.id)}>Cancel</button>}
    </li>
  );
}

function OrderList({ orders, onCancel }) {
  if (orders.length === 0) return <p>No orders yet.</p>;
  return <ul>{orders.map(o => <OrderRow key={o.id} order={o} onCancel={onCancel} />)}</ul>;
}
```

### JSX rules

- JSX compiles to function calls (`jsx('li', {...})`); it is not HTML. Use `className`, `htmlFor`, camelCase events (`onClick`).
- Curly braces hold any JavaScript expression — not statements. Use ternaries, `&&` and `.map()`; put `if` above the `return`.
- Return one root; wrap siblings in a fragment `<>...</>`.
- Component names start with a capital letter, or React treats them as HTML tags.
- **The `&&` trap:** `{count && <Badge />}` renders `0` when count is 0. Write `{count > 0 && <Badge />}`.

### Props

Props flow one way, parent to child, and are read-only — a child never changes its props. To let a child affect the parent, pass a callback (`onCancel` above). `children` is the prop for nested content, and it is how you build layout components:

```jsx
function Card({ title, children }) {
  return <section className="card"><h2>{title}</h2>{children}</section>;
}
<Card title="Today"><OrderList orders={orders} onCancel={cancel} /></Card>
```

In React 19, `ref` is an ordinary prop for function components, so `forwardRef` is no longer needed.

### Composition over inheritance

React has no component inheritance. You reuse behaviour by composing components (children, render props) and by extracting custom hooks (Part 4). If you reach for `extends`, you want a custom hook.

**Interview trap:** “Why must components be pure?” — React may call them more than once (Strict Mode does so deliberately in development), pause or discard a render, and render in any order. Side effects during render would run unpredictably.

### Class components and Strict Mode

You will meet class components in older code: `class Profile extends React.Component` with `this.state`, `this.setState` and lifecycle methods (`componentDidMount`, `componentDidUpdate`, `componentWillUnmount`). Function components with hooks replaced them; the one thing still written as a class is an error boundary (Part 10). `<StrictMode>` wraps your app in development and deliberately double-invokes renders and effects so impure code and missing cleanups show up early.

**Connects to:** practice Q1–Q4 below; bank Q1–14.

## Part 2 — State and rendering

A component re-renders for exactly three reasons: its own state changed, its parent re-rendered, or a context it reads changed. Props changing is not a separate trigger — new props only arrive because the parent rendered.

*Diagram: State changes re-run components; React commits only the differences (the render cycle · trigger, render, commit, paint, effects)*

“Rendering” means calling your function, not touching the DOM. React compares the new JSX with the previous output and commits only the differences, so a re-render that produces the same output is cheap.

### State is a snapshot

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  function addThree() {
    setCount(count + 1); setCount(count + 1); setCount(count + 1); // count stays 0 in this render → 1
  }
  function addThreeCorrectly() {
    setCount(c => c + 1); setCount(c => c + 1); setCount(c => c + 1); // updater functions queue → 3
  }
  return <button onClick={addThreeCorrectly}>{count}</button>;
}
```

- `setCount` doesn’t change `count` in the running function; it schedules a render where `count` has the new value.
- Updates are **batched**: several `setState` calls in one event (or a timeout, or a promise) produce one render.
- Use an updater function (`c => c + 1`) when the next value depends on the previous one.

### Never mutate state

React decides whether state changed with `Object.is`. Mutating an object and setting the same reference means “no change”, and nothing renders.

```jsx
setUser({ ...user, address: { ...user.address, city: 'Melbourne' } }); // copy each changed level
setItems(items.filter(i => i.id !== id));                             // remove
setItems([...items, newItem]);                                        // add
setItems(items.map(i => i.id === id ? { ...i, done: true } : i));     // update one
```

### Reconciliation and keys

React matches old and new elements by **type and position**. A different element type at the same spot destroys the old subtree (and its state). In lists, the `key` tells React which item is which across renders.

- Use a stable, unique id from your data as the key.
- **Index as key breaks** when items are inserted, removed or reordered: state (an input’s text, a checkbox) stays at the position and ends up on the wrong item.
- Changing a component’s `key` deliberately resets it: `<Profile key={userId} />` gives a fresh component for each user.

### Where state lives

State belongs to a position in the tree. Two components that need the same data should get it from their closest common parent (“lifting state up”). Don’t copy props into state, and don’t store anything you can compute while rendering — derive it.

**Interview trap:** “I called setState and logged the value — why is it old?” — state is a snapshot per render; the new value arrives on the next render. Log it in the render body or compute the next value into a variable first.

**Connects to:** practice Q5–Q9; bank Q15–30.

## Part 3 — Events, forms and Actions

Event handlers are where side effects belong: they run because the user did something, not because a component rendered. React 19 adds Actions, which handle the pending, error and optimistic states of a form submission for you.

### Event handlers

```jsx
<button onClick={handleClick}>Save</button>        // pass the function
<button onClick={() => remove(item.id)}>Delete</button> // wrap to pass arguments
<button onClick={handleClick()}>Wrong</button>     // calls it during render!
```

React passes a synthetic event that wraps the browser event with the same API (`e.preventDefault()`, `e.stopPropagation()`, `e.target`). Handlers are attached at the root, not on each element, but behave as if they were on the element.

### Controlled vs uncontrolled inputs

|  | Controlled | Uncontrolled |
| --- | --- | --- |
| Source of truth | React state | The DOM |
| Code | `value={name} onChange={e => setName(e.target.value)}` | `defaultValue="x"`, read with a ref or `FormData` |
| Good for | Live validation, dependent fields, formatting as you type | Simple forms, file inputs, forms submitted with Actions |

For large forms, a library such as React Hook Form (uncontrolled under the hood) plus Zod for validation is the common production choice.

### Actions (React 19)

An Action is an async function passed to a form or wrapped in a transition. React tracks its pending state and errors, and resets the form after success.

```jsx
function AddTodo({ addTodo }) {
  const [error, submitAction, isPending] = useActionState(async (prevError, formData) => {
    const title = formData.get('title');
    if (!title) return 'Title is required';
    try { await addTodo(title); return null; }
    catch (e) { return e.message; }
  }, null);

  return (
    <form action={submitAction}>
      <input name="title" />
      <button disabled={isPending}>{isPending ? 'Saving…' : 'Add'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
```

| Hook | What it gives you |
| --- | --- |
| `useActionState(fn, initial)` | `[state, action, isPending]` for a form action |
| `useFormStatus()` | Pending state of the parent form, read from a nested submit button |
| `useOptimistic(state, updateFn)` | Show the expected result immediately; React rolls back if the action fails |
| `useTransition()` | `[isPending, startTransition]` for actions outside forms |

```jsx
const [optimisticTodos, addOptimistic] = useOptimistic(todos, (current, title) => [...current, { title, pending: true }]);
```

**Interview trap:** “Why does my form reload the page?” — a plain `onSubmit` handler must call `e.preventDefault()`. With `<form action={fn}>` React handles that for you.

**Connects to:** practice Q10–Q12; bank Q31–42.

## Part 4 — Hooks in depth

Hooks let a function component keep state and reach React features. React identifies each hook by its call order, which is why the two rules exist: call hooks only at the top level of a component or custom hook, and never inside conditions, loops or nested functions.

### The core hooks

| Hook | Use it for | Re-renders when it changes? |
| --- | --- | --- |
| `useState` | A value the UI shows | Yes |
| `useReducer` | Several related values, or many ways to update them | Yes |
| `useRef` | A value that must survive renders but isn’t shown (timer ids, DOM nodes) | No |
| `useContext` | A value from a provider far up the tree (theme, user, locale) | Yes, when the provider value changes |
| `useEffect` | Syncing with something outside React (Part 5) | — |
| `useMemo` / `useCallback` | Caching a computed value / a function between renders (Part 7) | — |
| `use` | Reading a promise (with Suspense) or a context, even inside a condition | — |
| `useId` | Stable ids for `htmlFor` / `aria-*` that match on server and client | — |

### useReducer: state with rules

```jsx
function cartReducer(state, action) {
  switch (action.type) {
    case 'added':   return { ...state, items: [...state.items, action.item] };
    case 'removed': return { ...state, items: state.items.filter(i => i.id !== action.id) };
    case 'cleared': return { ...state, items: [] };
    default: throw new Error(`Unknown action ${action.type}`);
  }
}
const [cart, dispatch] = useReducer(cartReducer, { items: [] });
dispatch({ type: 'added', item });
```

The reducer is a pure function you can unit test without React — the same idea as Redux, at component scale.

### useRef: an escape hatch

```jsx
const inputRef = useRef(null);
<input ref={inputRef} />
inputRef.current.focus();          // DOM access in a handler or effect

const renders = useRef(0);
renders.current++;                 // mutable box; changing it doesn't re-render
```

Don’t read or write `ref.current` during rendering (except to initialise it); it makes output depend on something React doesn’t track.

### Context

```jsx
const ThemeContext = createContext('light');
function App() {
  const [theme, setTheme] = useState('dark');
  return <ThemeContext value={theme}><Page /></ThemeContext>; // React 19: no .Provider needed
}
function Button() { const theme = use(ThemeContext); /* or useContext */ }
```

Context is for values many components read and that change rarely. Every consumer re-renders when the value changes, so don’t put fast-changing state (form input, mouse position) in one big context; split contexts or use a store.

### Custom hooks

A custom hook is a function whose name starts with `use` and that calls other hooks. It shares *logic*, not state — each component calling it gets its own copy.

```jsx
function useDebouncedValue(value, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);        // cleanup cancels the previous timer
  }, [value, ms]);
  return debounced;
}
const query = useDebouncedValue(searchText);
```

**Interview trap:** “Why can’t hooks be called in an `if`?” — React stores hook state in a list ordered by call position. Skipping a call on one render shifts every later hook onto the wrong slot. (`use` is the one exception, because it doesn’t store state.)

### More hooks you should recognise

```jsx
const [rows, setRows] = useState(() => parseCsv(raw));   // lazy init: runs only on the first render

function usePrevious(value) {                            // previous render's value
  const ref = useRef();
  useEffect(() => { ref.current = value; }, [value]);
  return ref.current;
}

function useOnlineStatus() {                             // external store, safe under concurrent rendering
  return useSyncExternalStore(
    (cb) => { addEventListener('online', cb); addEventListener('offline', cb);
              return () => { removeEventListener('online', cb); removeEventListener('offline', cb); }; },
    () => navigator.onLine,
  );
}
```

- `useLayoutEffect` runs after DOM changes but before the browser paints — use it only to measure layout and avoid a visible flicker, because it blocks painting.
- `useImperativeHandle(ref, () => ({ focus }))` limits what a parent can do through a ref.
- `useLocalStorage`: a lazy `useState` initialiser that reads and parses storage inside `try/catch`, plus an effect that writes JSON when the value changes.

**Connects to:** practice Q13–Q17; bank Q43–60.

## Part 5 — Effects and stale closures

An effect synchronises a component with something outside React — a WebSocket, a browser API, a third-party widget, a timer. If no external system is involved, you almost certainly don’t need an effect, and adding one causes extra renders and bugs.

### Anatomy of an effect

```jsx
useEffect(() => {
  const conn = createConnection(roomId);   // 1. set up
  conn.connect();
  return () => conn.disconnect();          // 2. clean up (before re-running and on unmount)
}, [roomId]);                               // 3. re-run when roomId changes
```

| Dependency array | Runs |
| --- | --- |
| omitted | After every render |
| `[]` | Once after mount (cleanup on unmount) |
| `[a, b]` | After mount and whenever `a` or `b` changed (`Object.is`) |

In development, Strict Mode mounts, unmounts and re-mounts every component once, so each effect runs setup → cleanup → setup. That double run is deliberate: if it breaks your app, your cleanup is missing.

### You might not need an effect

| Instead of an effect that… | Do this |
| --- | --- |
| Computes `fullName` from `first` and `last` into state | Compute it during render |
| Filters a list when the filter changes | Compute during render (memoise only if slow) |
| Resets state when a prop changes | Pass a `key` so the component remounts |
| Sends a POST when a button is clicked | Do it in the click handler |
| Notifies the parent after state changes | Call the parent’s callback in the same handler |
| Fetches data in every component | Use a framework loader or a data library (Part 6) |

### Stale closures

Each render’s functions close over that render’s props and state (JavaScript masterclass, Part 2). An effect or interval created in an old render keeps seeing old values.

```jsx
function Ticker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCount(count + 1), 1000); // BUG: count is always 0 here
    return () => clearInterval(id);
  }, []);                                                     // dependency left out
}
```

Three fixes, best first:

1. **Updater function:** `setCount(c => c + 1)` — no need to read `count` at all.
2. **Correct dependencies:** list `count`; the interval is recreated each time (fine here, wasteful elsewhere).
3. **`useEffectEvent`** (stable since React 19.2): wrap logic that should read the latest values without re-running the effect.

```jsx
const onTick = useEffectEvent(() => logVisit(url, cartCount)); // always sees latest values
useEffect(() => { const id = setInterval(onTick, 5000); return () => clearInterval(id); }, []);
```

Keep the `react-hooks` ESLint plugin on. It flags missing dependencies, and silencing it is almost always the bug.

### Fetching in an effect (when you must)

```jsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then(r => r.json()).then(setUser)
    .catch(e => { if (e.name !== 'AbortError') setError(e); });
  return () => controller.abort();   // stops a slow old response overwriting a newer one
}, [id]);
```

Without the abort, switching quickly from user 1 to user 2 can show user 1’s data if that response arrives last — a race condition interviewers like to ask about.

**Connects to:** practice Q18–Q22; bank Q61–76.

## Part 6 — State architecture and data fetching

The most useful split in a React app is between **server state** (data owned by a backend, which you cache and re-fetch) and **client state** (UI state owned by the browser). Treating server data as ordinary client state is the source of most hand-rolled loading, caching and staleness bugs.

### Choose by kind of state

| Kind of state | Example | Where it goes |
| --- | --- | --- |
| Local UI | Is this dropdown open? | `useState` in the component |
| Shared by siblings | Selected order in a list and its detail panel | Lift to the common parent |
| App-wide, rarely changes | Logged-in user, theme, locale | Context |
| App-wide, changes often | Cart, editor document, multi-step wizard | A store: Zustand, Redux Toolkit, Jotai |
| Server data | Orders, products, profile | TanStack Query, SWR, or a framework loader |
| URL state | Filters, page number, selected tab | Search params (shareable, survives refresh) |
| Form state | Field values and validation | Uncontrolled inputs + Actions, or React Hook Form |

Start local and move state up or out only when a real need appears.

### Server state with TanStack Query

```jsx
function Orders({ customerId }) {
  const { data, isPending, error } = useQuery({
    queryKey: ['orders', customerId],          // cache key: different id → different cache entry
    queryFn: () => api.getOrders(customerId),
    staleTime: 30_000,                         // treat data as fresh for 30 s
  });
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: api.cancelOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }), // refetch affected lists
  });
  if (isPending) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return <OrderList orders={data} onCancel={id => cancel.mutate(id)} />;
}
```

You get caching, request de-duplication, background refresh, retries and race-condition safety — everything Part 5’s manual fetch lacked. It is a stale-while-revalidate cache, the same pattern as the Caching masterclass’s cache-aside, applied in the browser.

### Redux Toolkit vs Zustand vs Context

- **Context** is dependency injection, not a state manager: fine for values that rarely change.
- **Zustand** is a tiny store with selector-based subscriptions; components re-render only when the slice they select changes.
- **Redux Toolkit** adds strict patterns (slices, actions, devtools time-travel) and RTK Query; worth it for large teams and complex flows.

### Avoiding prop drilling

Passing a prop through four layers that don’t use it is a smell, but the first fix is usually composition, not context: pass the finished element as `children` so intermediate components never see the data.

**Interview trap:** “Where would you store the current search filter?” — in the URL search params, so the view is shareable, bookmarkable and survives a refresh; read it with your router’s hook.

### Cache settings, selectors and waterfalls

- **staleTime** is how long data counts as fresh (no refetch); **gcTime** is how long unused data stays in the cache before being dropped.
- **Selectors** (`useStore(s => s.cart.count)`) subscribe a component to one slice, so unrelated changes don’t re-render it.
- **Waterfalls** happen when a child only starts fetching after its parent’s fetch finishes. Fetch in parallel at the route level (loaders, `Promise.all`, prefetching) or move the fetching to Server Components.
- **Real-time:** subscribe to a WebSocket or SSE stream in an effect and write incoming events into the query cache with `queryClient.setQueryData`.

**Connects to:** practice Q23–Q25; bank Q77–90.

## Part 7 — Performance: memoisation, the Compiler, Suspense and transitions

Most React apps are slow for three reasons: too much JavaScript shipped, too many components re-rendering, or slow work blocking urgent updates. Measure with the React DevTools Profiler first, then apply the matching fix.

### Memoisation by hand

| Tool | Caches | Use when |
| --- | --- | --- |
| `memo(Component)` | The component’s output; skips re-render if props are `Object.is`-equal | A child re-renders often with the same props and is expensive |
| `useMemo(fn, deps)` | A computed value | The computation is slow, or the value is a prop to a memoised child |
| `useCallback(fn, deps)` | A function’s identity | The function is a prop to a memoised child or an effect dependency |

```jsx
const Chart = memo(function Chart({ points, onSelect }) { /* expensive */ });
function Dashboard({ raw }) {
  const points = useMemo(() => aggregate(raw), [raw]);          // same array between renders
  const onSelect = useCallback(id => setSelected(id), []);      // same function between renders
  return <Chart points={points} onSelect={onSelect} />;
}
```

`memo` is useless if a parent passes a new object, array or inline function on every render — that is why the three appear together.

### React Compiler

The React Compiler is a build-time plugin that inserts this memoisation automatically, at a finer grain than people do by hand. In a project using it, write plain components and reach for `useMemo`/`useCallback` only as an escape hatch. It relies on your code following the rules of React (pure rendering, no mutation), so the lint rules matter more, not less.

### Code splitting

```jsx
const AdminPanel = lazy(() => import('./AdminPanel'));
<Suspense fallback={<Spinner />}><AdminPanel /></Suspense>
```

Split by route first; frameworks do this automatically.

### Suspense

`<Suspense>` shows a fallback while anything inside is waiting — lazy code, or data read with `use(promise)` or a Suspense-enabled library. Place boundaries where a loading state makes sense to the user; nested boundaries reveal content progressively.

### Transitions: keep urgent updates urgent

```jsx
const [isPending, startTransition] = useTransition();
function onTabClick(tab) {
  startTransition(() => setTab(tab));   // non-urgent: React can interrupt it for typing or clicks
}
const deferredQuery = useDeferredValue(query); // render the slow list with a lagging value
```

Typing into an input is urgent; re-filtering 10,000 rows is not. Transitions let React keep the input responsive and finish the slow render in the background. React 19.3’s `<ViewTransition>` animates changes made inside transitions.

### Long lists and other fixes

- Virtualise long lists (TanStack Virtual, react-window): render only the visible rows.
- Keep state close to where it’s used so updates re-render less of the tree.
- `<Activity mode="hidden">` (React 19.2) hides a subtree while keeping its state, for tabs you will return to.

**Interview trap:** “Should I wrap every function in `useCallback`?” — no. It costs memory and comparisons, and only helps when identity matters (a memoised child or an effect dependency). With the Compiler, don’t do it by hand at all.

**Connects to:** practice Q26–Q29; bank Q91–106.

## Part 8 — Rendering strategies, Server Components and frameworks

Where HTML is produced is now a design choice per page. The trade is always the same: rendering on the server gives faster first paint and SEO; rendering in the browser gives rich interactivity without server round trips.

### Rendering strategies

| Strategy | HTML produced | Good for | Cost |
| --- | --- | --- | --- |
| CSR (client-side) | In the browser after JS loads | Dashboards behind a login | Slow first paint, weak SEO |
| SSR (server-side) | On the server per request, then hydrated | Personalised, SEO-relevant pages | Server cost per request |
| SSG (static) | At build time | Docs, marketing, blogs | Stale until rebuilt |
| ISR / revalidation | Static, regenerated on a schedule or on demand | Product catalogues | Brief staleness |
| Streaming SSR | Sent in chunks as Suspense boundaries resolve | Pages with slow sections | Needs a framework |

**Hydration** is React attaching event handlers to server-rendered HTML. A hydration mismatch (server and client render different output, e.g. using `Date.now()` or `window` during render) causes warnings and re-rendering.

### React Server Components (RSC)

Server Components run only on the server (or at build time). They can be `async`, read a database directly, and ship **zero JavaScript** to the browser. Client Components, marked with `'use client'`, are ordinary interactive components.

```jsx
// app/orders/page.jsx — a Server Component (the default in Next.js App Router)
export default async function OrdersPage() {
  const orders = await db.order.findMany();       // runs on the server only
  return <OrderTable orders={orders} />;           // OrderTable can be a client component
}

// OrderTable.jsx
'use client';
export function OrderTable({ orders }) { const [sort, setSort] = useState('date'); /* ... */ }

// actions.js — a Server Function callable from a form
'use server';
export async function cancelOrder(formData) { await db.order.cancel(formData.get('id')); }
```

Rules: Server Components can’t use state, effects or browser APIs. Client Components can’t import Server Components, but can receive them as `children`. Props crossing the boundary must be serialisable (no functions, except Server Functions).

### Choosing a setup

| Need | Choose |
| --- | --- |
| Full-stack app, SEO, RSC | Next.js (App Router) |
| Data loaders and actions per route, can start as an SPA | React Router (framework mode) |
| Pure client SPA behind a login, separate Java or Node API | Vite + React + TanStack Router or React Router |
| Content site | Astro with React islands, or a static framework |

For your background, a Vite SPA talking to a Spring Boot or Node API is a perfectly defensible architecture; know Next.js well enough to explain RSC and when you’d choose it.

**Interview trap:** “Is SSR the same as Server Components?” — no. SSR turns *client* components into HTML on the server and still ships their JavaScript to hydrate. Server Components never ship their code at all. They are usually used together.

**Connects to:** practice Q30–Q32; bank Q107–118.

## Part 9 — Testing, accessibility and TypeScript

Test React the way a user uses it: find things by what they see and do, not by component internals. That one principle makes tests survive refactors and pushes you towards accessible markup at the same time.

### The testing stack

| Level | Tool | Tests |
| --- | --- | --- |
| Unit | Vitest (or Jest) | Pure functions, reducers, custom hooks (`renderHook`) |
| Component | React Testing Library + `user-event` | A component renders and responds to interaction |
| API mocking | Mock Service Worker (MSW) | Real `fetch` calls intercepted at the network layer |
| End-to-end | Playwright | Real browser, full app, critical journeys |

```jsx
test('shows an error when the title is empty', async () => {
  const user = userEvent.setup();
  render(<AddTodo addTodo={vi.fn()} />);
  await user.click(screen.getByRole('button', { name: /add/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
});
```

Query priority: `getByRole` → `getByLabelText` → `getByText` → `getByTestId` as a last resort. `findBy*` waits for async UI; `queryBy*` returns null for asserting something is absent.

Your Playwright work on the StudyNet tests carries straight over to React end-to-end testing.

### Accessibility essentials

- Use real elements: `<button>` for actions, `<a href>` for navigation, `<label>` tied to every input.
- Every image has `alt` (empty `alt=""` if decorative).
- Manage focus when content changes: move focus into an opened dialog and back when it closes.
- Announce async results with `role="alert"` or `aria-live`.
- Check with the keyboard only, and with axe (browser extension or `jest-axe` / Playwright’s axe integration).

### TypeScript with React

```tsx
type ButtonProps = {
  variant?: 'primary' | 'ghost';
  onClick: () => void;
  children: React.ReactNode;
} & React.ComponentPropsWithoutRef<'button'>;   // accept all native button props

function Button({ variant = 'primary', children, ...rest }: ButtonProps) {
  return <button className={variant} {...rest}>{children}</button>;
}

const [user, setUser] = useState<User | null>(null);   // annotate when the initial value is too narrow
function onChange(e: React.ChangeEvent<HTMLInputElement>) { setName(e.target.value); }
```

Type props with a `type` or `interface`, let inference handle most hooks, and model loading states as a discriminated union (`{ status: 'loading' } | { status: 'ok'; data: Order[] } | { status: 'error'; error: string }`) so impossible states can’t be represented.

### Accessible modals and testing hooks

A modal needs a dialog role (the native `<dialog>` element with `showModal()` gives you this plus focus trapping and Escape), focus moved inside on open, and focus returned to the trigger on close. Test custom hooks with `renderHook(() => useCounter())` and `act(() => result.current.increment())`.

**Connects to:** practice Q33–Q35; bank Q119–130.

## Part 10 — Routing, error boundaries, styling, patterns and internals

Real apps need navigation, a way to survive render errors, a styling approach and a few reusable component patterns. Senior interviews then ask what React does underneath: Fiber and update priorities.

### Routing

A client-side router intercepts link clicks, updates the URL with the History API and renders the matching route without reloading the page.

```jsx
// React Router (data mode): routes with loaders, nested layouts and protected sections
const router = createBrowserRouter([
  { path: '/', element: <Layout />, errorElement: <ErrorPage />, children: [
    { index: true, element: <Home /> },
    { path: 'orders/:id', element: <Order />, loader: ({ params }) => api.getOrder(params.id) },
    { element: <RequireAuth />, children: [{ path: 'admin', element: <Admin /> }] },
  ]},
]);

function RequireAuth() {
  const user = useUser();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
```

Client-side route protection is only for user experience; the API must still check authorisation on every request. TanStack Router is a strongly typed alternative; Next.js routes by file system.

### Error boundaries and portals

```jsx
import { ErrorBoundary } from 'react-error-boundary';
<ErrorBoundary fallback={<p>Something went wrong.</p>}>
  <OrdersPanel />
</ErrorBoundary>
```

Error boundaries catch errors thrown while rendering their children and show a fallback instead of a blank page. They do not catch errors in event handlers, timers or async code — handle those with `try/catch` and state. Place them around independent regions so one broken widget doesn’t take down the page.

`createPortal(children, document.body)` renders into another DOM node (modals, tooltips, toasts) while keeping React context and event bubbling through the React tree.

### Styling options

| Approach | How | Trade-offs |
| --- | --- | --- |
| CSS Modules | `import s from './Card.module.css'` | Scoped class names, plain CSS, no runtime |
| Tailwind CSS | Utility classes in markup | Fast to build, consistent design tokens, long class lists |
| Runtime CSS-in-JS (styled-components, Emotion) | Styles written in JS | Dynamic styles; runtime cost; awkward with Server Components |
| Zero-runtime CSS-in-JS (vanilla-extract, Panda) | Styles extracted at build | Typed styles without runtime cost |
| Component libraries (MUI, Mantine, shadcn/ui) | Pre-built components | Speed vs bundle size and customisation |

### Component patterns

- **Compound components:** `<Tabs>`, `<Tabs.List>`, `<Tabs.Panel>` share state through context, giving callers flexible markup.
- **Render props and higher-order components:** older ways to share logic (`<DataSource render={d => ...} />`, `withAuth(Component)`); custom hooks replaced them for most uses.
- **Controlled vs uncontrolled components:** let callers pass `value`/`onChange` or manage state internally with `defaultValue`.
- **Headless libraries** (Radix, React Aria, TanStack Table) give behaviour and accessibility without styling.

### Internals: Fiber and priorities

React represents the component tree as **fibers**, units of work it can pause, resume, prioritise or throw away. Updates are assigned priority **lanes**: discrete input (a click, a keypress) is urgent; transitions and deferred values are lower priority and can be interrupted. That is what makes concurrent features — transitions, Suspense, streaming — possible. You rarely touch this directly, but it explains why render must be pure: React may run your component several times before committing once.

**Connects to:** bank Q131–140 (and Q13, Q87, Q89, Q103).

## Part 11 — Build challenges with worked solutions

React live rounds are small apps built in 30–45 minutes. Interviewers watch how you split components, where you put state, and whether you handle loading, errors, keys and accessibility without being asked. Each solution below is a compact reference, not the only answer.

### Todo list (Parts 1, 2)

```jsx
function Todos() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all');
  const visible = todos.filter(t => filter === 'all' || (filter === 'done' ? t.done : !t.done)); // derived
  function add(formData) {
    const title = formData.get('title').trim();
    if (title) setTodos(ts => [...ts, { id: crypto.randomUUID(), title, done: false }]);
  }
  return (
    <>
      <form action={add}><label>New todo <input name="title" /></label><button>Add</button></form>
      <ul>{visible.map(t => (
        <li key={t.id}>
          <label><input type="checkbox" checked={t.done}
            onChange={() => setTodos(ts => ts.map(x => x.id === t.id ? { ...x, done: !x.done } : x))} /> {t.title}</label>
          <button onClick={() => setTodos(ts => ts.filter(x => x.id !== t.id))} aria-label={`Delete ${t.title}`}>×</button>
        </li>))}
      </ul>
      <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter">
        <option value="all">All</option><option value="open">Open</option><option value="done">Done</option>
      </select>
    </>
  );
}
```

### Search as you type, and a useFetch hook (Parts 4, 5)

```jsx
function useFetch(url) {
  const [state, setState] = useState({ status: 'idle' });
  useEffect(() => {
    if (!url) return;
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    fetch(url, { signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(data => setState({ status: 'success', data }))
      .catch(e => { if (e.name !== 'AbortError') setState({ status: 'error', error: e.message }); });
    return () => ctrl.abort();
  }, [url]);
  return state;
}

function Search() {
  const [text, setText] = useState('');
  const query = useDebouncedValue(text, 300);                        // Part 4
  const result = useFetch(query ? `/api/products?q=${encodeURIComponent(query)}` : null);
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} aria-label="Search products" />
      {result.status === 'loading' && <p>Searching…</p>}
      {result.status === 'error' && <p role="alert">{result.error}</p>}
      {result.status === 'success' && (result.data.length ? <ProductList items={result.data} /> : <p>No results</p>)}
    </>
  );
}
```

Say in the interview that production code would use TanStack Query for caching, retries and deduplication.

### Sortable, paginated table (Parts 2, 6)

Keep `sort` (`{ key, dir }`) and `page` in state or URL params; derive `rows = sortBy(data, sort).slice(page * size, (page + 1) * size)`; render sortable headers as buttons inside `<th aria-sort="ascending">`; disable Previous/Next at the ends.

### Accessible modal (Parts 9, 10)

```jsx
function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; open ? d.showModal() : d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="modal-title">
      <h2 id="modal-title">{title}</h2>{children}
      <button onClick={onClose}>Close</button>
    </dialog>
  );
}
```

The native dialog traps focus, closes on Escape and returns focus to the opener.

### Multi-step form (Parts 3, 4)

`useReducer` holds `{ step, values }`; each step validates its own fields with a schema before `next`; a summary step shows everything; the final submit is an Action with pending and error state.

### Infinite scroll and a drift-free timer (Parts 5, 6, 7)

```jsx
const sentinel = useRef(null);
useEffect(() => {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && hasNextPage) fetchNextPage(); });
  io.observe(sentinel.current);
  return () => io.disconnect();
}, [hasNextPage, fetchNextPage]);       // with useInfiniteQuery; virtualise if lists get long

function Countdown({ target }) {         // compute from the clock, don't count ticks
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, target - now);
  return <span>{Math.ceil(left / 1000)}s</span>;
}
```

### Optimistic like and cart design (Parts 3, 6)

- **Like:** `useOptimistic(liked)` flips immediately inside the Action; if the request fails React reverts. Disable the button while pending to avoid duplicate requests.
- **Cart:** product data is server state (query library); the cart is a store or server-backed resource; totals are derived, never stored; quantity changes are optimistic; checkout is an Action that validates prices on the server.

**Connects to:** bank Q141–150 (and Q42, Q55, Q144).

## Interview playbook

React interviews mix concept questions (rendering, hooks, effects), a live build (a todo list, search with debounce, a data table with sorting) and a design discussion (state architecture, rendering strategy). In the live build, talk through where each piece of state lives before you type.

- **Live build checklist:** stable keys, no mutation, derived values computed not stored, loading and error states, a cleanup for every timer or subscription, accessible labels.
- **When asked “how would you optimise this?”:** measure with the Profiler first, then name the cause (re-renders, bundle size, blocking work) and its matching fix from Part 7.
- **Full-stack angle:** you can describe a React front end talking to a Spring Boot or Node API, how you’d handle auth tokens, and where caching sits. Use only systems you actually built or can explain in depth.
- **Your own story:** one real bug you fixed (a stale closure, a race condition, a re-render loop) beats any definition. Use only real experience.

## Practice questions

- Q1. What is a component, and why must it be pure?

  A function from props/state to JSX. React may re-run, pause or discard renders (Strict Mode double-calls in dev), so rendering must have no side effects. (Part 1)
- Q2. What does JSX compile to?

  Calls like jsx(type, props) that create plain element objects describing the UI. (Part 1)
- Q3. Why does {count && \<Badge />} sometimes render 0?

  && returns the left side when falsy, and React renders the number 0. Use count > 0 &&. (Part 1)
- Q4. How does a child update its parent's data?

  The parent passes a callback prop; the child calls it. Props themselves are read-only. (Part 1)
- Q5. What causes a component to re-render?

  Its state changes, its parent re-renders, or a context it reads changes. (Part 2)
- Q6. Why do three setCount(count + 1) calls add only 1?

  count is a snapshot for this render; all three set the same value. Use setCount(c => c + 1). (Part 2)
- Q7. What is batching?

  Several state updates in one event, timeout or promise are combined into one render (automatic since React 18). (Part 2)
- Q8. Why shouldn't you use the array index as a key?

  On insert, delete or reorder, state stays with the position, not the item, so inputs show on the wrong row. Use a stable id. (Part 2)
- Q9. Why must state be updated immutably?

  React detects changes by reference (Object.is). A mutated object with the same reference looks unchanged and won’t render. (Part 2)
- Q10. Controlled vs uncontrolled inputs?

  Controlled: value lives in state, updated by onChange. Uncontrolled: the DOM holds it; read via ref or FormData. (Part 3)
- Q11. What are Actions and useActionState?

  Async functions passed to a form’s action; useActionState returns \[state, action, isPending\] and handles pending, errors and form reset. (Part 3)
- Q12. What does useOptimistic do?

  Shows the expected result immediately while the action runs, reverting if it fails. (Part 3)
- Q13. What are the rules of hooks and why?

  Top level only, only in components or custom hooks. React tracks hooks by call order. (Part 4)
- Q14. useState vs useReducer?

  useReducer suits related values with many update paths; the logic becomes a testable pure function. (Part 4)
- Q15. useRef vs useState?

  Both persist across renders; changing a ref doesn’t re-render. Refs for DOM nodes and non-visual values. (Part 4)
- Q16. When is Context a bad choice?

  For frequently changing values: every consumer re-renders. Split contexts or use a store. (Part 4)
- Q17. Write a custom hook. Do two components using it share state?

  E.g. useDebouncedValue. No — hooks share logic; each call has its own state. (Part 4)
- Q18. What is useEffect for?

  Synchronising with external systems (sockets, timers, browser APIs, non-React widgets). (Part 5)
- Q19. Explain the dependency array and cleanup.

  No array: every render; \[\]: mount only; \[a\]: when a changes. Cleanup runs before re-run and on unmount. (Part 5)
- Q20. Why does my effect run twice in development?

  Strict Mode mounts, unmounts and remounts to expose missing cleanups. Production runs once. (Part 5)
- Q21. What is a stale closure and how do you fix it?

  An effect or callback from an old render reads old state. Fix with updater functions, correct dependencies, or useEffectEvent. (Part 5)
- Q22. How do you avoid a race condition when fetching in an effect?

  Abort the previous request in the cleanup (AbortController) or ignore stale responses; better, use a data library. (Part 5)
- Q23. Server state vs client state?

  Server state is a cache of backend data (use TanStack Query or a loader); client state is UI-only (useState, stores). (Part 6)
- Q24. Redux vs Zustand vs Context?

  Context: injection of rarely changing values. Zustand: small selector-based store. Redux Toolkit: strict patterns and tooling for large apps. (Part 6)
- Q25. How do you avoid prop drilling?

  Composition first (pass children), then context or a store for truly global values. (Part 6)
- Q26. When do memo, useMemo and useCallback help?

  When a measured slow child receives props whose identity would otherwise change every render, or for an expensive computation. (Part 7)
- Q27. What does the React Compiler do?

  Automatically memoises components and values at build time, removing most manual memoisation. (Part 7)
- Q28. useTransition vs useDeferredValue?

  useTransition marks a state update as non-urgent; useDeferredValue gives a lagging copy of a value. Both keep input responsive. (Part 7)
- Q29. How do you render a list of 50,000 rows?

  Virtualise it: render only visible rows (TanStack Virtual, react-window); paginate on the server if possible. (Part 7)
- Q30. CSR vs SSR vs SSG?

  Browser builds HTML; server per request; build time. Trade first paint and SEO against server cost and freshness. (Part 8)
- Q31. What are Server Components?

  Components that run only on the server, can be async and access data directly, and ship no JavaScript. (Part 8)
- Q32. What is hydration, and what causes a mismatch?

  Attaching React to server HTML. Different server vs client output (dates, random values, window checks) causes a mismatch. (Part 8)
- Q33. How do you test a React component?

  React Testing Library: render, interact with user-event, query by role, assert visible output; mock the network with MSW. (Part 9)
- Q34. Why prefer getByRole over getByTestId?

  It tests what users and assistive technology see, so tests survive refactors and enforce accessible markup. (Part 9)
- Q35. How do you type component props and a loading state?

  A props type (extend native props when wrapping elements) and a discriminated union for loading/ok/error. (Part 9)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| Mental model | UI = f(state); render is pure |
| Re-render triggers | own state, parent render, context |
| State updates | snapshot per render; updater fn for next-from-previous; never mutate |
| Keys | stable ids, never index for dynamic lists; change key to reset |
| Effects | only for external systems; always clean up |
| Stale closure | updater fn → deps → useEffectEvent |
| Server data | TanStack Query or framework loader, not useEffect |
| Performance | Profiler first; Compiler; split code; transitions; virtualise |
| RSC | server-only, async, no JS shipped; ‘use client’ for interactivity |
| Testing | getByRole, user-event, MSW, Playwright |
