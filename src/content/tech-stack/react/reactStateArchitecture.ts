import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 6, with
 * Questions from its interview bank, Q77–90 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  'kinds-of-state': {
    title: 'Where each kind goes',
    items: [
      { id: 'local', name: 'Local UI', detail: 'Is this dropdown open? useState', tone: 'blue' },
      { id: 'shared', name: 'Shared by siblings', detail: 'Lift to the common parent', tone: 'violet' },
      { id: 'app', name: 'App-wide', detail: 'Rarely changes: context. Often: a store', tone: 'green' },
      { id: 'server', name: 'Server data', detail: 'TanStack Query, SWR, or a loader', tone: 'orange' },
      { id: 'url', name: 'URL state', detail: 'Filters, page, tab: search params', tone: 'paper' },
    ],
    caption: 'Start local, and move state up or out only when a real need appears.',
  },
  stores: {
    title: 'Context, Zustand, Redux',
    items: [
      { id: 'context', name: 'Context', detail: 'Dependency injection, not a state manager', tone: 'blue' },
      { id: 'zustand', name: 'Zustand', detail: 'Tiny store; selectors re-render only their slice', tone: 'green' },
      { id: 'redux', name: 'Redux Toolkit', detail: 'Slices, devtools, RTK Query: large teams', tone: 'violet' },
    ],
    caption: 'A selector such as useStore(s => s.cart.count) subscribes a component to one slice.',
  },
})

const compare = compareVisual({
  'server-client': {
    title: 'Two kinds of state',
    sides: [{ name: 'Server state', holds: 'API', tone: 'orange' }, { name: 'Client state', holds: 'UI', tone: 'blue' }],
    rows: [
      { id: 'owner', label: 'Owned by', values: ['A backend', 'The browser'] },
      { id: 'example', label: 'Example', values: ['Orders, profile', 'Is the menu open?'] },
      { id: 'needs', label: 'Needs', values: ['Cache, refetch, retry', 'Just a value'] },
      { id: 'tool', label: 'Tool', values: ['A query library', 'useState, a store'] },
    ],
    caption: 'Treating server data as ordinary client state causes most hand-rolled loading, caching and staleness bugs.',
  },
})

const flow = cacheFlowVisual({
  'tanstack-query': {
    title: 'Stale-while-revalidate',
    nodes: [
      { id: 'component', name: 'Component', tone: 'blue' },
      { id: 'cache', name: 'Query cache', sub: "['orders', 7]", holds: 'stale', tone: 'violet' },
      { id: 'api', name: 'API', tone: 'green' },
    ],
    arrows: [
      { from: 'component', to: 'cache', label: 'useQuery' },
      { from: 'cache', to: 'component', label: 'cached data now' },
      { from: 'cache', to: 'api', label: 'refetch in background', later: true },
    ],
    caption: 'Show what’s cached at once, refresh it behind the scenes: cache-aside, applied in the browser.',
  },
})

const timeline = timelineVisual({
  waterfalls: {
    title: 'A fetch waterfall',
    ends: ['page loads', 'all data'],
    events: [
      { id: 'parent', at: 0.04, label: 'parent fetch', tone: 'blue' },
      { id: 'child', at: 0.36, label: 'child starts', detail: 'only now', tone: 'orange' },
      { id: 'grand', at: 0.68, label: 'grandchild', detail: 'only now', tone: 'rose' },
      { id: 'done', at: 0.98, label: 'done', tone: 'paper' },
    ],
    ranges: [{ id: 'parallel', from: 0.04, to: 0.36, label: 'parallel: done here', tone: 'green' }],
    caption: 'Each child waits for its parent before fetching. Fetch in parallel at the route level instead.',
  },
})

export const reactStateArchitecture: TechnicalTopic = {
  kind: 'technical',
  id: 'react-state-architecture',
  title: 'State Architecture and Data Fetching',
  summary: 'Server against client state, TanStack Query, stores and context, URL state, and fetch waterfalls.',
  steps: [
    {
      id: 'server-client',
      heading: 'Server state and client state',
      explanation:
        'The most useful split in a React app is between **server state**, data owned by a backend that you cache and re-fetch, and **client state**, UI state owned by the browser.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'kinds-of-state',
      heading: 'Choose by kind of state',
      explanation:
        'Local UI state stays in the component. State siblings share is lifted to their parent. App-wide values that rarely change go in context; ones that change often go in a store such as Zustand or Redux Toolkit. Form state lives in uncontrolled inputs with Actions, or React Hook Form.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tanstack-query',
      heading: 'Server state with TanStack Query',
      explanation:
        'A query library gives you caching, request de-duplication, background refresh, retries and race-condition safety: everything a manual fetch in an effect lacks.\n\nIt is a **stale-while-revalidate** cache.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'query-code',
      heading: 'useQuery and useMutation',
      explanation:
        'The `queryKey` is the cache key: a different id means a different cache entry. After a mutation, **invalidate** the affected queries so they refetch.\n\n`staleTime` is how long data counts as fresh; `gcTime` is how long unused data stays cached.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Orders({ customerId }) {
  const { data, isPending, error } = useQuery({
    queryKey: ['orders', customerId],
    queryFn: () => api.getOrders(customerId),
    staleTime: 30_000,                     // fresh for 30 s
  });
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: api.cancelOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
  if (isPending) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return <OrderList orders={data} onCancel={id => cancel.mutate(id)} />;
}`,
      },
    },
    {
      id: 'stores',
      heading: 'Context, Zustand or Redux',
      explanation:
        '**Context** is dependency injection, not a state manager: fine for values that rarely change. **Zustand** is a tiny store with selector-based subscriptions. **Redux Toolkit** adds strict patterns and devtools time-travel; it pays off for large teams and complex flows.\n\nFor prop drilling, try **composition** first: pass the finished element as `children`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'url-state',
      heading: 'Put filters in the URL',
      explanation:
        'Store the current search filter, page number or tab in the URL’s **search params**, so the view is shareable, bookmarkable and survives a refresh. Read it with your router’s hook.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `// /orders?status=open&page=2
function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  return <StatusFilter value={status}
    onChange={s => setParams({ status: s, page: '1' })} />;
}`,
      },
    },
    {
      id: 'waterfalls',
      heading: 'Waterfalls and real-time',
      explanation:
        'A **waterfall** happens when a child only starts fetching after its parent’s fetch finishes. Fetch in parallel at the route level (loaders, `Promise.all`, prefetching), or move the fetching to Server Components.\n\nFor real-time data, subscribe in an effect and write incoming events into the cache with `queryClient.setQueryData`.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'react-arch-server-state',
      prompt: 'Which of these is server state?',
      options: ['Whether a dropdown is open', 'The list of a customer’s orders', 'A modal’s visibility', 'The current tab’s hover state'],
      answer: 'The list of a customer’s orders',
      explanation: 'Server state is owned by a backend and needs caching and refetching.',
      stepId: 'server-client',
    },
    {
      id: 'react-arch-siblings',
      prompt: 'A list and its detail panel both need the selected order. Where does it go?',
      options: ['A global store', 'Context at the root', 'localStorage', 'Their closest common parent'],
      answer: 'Their closest common parent',
      explanation: 'Lift state up only as far as needed.',
      stepId: 'kinds-of-state',
    },
    {
      id: 'react-arch-query-gives',
      prompt: 'What does TanStack Query give you that a fetch in an effect doesn’t?',
      options: ['Server-side rendering', 'Caching, de-duplication, background refresh, retries and race safety', 'Smaller bundles', 'Type checking'],
      answer: 'Caching, de-duplication, background refresh, retries and race safety',
      explanation: 'It’s a stale-while-revalidate cache for server state.',
      stepId: 'tanstack-query',
    },
    {
      id: 'react-arch-invalidate',
      prompt: 'After cancelling an order, how do the order lists update?',
      options: ['Set state in every list', 'Reload the page', 'Wait for staleTime', 'Invalidate the orders queries so they refetch'],
      answer: 'Invalidate the orders queries so they refetch',
      explanation: 'invalidateQueries marks the matching cache entries stale and refetches them.',
      stepId: 'query-code',
    },
    {
      id: 'react-arch-staletime',
      prompt: 'What is the difference between staleTime and gcTime?',
      options: ['gcTime is the request timeout', 'staleTime: how long data is fresh; gcTime: how long unused data stays cached', 'staleTime is for mutations', 'They are the same'],
      answer: 'staleTime: how long data is fresh; gcTime: how long unused data stays cached',
      explanation: 'Fresh data isn’t refetched; unused data is dropped after gcTime.',
      stepId: 'query-code',
    },
    {
      id: 'react-arch-context',
      prompt: 'Is React context a state manager?',
      options: ['Yes: it replaces Redux', 'Only with useReducer', 'No: it’s dependency injection for values that rarely change', 'Only in React 19'],
      answer: 'No: it’s dependency injection for values that rarely change',
      explanation: 'Every consumer re-renders when its value changes.',
      stepId: 'stores',
    },
    {
      id: 'react-arch-url',
      prompt: 'Where should the current search filter live?',
      options: ['In a ref', 'In the URL search params', 'In sessionStorage', 'In context'],
      answer: 'In the URL search params',
      explanation: 'It’s shareable, bookmarkable and survives a refresh.',
      stepId: 'url-state',
    },
    {
      id: 'react-arch-waterfall',
      prompt: 'What causes a fetch waterfall?',
      options: ['Server Components', 'A missing key', 'Too many parallel requests', 'A child starts fetching only after its parent’s fetch finishes'],
      answer: 'A child starts fetching only after its parent’s fetch finishes',
      explanation: 'Fetch in parallel at the route level, or move fetching to Server Components.',
      stepId: 'waterfalls',
    },
  ],
}
