import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 8, with
 * Questions from its interview bank, Q107–118 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  strategies: {
    title: 'Where HTML is made',
    items: [
      { id: 'csr', name: 'CSR', detail: 'In the browser: dashboards behind a login', holds: 'C', tone: 'blue' },
      { id: 'ssr', name: 'SSR', detail: 'On the server per request, then hydrated', holds: 'S', tone: 'violet' },
      { id: 'ssg', name: 'SSG', detail: 'At build time: docs, marketing, blogs', holds: 'B', tone: 'green' },
      { id: 'isr', name: 'ISR / revalidation', detail: 'Static, regenerated on a schedule', holds: 'I', tone: 'orange' },
      { id: 'stream', name: 'Streaming SSR', detail: 'Chunks as Suspense boundaries resolve', holds: '~', tone: 'paper' },
    ],
    caption: 'Server rendering gives faster first paint and SEO; browser rendering gives rich interactivity.',
  },
  setup: {
    title: 'Choosing a setup',
    items: [
      { id: 'next', name: 'Next.js (App Router)', detail: 'Full-stack app, SEO, Server Components', tone: 'violet' },
      { id: 'rr', name: 'React Router (framework)', detail: 'Loaders and actions per route', tone: 'blue' },
      { id: 'vite', name: 'Vite SPA', detail: 'Behind a login, with a Java or Node API', tone: 'green' },
      { id: 'astro', name: 'Astro with React islands', detail: 'Content sites', tone: 'orange' },
    ],
    caption: 'A Vite SPA talking to a Spring Boot or Node API is a defensible architecture. Know Next.js well enough to explain RSC.',
  },
})

const stack = stackVisual({
  rsc: {
    title: 'Server and client',
    layers: [
      { id: 'db', name: 'Database', tone: 'paper' },
      { id: 'server', name: 'Server Component', note: 'async, reads the DB, ships zero JS', tone: 'violet', focus: true },
      { id: 'client', name: "Client Component", note: "'use client': state, effects, events", tone: 'blue' },
      { id: 'browser', name: 'Browser', note: 'Downloads only client code', tone: 'green' },
    ],
    caption: 'Server Components run only on the server or at build time. Client Components are ordinary interactive components.',
  },
})

const compare = compareVisual({
  'ssr-rsc': {
    title: 'SSR against RSC',
    sides: [{ name: 'SSR', holds: 'SSR', tone: 'blue' }, { name: 'Server Comps', holds: 'RSC', tone: 'violet' }],
    rows: [
      { id: 'what', label: 'Renders on server', values: ['Client components', 'Server-only ones'] },
      { id: 'js', label: 'Ships their JS?', values: ['Yes, to hydrate', 'Never'], win: 1 },
      { id: 'data', label: 'Read the DB directly', values: ['No', 'Yes'], win: 1 },
      { id: 'state', label: 'State and effects', values: ['Yes', 'No'], win: 0 },
    ],
    caption: 'They are different things, and usually used together.',
  },
})

export const reactRenderingStrategies: TechnicalTopic = {
  kind: 'technical',
  id: 'react-rendering-strategies',
  title: 'Rendering Strategies and Server Components',
  summary: 'CSR, SSR, SSG, ISR and streaming, hydration, Server Components, and choosing a framework.',
  steps: [
    {
      id: 'strategies',
      heading: 'Rendering strategies',
      explanation:
        'Where HTML is produced is now a **design choice per page**. CSR is cheap to host but slow to first paint with weak SEO. SSR costs server time per request. SSG is stale until rebuilt, and ISR regenerates on a schedule or on demand.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'hydration',
      heading: 'Hydration',
      explanation:
        '**Hydration** is React attaching event handlers to server-rendered HTML. If the server and client render different output, you get a **hydration mismatch**: warnings and re-rendering.\n\nThe usual culprits are `Date.now()` or `window` read during render.',
      callout: { kind: 'watch-out', text: 'Read browser-only values in an effect, after hydration, not during render.' },
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `// Mismatch: the server and the browser render different text
function Stamp() { return <p>{Date.now()}</p>; }

// Safe: render the same thing first, then update after hydration
function Width() {
  const [w, setW] = useState(null);
  useEffect(() => setW(window.innerWidth), []);
  return <p>{w ?? '…'}</p>;
}`,
      },
    },
    {
      id: 'rsc',
      heading: 'React Server Components',
      explanation:
        'Server Components run only on the server, or at build time. They can be `async`, read a database directly, and ship **zero JavaScript** to the browser. Client Components, marked `\'use client\'`, are ordinary interactive components.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'rsc-code',
      heading: 'Server Components in code',
      explanation:
        'Server Components can’t use state, effects or browser APIs. Client Components can’t import Server Components, but can receive them as `children`. Props crossing the boundary must be **serialisable**: no functions, except Server Functions marked `\'use server\'`.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `// app/orders/page.jsx: a Server Component
export default async function OrdersPage() {
  const orders = await db.order.findMany();   // server only
  return <OrderTable orders={orders} />;
}

// OrderTable.jsx
'use client';
export function OrderTable({ orders }) { const [sort, setSort] = useState('date'); }

// actions.js: a Server Function callable from a form
'use server';
export async function cancelOrder(formData) { await db.order.cancel(formData.get('id')); }`,
      },
    },
    {
      id: 'ssr-rsc',
      heading: 'SSR isn’t Server Components',
      explanation:
        'SSR turns **client** components into HTML on the server and still ships their JavaScript to hydrate. Server Components **never ship their code** at all.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'setup',
      heading: 'Choosing a setup',
      explanation:
        'react.dev points new apps to a framework: **Next.js** for full-stack apps with Server Components, **React Router** for loaders and actions per route. **Vite** is the common choice for a client-only app.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'react-rs-ssg',
      prompt: 'Which strategy suits a marketing site that rarely changes?',
      options: ['SSR per request', 'SSG: HTML built at build time', 'Streaming SSR', 'CSR'],
      answer: 'SSG: HTML built at build time',
      explanation: 'It’s stale until rebuilt, which is fine for content that rarely changes.',
      stepId: 'strategies',
    },
    {
      id: 'react-rs-csr-cost',
      prompt: 'What is the cost of client-side rendering?',
      options: ['Server cost per request', 'No interactivity', 'Stale content', 'Slow first paint and weak SEO'],
      answer: 'Slow first paint and weak SEO',
      explanation: 'Fine for dashboards behind a login.',
      stepId: 'strategies',
    },
    {
      id: 'react-rs-hydration',
      prompt: 'What is hydration?',
      options: ['React attaching event handlers to server-rendered HTML', 'Loading CSS', 'Rebuilding static pages', 'Fetching data on the client'],
      answer: 'React attaching event handlers to server-rendered HTML',
      explanation: 'A mismatch between server and client output causes warnings.',
      stepId: 'hydration',
    },
    {
      id: 'react-rs-mismatch',
      prompt: 'Which causes a hydration mismatch?',
      options: ['Using keys', 'Using useState', 'Rendering Date.now() during render', 'Fetching in an effect'],
      answer: 'Rendering Date.now() during render',
      explanation: 'The server and client produce different output.',
      stepId: 'hydration',
    },
    {
      id: 'react-rs-rsc-js',
      prompt: 'How much JavaScript does a Server Component send to the browser?',
      options: ['All of it, to hydrate', 'None', 'Only its state', 'Only its event handlers'],
      answer: 'None',
      explanation: 'That’s the key difference from SSR.',
      stepId: 'rsc',
    },
    {
      id: 'react-rs-rsc-state',
      prompt: 'Can a Server Component use useState?',
      options: ['No: state, effects and browser APIs need a Client Component', 'Only in Next.js', 'Yes', 'Only with use client'],
      answer: 'No: state, effects and browser APIs need a Client Component',
      explanation: 'Mark interactive components with \'use client\'.',
      stepId: 'rsc-code',
    },
    {
      id: 'react-rs-props',
      prompt: 'Which prop can’t cross from a Server Component to a Client Component?',
      options: ['A Server Function', 'An array of objects', 'An ordinary function', 'A string'],
      answer: 'An ordinary function',
      explanation: 'Props must be serialisable; Server Functions are the exception.',
      stepId: 'rsc-code',
    },
    {
      id: 'react-rs-ssr-vs-rsc',
      prompt: 'Is SSR the same as Server Components?',
      options: ['No: SSR still ships client components’ JS to hydrate; RSC never ships its code', 'Yes', 'SSR is the newer name', 'RSC only runs at build time'],
      answer: 'No: SSR still ships client components’ JS to hydrate; RSC never ships its code',
      explanation: 'They’re usually used together.',
      stepId: 'ssr-rsc',
    },
  ],
}
