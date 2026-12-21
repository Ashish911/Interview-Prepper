# React interview questions (150)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the React Module (Tech Stack → React), beside `React masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

150 React questions from fundamentals to senior judgement, each tagged **B**, **I** or **A** and ending with the [React masterclass](https://claude.ai/artifact/RDqqq5bfonsczr6XYPioR2) part that teaches it. It assumes the [JavaScript bank](https://claude.ai/artifact/FG2JR16eqw1krnhNFvf8LE) for language questions.

| Questions | Topic | Masterclass part |
| --- | --- | --- |
| Q1–14 | Components, JSX, props | Part 1 |
| Q15–30 | State, rendering, reconciliation, keys | Part 2 |
| Q31–42 | Events, forms, Actions | Part 3 |
| Q43–60 | Hooks | Part 4 |
| Q61–76 | Effects, stale closures | Part 5 |
| Q77–90 | State architecture, data fetching | Part 6 |
| Q91–106 | Performance | Part 7 |
| Q107–118 | Rendering strategies, Server Components, frameworks | Part 8 |
| Q119–130 | Testing, accessibility, TypeScript | Part 9 |
| Q131–140 | Routing, styling, patterns, internals | Part 10 |
| Q141–150 | Build challenges | Part 11 |

## Components, JSX and props (Q1–14)

- Q1 · B · What is React and what problem does it solve?

  A library for building UIs as a function of state; you describe the UI and React updates the DOM efficiently when state changes. → Part 1
- Q2 · B · What is a component?

  A function that takes props and returns JSX describing part of the UI. → Part 1
- Q3 · B · What is JSX and what does it compile to?

  HTML-like syntax that compiles to jsx(type, props) calls creating plain element objects. → Part 1
- Q4 · B · Why className and htmlFor instead of class and for?

  JSX maps to DOM properties and JavaScript, where class and for are reserved words. → Part 1
- Q5 · B · What are props? Can a child change them?

  Read-only inputs from the parent. A child requests changes by calling a callback prop. → Part 1
- Q6 · B · What is the children prop?

  The nested JSX between a component’s tags, used for layout and wrapper components. → Part 1
- Q7 · B · How do you render conditionally?

  if/return early, ternaries, or && — watching the 0-renders trap with numbers. → Part 1
- Q8 · B · How do you render a list?

  map over data returning elements, each with a stable unique key. → Parts 1, 2
- Q9 · B · What is a Fragment?

  <>...\</> groups siblings without an extra DOM node; use \<Fragment key> in lists. → Part 1
- Q10 · I · Why must components be pure?

  React may render twice (Strict Mode), pause or discard renders; side effects during render would run unpredictably. → Part 1
- Q11 · I · Composition vs inheritance in React?

  React uses composition (children, props, custom hooks); class inheritance between components isn’t used. → Part 1
- Q12 · I · How do refs work as props in React 19?

  Function components receive ref as a normal prop; forwardRef is no longer needed. → Part 1
- Q13 · I · Class components vs function components?

  Classes use lifecycle methods and this.state; functions use hooks and are the modern default. Error boundaries still need a class (or a library). → Parts 1, 10
- Q14 · I · What does Strict Mode do?

  Development-only checks: double-invokes renders and effects to expose impure code and missing cleanups. → Parts 1, 5

## State, rendering, reconciliation and keys (Q15–30)

- Q15 · B · State vs props?

  Props come from the parent and are read-only; state is owned by the component and changed with its setter. → Part 2
- Q16 · B · What triggers a re-render?

  The component’s state changes, its parent re-renders, or a context it reads changes. → Part 2
- Q17 · B · Does rendering mean updating the DOM?

  No: rendering calls your function; React then commits only DOM differences. → Part 2
- Q18 · B · Name the phases of an update.

  Trigger, render, commit, browser paint, then effects. → Part 2
- Q19 · I · Why does logging state right after setState show the old value?

  State is a snapshot per render; the new value appears in the next render. → Part 2
- Q20 · I · When should you use an updater function?

  When the next state depends on the previous one, especially for multiple updates in one event: setCount(c => c + 1). → Part 2
- Q21 · I · What is automatic batching?

  Several state updates in one event, timeout or promise are combined into one render. → Part 2
- Q22 · B · Why must state be updated immutably?

  React compares by reference (Object.is); mutating keeps the same reference so no render happens. → Part 2
- Q23 · I · Update one item in an array of objects in state.

  setItems(items.map(i => i.id === id ? { ...i, done: true } : i)). → Part 2
- Q24 · I · What is reconciliation?

  Comparing the new element tree with the previous one by type and position to work out minimal DOM changes. → Part 2
- Q25 · B · Why do lists need keys?

  Keys tell React which item is which across renders, so state and DOM stay with the right item. → Part 2
- Q26 · I · Why is the array index a bad key?

  On insert, delete or reorder, state stays at the position, so inputs and checkboxes end up on the wrong item. → Part 2
- Q27 · I · How do you reset a component's state when a prop changes?

  Give it a key based on that prop (key={userId}); a new key mounts a fresh instance. → Parts 2, 5
- Q28 · I · What is lifting state up?

  Moving shared state to the closest common parent and passing it down with setters. → Part 2
- Q29 · I · What is derived state and why avoid storing it?

  Values computable from props/state; storing them creates sync bugs. Compute during render instead. → Parts 2, 5
- Q30 · A · What happens to state if a component's position or type changes?

  A different type at the same position unmounts the old subtree and loses its state; the same type at the same position keeps it. → Part 2

## Events, forms and Actions (Q31–42)

- Q31 · B · How do you attach an event handler, and the common mistake?

  onClick={handleClick} or onClick={() => remove(id)}; onClick={handleClick()} calls it during render. → Part 3
- Q32 · B · What is a synthetic event?

  React’s cross-browser wrapper around the native event with the same API (preventDefault, stopPropagation, target). → Part 3
- Q33 · B · Controlled vs uncontrolled inputs?

  Controlled: value in state, onChange updates it. Uncontrolled: the DOM holds the value, read via ref or FormData. → Part 3
- Q34 · I · Why do event handlers, not effects, hold side effects like POST requests?

  They run because of a user action, once, with the event’s context; effects run because of rendering. → Parts 3, 5
- Q35 · I · What is an Action in React 19?

  An async function passed to a form’s action or run in a transition; React manages pending state, errors and form reset. → Part 3
- Q36 · I · What does useActionState return?

  &#91;state, action, isPending\], with the action receiving (previousState, formData). → Part 3
- Q37 · I · What is useFormStatus for?

  Reading the parent form’s pending status from a nested component like a submit button. → Part 3
- Q38 · I · What is useOptimistic?

  Showing the expected result immediately while an action runs, reverting automatically on failure. → Part 3
- Q39 · I · How do you validate a large form well?

  React Hook Form (uncontrolled, few re-renders) with a Zod schema; validate again on the server. → Part 3
- Q40 · I · Why does my form reload the page?

  A plain onSubmit must call e.preventDefault(); a form action function handles it for you. → Part 3
- Q41 · A · How do you prevent double submission?

  Disable the button while pending (isPending/useFormStatus), and use an idempotency key on the server. → Part 3
- Q42 · A · How do you debounce a search input in React?

  Keep the input controlled for responsiveness and debounce the derived query (a useDebouncedValue hook or useDeferredValue), cancelling stale requests. → Parts 3, 4, 7

## Hooks (Q43–60)

- Q43 · B · What are hooks?

  Functions starting with use that let function components hold state and use React features. → Part 4
- Q44 · B · What are the rules of hooks, and why do they exist?

  Call them at the top level of components or custom hooks only; React identifies hooks by call order. → Part 4
- Q45 · B · useState with a lazy initial value: when and how?

  useState(() => expensiveInit()) runs the function only on the first render. → Part 4
- Q46 · I · useState vs useReducer?

  useReducer for related values or many update paths; the reducer is a pure, testable function. → Part 4
- Q47 · B · What is useRef for?

  A mutable box that persists across renders without causing re-renders: DOM nodes, timer ids, previous values. → Part 4
- Q48 · I · Why not read ref.current during render?

  It makes output depend on something React doesn’t track, so renders become unpredictable. → Part 4
- Q49 · B · What is Context and how do you use it?

  createContext, provide a value with \<Ctx value={...}>, read with useContext or use; avoids passing props through many layers. → Part 4
- Q50 · I · Why can Context hurt performance?

  Every consumer re-renders when the value changes; a new object each render re-renders all. Split contexts, memoise the value, or use a store. → Parts 4, 7
- Q51 · I · What is the use hook?

  Reads a promise (suspending until it resolves) or a context; unlike other hooks it can be called conditionally. → Parts 4, 7
- Q52 · I · What is useId for?

  Stable unique ids for accessibility attributes that match between server and client renders. → Part 4
- Q53 · B · What is a custom hook?

  A function named useX that calls other hooks to share stateful logic between components. → Part 4
- Q54 · I · Do two components using the same custom hook share state?

  No; each call has its own state. Share state via context or a store. → Part 4
- Q55 · I · Write a useLocalStorage hook.

  useState with a lazy initialiser reading and parsing localStorage (try/catch), and an effect that writes JSON when the value changes. → Parts 4, 11
- Q56 · I · Write a usePrevious hook.

  Store the value in a ref inside an effect and return the ref’s earlier value. → Part 4
- Q57 · A · What is useSyncExternalStore for?

  Subscribing safely to external stores (browser APIs, Redux, Zustand) so concurrent rendering never shows torn state. → Parts 4, 6
- Q58 · A · What is useImperativeHandle?

  Customises what a parent sees through a ref (e.g. exposing focus() only); use sparingly. → Part 4
- Q59 · A · useEffect vs useLayoutEffect?

  useLayoutEffect runs after DOM changes but before paint (measure layout, avoid flicker) and blocks painting; prefer useEffect. → Parts 4, 5
- Q60 · A · Why is use allowed in conditions when other hooks aren't?

  It doesn’t store per-component state in the hook list, so skipping it doesn’t shift other hooks. → Part 4

## Effects and stale closures (Q61–76)

- Q61 · B · What is useEffect for?

  Synchronising with systems outside React: subscriptions, timers, browser APIs, non-React widgets. → Part 5
- Q62 · B · Explain the dependency array.

  None: every render; \[\]: after mount; \[a, b\]: when a or b change by Object.is. → Part 5
- Q63 · B · What is the cleanup function and when does it run?

  The function an effect returns; runs before the effect re-runs and on unmount. → Part 5
- Q64 · I · Why does my effect run twice in development?

  Strict Mode mounts, unmounts and remounts to expose missing cleanups; production runs once. → Part 5
- Q65 · I · Name four cases where you don't need an effect.

  Deriving values, filtering lists, resetting state on prop change (use key), and reacting to user events (use handlers). → Part 5
- Q66 · I · What causes an infinite render loop with useEffect?

  An effect that sets state it depends on, or a dependency that’s a new object/function every render. → Part 5
- Q67 · I · What is a stale closure in React?

  An effect, interval or callback from an older render that keeps reading old props or state. → Part 5
- Q68 · I · Fix: setInterval(() => setCount(count + 1)) with \[\] deps only increments once.

  Use setCount(c => c + 1), or include count in deps. → Part 5
- Q69 · I · What is useEffectEvent?

  Wraps logic called from an effect so it reads the latest props/state without being a dependency; stable since React 19.2. → Part 5
- Q70 · I · Why not silence the exhaustive-deps lint rule?

  Missing dependencies are almost always stale-closure bugs; restructure instead. → Part 5
- Q71 · I · How do you avoid race conditions when fetching in an effect?

  Abort the previous request in cleanup (AbortController) or ignore stale responses with a flag. → Part 5
- Q72 · I · Why is fetching in useEffect discouraged for most apps?

  No caching, deduplication or retries, request waterfalls, race conditions; use a data library or framework loader. → Parts 5, 6
- Q73 · I · How do you subscribe to a window event in an effect?

  Add the listener in the effect and remove the same function in cleanup. → Part 5
- Q74 · A · Object or function dependencies change every render. Options?

  Move them inside the effect, depend on primitives, memoise with useMemo/useCallback, or use useEffectEvent. → Parts 5, 7
- Q75 · A · How do class lifecycle methods map to hooks?

  componentDidMount/Update/WillUnmount roughly map to useEffect setup and cleanup, but effects think in synchronisation, not lifecycle moments. → Part 5
- Q76 · A · When does an effect run relative to paint?

  useEffect runs after the browser paints (usually); useLayoutEffect runs before paint. → Parts 2, 5

## State architecture and data fetching (Q77–90)

- Q77 · B · Server state vs client state?

  Server state is a cached copy of backend data; client state is UI-only. They need different tools. → Part 6
- Q78 · B · How do you decide where a piece of state lives?

  As local as possible; lift to the common parent when shared; context or a store when app-wide; URL for shareable view state. → Part 6
- Q79 · B · What is prop drilling and how do you fix it?

  Passing props through layers that don’t use them. First try composition (children), then context or a store. → Part 6
- Q80 · I · What does TanStack Query give you over useEffect + fetch?

  Caching by key, deduplication, background refetch, retries, stale-while-revalidate, mutations with invalidation. → Part 6
- Q81 · I · What is a query key?

  The cache identity for a query (\[‘orders’, id\]); a different key is a different cache entry. → Part 6
- Q82 · I · staleTime vs gcTime in TanStack Query?

  staleTime: how long data counts as fresh (no refetch); gcTime: how long unused data stays cached. → Part 6
- Q83 · I · How do you update the UI after a mutation?

  Invalidate affected queries, update the cache directly, or apply an optimistic update with rollback. → Parts 3, 6
- Q84 · I · Redux Toolkit vs Zustand vs Context?

  Context: rarely changing values. Zustand: small selector-based store. Redux Toolkit: strict patterns, devtools, large teams. → Part 6
- Q85 · I · What is a selector and why does it matter for performance?

  A function picking a slice of store state; components re-render only when their slice changes. → Parts 6, 7
- Q86 · I · Where should filters, sort order and page number live?

  In URL search params: shareable, bookmarkable, survive refresh. → Part 6
- Q87 · I · How do you handle loading and error states consistently?

  Suspense and error boundaries at sensible levels, or the query library’s status; model status as a discriminated union. → Parts 6, 9, 10
- Q88 · A · What is a request waterfall and how do you avoid it?

  Child fetches waiting for parent fetches. Fetch in parallel at the route level (loaders), prefetch, or use Server Components. → Parts 6, 8
- Q89 · A · How would you handle authentication state in a React SPA?

  httpOnly cookie session or short-lived token handled by the API, current user from a query/context, protected routes, refresh handled centrally. → Parts 6, 10
- Q90 · A · How do you add real-time updates?

  WebSocket or SSE subscription in an effect (or useSyncExternalStore) that updates the query cache. → Parts 5, 6

## Performance (Q91–106)

- Q91 · B · How do you find what's slow in a React app?

  React DevTools Profiler (which components rendered and why), browser Performance panel, Lighthouse. Measure first. → Part 7
- Q92 · I · What does React.memo do?

  Skips re-rendering a component when its props are shallowly equal to last time. → Part 7
- Q93 · I · useMemo vs useCallback?

  useMemo caches a computed value; useCallback caches a function’s identity. → Part 7
- Q94 · I · Why can memo fail to help?

  The parent passes new objects, arrays or inline functions each render, so props never compare equal. → Part 7
- Q95 · I · Should you wrap everything in useCallback?

  No; it costs memory and comparisons and helps only when identity matters. With React Compiler, rarely by hand. → Part 7
- Q96 · I · What does React Compiler do?

  A build-time plugin that memoises components and values automatically, relying on code following the rules of React. → Part 7
- Q97 · B · How do you code-split a component?

  lazy(() => import(‘./X’)) inside a Suspense boundary; split by route first. → Part 7
- Q98 · I · What is Suspense?

  A boundary that shows a fallback while children wait for code or data, and reveals content progressively when nested. → Part 7
- Q99 · I · What does useTransition do?

  Marks an update as non-urgent so urgent updates (typing) stay responsive; gives isPending. → Part 7
- Q100 · I · useDeferredValue vs debouncing?

  useDeferredValue renders with a lagging value that React updates when it has time; debouncing waits a fixed delay. → Part 7
- Q101 · I · How do you render 50,000 rows?

  Virtualise (render only visible rows) with TanStack Virtual or react-window; paginate on the server. → Part 7
- Q102 · I · How does state placement affect performance?

  State high in the tree re-renders everything below; keep it close to where it’s used, or split components. → Part 7
- Q103 · A · What is concurrent rendering?

  React can prepare renders in the background, interrupt them for urgent updates and discard stale ones. → Parts 7, 10
- Q104 · A · What is the Activity component?

  \<Activity mode="hidden"> hides a subtree while preserving its state, useful for tabs and back navigation (React 19.2). → Part 7
- Q105 · A · What is ViewTransition?

  A component (stable in 19.3) animating elements that change inside transitions, using the browser’s View Transitions API. → Part 7
- Q106 · A · How do you reduce bundle size in a React app?

  Route splitting, lazy loading heavy widgets, analysing the bundle, replacing heavy libraries, Server Components to keep code off the client. → Parts 7, 8

## Rendering strategies, Server Components and frameworks (Q107–118)

- Q107 · B · CSR vs SSR vs SSG?

  HTML built in the browser, on the server per request, or at build time; trading first paint and SEO against server cost and freshness. → Part 8
- Q108 · I · What is hydration?

  React attaching event handlers and state to server-rendered HTML so it becomes interactive. → Part 8
- Q109 · I · What causes a hydration mismatch?

  Server and client rendering different output: dates, random values, window checks, browser extensions. → Part 8
- Q110 · I · What are React Server Components?

  Components that run only on the server, can be async and read data directly, and ship no JavaScript to the browser. → Part 8
- Q111 · I · SSR vs Server Components?

  SSR renders client components to HTML and still ships their code to hydrate; Server Components never ship their code. Often combined. → Part 8
- Q112 · I · What does 'use client' mean?

  Marks the boundary where components become client components (state, effects, browser APIs) and are bundled for the browser. → Part 8
- Q113 · I · What are Server Functions ('use server')?

  Server-side functions callable from client code or forms, with React handling the network call. → Part 8
- Q114 · I · What can't Server Components do?

  Use state, effects, event handlers or browser APIs; props passed to client components must be serialisable. → Part 8
- Q115 · I · What is streaming SSR?

  Sending HTML in chunks as Suspense boundaries resolve, so fast parts show before slow data arrives. → Parts 7, 8
- Q116 · I · Next.js vs React Router vs a Vite SPA?

  Next.js: full-stack, RSC, SSR. React Router framework mode: loaders/actions per route. Vite SPA: client-only behind a login with a separate API. → Part 8
- Q117 · A · When would you not use SSR?

  Authenticated dashboards with no SEO needs where a static SPA and a separate API are simpler and cheaper to host. → Part 8
- Q118 · A · What is ISR or on-demand revalidation?

  Serving static pages that regenerate after a time or when data changes, balancing speed and freshness. → Part 8

## Testing, accessibility and TypeScript (Q119–130)

- Q119 · B · How do you test a React component?

  React Testing Library: render it, interact via user-event, assert on what the user sees. → Part 9
- Q120 · B · Why prefer getByRole over getByTestId?

  It matches how users and assistive technology find elements, so tests survive refactors and push accessible markup. → Part 9
- Q121 · I · getBy vs queryBy vs findBy?

  getBy throws if missing; queryBy returns null (assert absence); findBy waits for async UI. → Part 9
- Q122 · I · How do you mock API calls in component tests?

  Mock Service Worker intercepts real fetch calls at the network layer, so the component code is unchanged. → Part 9
- Q123 · I · How do you test a custom hook?

  renderHook from Testing Library, then act on its result and assert. → Part 9
- Q124 · I · Unit vs integration vs end-to-end for a React app?

  Unit for logic and hooks; component/integration with RTL + MSW for most UI; Playwright end-to-end for critical journeys. → Part 9
- Q125 · B · Name five accessibility basics.

  Semantic elements, labelled inputs, alt text, keyboard operability with visible focus, announcements for async changes. → Part 9
- Q126 · I · How do you make a modal accessible?

  role=dialog/aria-modal or native \<dialog>, move focus in, trap it, Escape closes, return focus to the trigger. → Part 9
- Q127 · I · How do you type component props?

  A props type or interface; extend React.ComponentPropsWithoutRef<’button’> when wrapping native elements. → Part 9
- Q128 · I · How do you type useState with null initially?

  useState\<User | null>(null). → Part 9
- Q129 · I · How do you type event handlers?

  React.ChangeEvent\<HTMLInputElement>, React.FormEvent\<HTMLFormElement>, or let inference type inline handlers. → Part 9
- Q130 · A · How do you model loading/error/success safely in TypeScript?

  A discriminated union on status so data exists only in the success branch. → Part 9

## Routing, styling, patterns and internals (Q131–140)

- Q131 · B · How does client-side routing work?

  The router intercepts link clicks, updates the URL with the History API and renders the matching route without a full page load. → Part 10
- Q132 · I · How do you protect a route?

  Check auth in a loader or a wrapper route and redirect to login; the API must still enforce authorisation. → Part 10
- Q133 · I · What are error boundaries?

  Components that catch render errors in their subtree and show a fallback; written as classes or via react-error-boundary. They don’t catch event-handler or async errors. → Part 10
- Q134 · I · What are portals for?

  createPortal renders children into another DOM node (modals, tooltips) while keeping React context and event bubbling. → Part 10
- Q135 · I · Compare CSS Modules, Tailwind and CSS-in-JS.

  CSS Modules: scoped plain CSS. Tailwind: utility classes, no runtime. Runtime CSS-in-JS: dynamic but costs runtime and conflicts with RSC; zero-runtime variants avoid that. → Part 10
- Q136 · I · What is the compound component pattern?

  Related components sharing implicit state via context (\<Tabs>\<Tabs.List/>\<Tabs.Panel/>\</Tabs>), giving flexible markup. → Part 10
- Q137 · I · Render props vs higher-order components vs hooks?

  All share logic; render props pass a function child, HOCs wrap components; hooks replaced both for most cases. → Part 10
- Q138 · A · What is the Fiber architecture?

  React’s internal unit-of-work tree that lets rendering be split, paused, prioritised and resumed. → Part 10
- Q139 · A · How does React prioritise updates?

  Lanes: discrete user input is urgent; transitions and deferred values are lower priority and interruptible. → Parts 7, 10
- Q140 · A · What is a headless component library?

  Behaviour and accessibility without styling (Radix, React Aria); you supply the look. → Part 10

## Build challenges (Q141–150)

Typical live-coding tasks. Build each in a Vite sandbox in 30–45 minutes, then compare with Part 11 of the masterclass.

- Q141 · B · Build a todo list: add, toggle, delete, filter.

  useState array of {id, title, done}; immutable updates; derived filtered list; stable ids as keys; labelled input. → Part 11
- Q142 · I · Build a search box that queries an API as you type.

  Controlled input, debounced query, AbortController (or a query library) to drop stale responses, loading and empty states. → Part 11
- Q143 · I · Build a data table with sorting and pagination.

  Keep sort and page in state (or the URL), derive the visible rows, accessible column headers with aria-sort. → Part 11
- Q144 · I · Build a useFetch hook with loading, error and data.

  useEffect with AbortController, a discriminated status union, re-run on url change; mention why a library is better in production. → Part 11
- Q145 · I · Build an accessible modal.

  Native \<dialog> with showModal(), or a portal with focus management; Escape closes; focus returns to the trigger. → Part 11
- Q146 · I · Build a multi-step form with validation.

  useReducer for step and values, per-step schema validation, back/next, summary step, submit with an Action. → Part 11
- Q147 · A · Build infinite scroll.

  Cursor-based fetching (useInfiniteQuery), an IntersectionObserver sentinel at the bottom, virtualisation for long lists. → Part 11
- Q148 · A · Build a countdown timer that doesn't drift or leak.

  Store the target time, compute remaining from Date.now() on each tick, clear the interval in cleanup. → Part 11
- Q149 · A · Build optimistic "like" toggling.

  useOptimistic or a mutation onMutate update with rollback on error, disabling rapid duplicate requests. → Part 11
- Q150 · A · Design the component and state structure for a shopping cart.

  Products as server state; cart in a store (or server-backed); derived totals; optimistic quantity changes; checkout as an Action. → Part 11
