import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 10, with
 * Questions from its interview bank, Q131–140 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  styling: {
    title: 'Styling options',
    items: [
      { id: 'modules', name: 'CSS Modules', detail: 'Scoped class names, plain CSS, no runtime', tone: 'blue' },
      { id: 'tailwind', name: 'Tailwind CSS', detail: 'Utility classes: fast, long class lists', tone: 'green' },
      { id: 'runtime', name: 'Runtime CSS-in-JS', detail: 'Dynamic; runtime cost; awkward with RSC', mark: 'RSC?', markTone: 'rose', tone: 'orange' },
      { id: 'zero', name: 'Zero-runtime CSS-in-JS', detail: 'vanilla-extract, Panda: typed, no runtime', tone: 'violet' },
      { id: 'libs', name: 'Component libraries', detail: 'MUI, Mantine, shadcn/ui', tone: 'paper' },
    ],
    caption: 'Speed of building against bundle size and how much you can customise.',
  },
  patterns: {
    title: 'Component patterns',
    items: [
      { id: 'compound', name: 'Compound components', detail: '<Tabs>, <Tabs.List> share state via context', tone: 'blue' },
      { id: 'render', name: 'Render props, HOCs', detail: 'Older ways to share logic', mark: 'LEGACY', markTone: 'muted', tone: 'paper', dim: true },
      { id: 'hooks', name: 'Custom hooks', detail: 'Replaced them for most uses', mark: 'NOW', markTone: 'green', tone: 'green' },
      { id: 'controlled', name: 'Controlled or not', detail: 'value/onChange, or defaultValue', tone: 'violet' },
      { id: 'headless', name: 'Headless libraries', detail: 'Radix, React Aria: behaviour, no styles', tone: 'orange' },
    ],
    caption: 'Headless libraries give behaviour and accessibility, and leave the styling to you.',
  },
})

const stack = stackVisual({
  fiber: {
    title: 'Priority lanes',
    layers: [
      { id: 'transition', name: 'Transitions', note: 'Lower priority: can be interrupted', tone: 'violet' },
      { id: 'deferred', name: 'Deferred values', note: 'Lower priority', tone: 'blue' },
      { id: 'discrete', name: 'Discrete input', note: 'A click, a keypress: urgent', tone: 'rose', focus: true },
    ],
    caption: 'Fibers are units of work React can pause, resume, prioritise or throw away. Urgent input goes first.',
  },
})

export const reactRoutingAndPatterns: TechnicalTopic = {
  kind: 'technical',
  id: 'react-routing-and-patterns',
  title: 'Routing, Error Boundaries, Patterns and Internals',
  summary: 'Client-side routing, error boundaries and portals, styling, component patterns, and Fiber.',
  steps: [
    {
      id: 'routing',
      heading: 'Client-side routing',
      explanation:
        'A client-side router intercepts link clicks, updates the URL with the **History API**, and renders the matching route without reloading the page. Routes can have loaders, nested layouts and protected sections.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const router = createBrowserRouter([
  { path: '/', element: <Layout />, errorElement: <ErrorPage />, children: [
    { index: true, element: <Home /> },
    { path: 'orders/:id', element: <Order />,
      loader: ({ params }) => api.getOrder(params.id) },
    { element: <RequireAuth />, children: [{ path: 'admin', element: <Admin /> }] },
  ]},
]);

function RequireAuth() {
  const user = useUser();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}`,
      },
    },
    {
      id: 'route-protection',
      heading: 'Route protection is only UX',
      explanation:
        'Hiding the admin route in the browser is only for **user experience**. Anyone can call your API directly, so the API must still check authorisation on **every** request.\n\nTanStack Router is a strongly typed alternative; Next.js routes by the file system.',
      callout: { kind: 'watch-out', text: 'Client-side checks never replace server-side authorisation.' },
      illustration: {
        kind: 'code',
        language: 'http',
        source: `# The browser hid /admin, but anyone can still send:
DELETE /api/orders/42
Authorization: Bearer <a customer's token>

# So the API checks the role itself:
HTTP/1.1 403 Forbidden`,
      },
    },
    {
      id: 'error-boundaries',
      heading: 'Error boundaries and portals',
      explanation:
        'An error boundary catches errors thrown **while rendering** its children and shows a fallback instead of a blank page. It does **not** catch errors in event handlers, timers or async code: handle those with `try/catch` and state.\n\n`createPortal` renders into another DOM node (modals, tooltips, toasts) while keeping React context and event bubbling through the React tree.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `import { ErrorBoundary } from 'react-error-boundary';

<ErrorBoundary fallback={<p>Something went wrong.</p>}>
  <OrdersPanel />
</ErrorBoundary>

createPortal(<Toast />, document.body);`,
      },
    },
    {
      id: 'styling',
      heading: 'Styling options',
      explanation:
        'CSS Modules scope class names with no runtime. Tailwind is fast to build with. Runtime CSS-in-JS gives dynamic styles but costs at runtime and is awkward with Server Components; zero-runtime versions extract styles at build.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'patterns',
      heading: 'Component patterns',
      explanation:
        '**Compound components** share state through context, giving callers flexible markup. Render props and higher-order components are older ways to share logic; custom hooks replaced them for most uses.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'fiber',
      heading: 'Fiber and priorities',
      explanation:
        'React represents the tree as **fibers**: units of work it can pause, resume, prioritise or throw away. Updates get priority **lanes**: discrete input is urgent; transitions and deferred values can be interrupted.\n\nThat makes transitions, Suspense and streaming possible, and it’s why render must be pure: React may run a component several times before committing once.',
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'react-route-history',
      prompt: 'How does a client-side router change pages without a reload?',
      options: ['It intercepts link clicks and updates the URL with the History API', 'It reloads only the body', 'It uses iframes', 'It sets location.href'],
      answer: 'It intercepts link clicks and updates the URL with the History API',
      explanation: 'Then it renders the matching route.',
      stepId: 'routing',
    },
    {
      id: 'react-route-protect',
      prompt: 'A RequireAuth wrapper hides the admin route. Is the admin API now safe?',
      options: ['No: the API must still check authorisation on every request', 'Yes', 'Only over HTTPS', 'Only with a loader'],
      answer: 'No: the API must still check authorisation on every request',
      explanation: 'Client-side protection is only for user experience.',
      stepId: 'route-protection',
    },
    {
      id: 'react-route-boundary-catch',
      prompt: 'Which error does an error boundary catch?',
      options: ['One thrown while rendering a child', 'One thrown in a click handler', 'One in a setTimeout callback', 'A rejected fetch in an effect'],
      answer: 'One thrown while rendering a child',
      explanation: 'Handle errors in handlers, timers and async code with try/catch and state.',
      stepId: 'error-boundaries',
    },
    {
      id: 'react-route-portal',
      prompt: 'What does createPortal keep, even though it renders elsewhere in the DOM?',
      options: ['React context and event bubbling through the React tree', 'The parent’s CSS', 'Nothing', 'The DOM parent'],
      answer: 'React context and event bubbling through the React tree',
      explanation: 'It suits modals, tooltips and toasts.',
      stepId: 'error-boundaries',
    },
    {
      id: 'react-route-css-in-js',
      prompt: 'Why is runtime CSS-in-JS awkward with Server Components?',
      options: ['It generates styles at runtime in the browser, and Server Components ship no JS', 'It doesn’t support classes', 'It is deprecated', 'It needs Tailwind'],
      answer: 'It generates styles at runtime in the browser, and Server Components ship no JS',
      explanation: 'Zero-runtime versions extract styles at build time instead.',
      stepId: 'styling',
    },
    {
      id: 'react-route-hoc',
      prompt: 'What replaced render props and higher-order components for most logic sharing?',
      options: ['Custom hooks', 'Class inheritance', 'Context only', 'Portals'],
      answer: 'Custom hooks',
      explanation: 'You’ll still meet the older patterns in existing code.',
      stepId: 'patterns',
    },
    {
      id: 'react-route-fiber',
      prompt: 'Why does Fiber require render to be pure?',
      options: ['React may run a component several times before committing once', 'Fibers run on other threads', 'Fiber caches every render', 'It doesn’t'],
      answer: 'React may run a component several times before committing once',
      explanation: 'Work can be paused, resumed or thrown away.',
      stepId: 'fiber',
    },
  ],
}
