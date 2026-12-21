import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 5, with
 * Questions from its interview bank, Q61–76 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  deps: {
    title: 'The dependency array',
    items: [
      { id: 'none', name: 'Omitted', detail: 'After every render', holds: '∞', tone: 'orange' },
      { id: 'empty', name: '[]', detail: 'Once after mount; cleanup on unmount', holds: '1', tone: 'green' },
      { id: 'list', name: '[a, b]', detail: 'After mount, and when a or b changes (Object.is)', holds: 'ab', tone: 'blue' },
    ],
    caption: 'Keep the react-hooks ESLint plugin on. Silencing a missing dependency is almost always the bug.',
  },
  'not-needed': {
    title: 'You might not need it',
    items: [
      { id: 'derive', name: 'Derived values', detail: 'fullName, filtered lists: compute in render', mark: 'RENDER', markTone: 'green', tone: 'green' },
      { id: 'reset', name: 'Reset on prop change', detail: 'Pass a key so it remounts', mark: 'KEY', markTone: 'violet', tone: 'violet' },
      { id: 'post', name: 'POST on click', detail: 'Do it in the click handler', mark: 'HANDLER', markTone: 'blue', tone: 'blue' },
      { id: 'notify', name: 'Notify the parent', detail: 'Call its callback in the same handler', mark: 'HANDLER', markTone: 'blue', tone: 'blue' },
      { id: 'fetch', name: 'Fetch everywhere', detail: 'A framework loader or a data library', mark: 'LIBRARY', markTone: 'orange', tone: 'orange' },
    ],
    caption: 'If no external system is involved, you almost certainly don’t need an effect.',
  },
})

const timeline = timelineVisual({
  'strict-double': {
    title: 'Strict Mode in dev',
    ends: ['mount', 'stays mounted'],
    events: [
      { id: 'setup1', at: 0.1, label: 'setup', detail: 'connect', tone: 'green' },
      { id: 'cleanup', at: 0.4, label: 'cleanup', detail: 'disconnect', tone: 'orange' },
      { id: 'setup2', at: 0.7, label: 'setup', detail: 'connect again', tone: 'green' },
    ],
    caption: 'Strict Mode mounts, unmounts and re-mounts once, deliberately. If that breaks your app, your cleanup is missing.',
  },
  race: {
    title: 'The fetch race',
    ends: ['user 1 picked', 'later'],
    events: [
      { id: 'req1', at: 0.04, label: 'fetch user 1', tone: 'blue' },
      { id: 'req2', at: 0.22, label: 'fetch user 2', tone: 'violet' },
      { id: 'res2', at: 0.48, label: 'user 2 arrives', tone: 'violet' },
      { id: 'res1', at: 0.86, label: 'user 1 arrives', detail: 'overwrites!', tone: 'rose' },
    ],
    caption: 'Without an abort, a slow old response lands last and shows the wrong user.',
  },
})

export const reactEffects: TechnicalTopic = {
  kind: 'technical',
  id: 'react-effects',
  title: 'Effects and Stale Closures',
  summary: 'Effect setup and cleanup, dependencies, when not to use an effect, stale closures and fetch races.',
  steps: [
    {
      id: 'anatomy',
      heading: 'Anatomy of an effect',
      explanation:
        'An effect **synchronises** a component with something outside React: a WebSocket, a browser API, a third-party widget, a timer.\n\nIt sets up, returns a **cleanup** that runs before the effect re-runs and on unmount, and lists the **dependencies** that make it re-run.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `useEffect(() => {
  const conn = createConnection(roomId);   // 1. set up
  conn.connect();
  return () => conn.disconnect();          // 2. clean up
}, [roomId]);                               // 3. re-run when roomId changes`,
      },
    },
    {
      id: 'deps',
      heading: 'Dependencies',
      explanation:
        'No array runs the effect after **every** render. An empty array runs it **once** after mount. A list runs it after mount and whenever an entry changes, compared with `Object.is`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'strict-double',
      heading: 'Why effects run twice in development',
      explanation:
        'In development, Strict Mode mounts, unmounts and re-mounts every component once, so each effect runs **setup → cleanup → setup**. The double run is deliberate: it exposes a missing cleanup before your users do.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'not-needed',
      heading: 'You might not need an effect',
      explanation:
        'An effect that only computes state from other state causes extra renders and bugs. Compute **during render** instead, react in the **event handler** that caused the change, or reset with a **key**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stale',
      heading: 'Stale closures',
      explanation:
        'Each render’s functions close over **that render’s** props and state. An interval created in the first render keeps seeing the first render’s `count`, which is always 0.\n\nThe fixes, best first: an **updater function**, `setCount(c => c + 1)`; the **correct dependencies**; or `useEffectEvent` (stable since React 19.2) for logic that must read the latest values without re-running the effect.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Ticker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCount(count + 1), 1000); // BUG: count is 0
    return () => clearInterval(id);
  }, []);
}
// Fix 1: setInterval(() => setCount(c => c + 1), 1000)

const onTick = useEffectEvent(() => logVisit(url, cartCount)); // latest values
useEffect(() => {
  const id = setInterval(onTick, 5000);
  return () => clearInterval(id);
}, []);`,
      },
    },
    {
      id: 'race',
      heading: 'The fetch race',
      explanation:
        'Switch quickly from user 1 to user 2, and user 1’s response may arrive **last** and overwrite user 2’s. Interviewers like this race condition.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'abort',
      heading: 'Fetching in an effect, safely',
      explanation:
        'Abort the old request in the cleanup. When `id` changes, React runs the cleanup first, so the stale response never reaches `setUser`.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `useEffect(() => {
  const controller = new AbortController();
  fetch(\`/api/users/\${id}\`, { signal: controller.signal })
    .then(r => r.json()).then(setUser)
    .catch(e => { if (e.name !== 'AbortError') setError(e); });
  return () => controller.abort();
}, [id]);`,
      },
    },
  ],
  questions: [
    {
      id: 'react-effects-cleanup',
      prompt: 'When does an effect’s cleanup run?',
      options: ['Before the effect re-runs, and on unmount', 'Only on unmount', 'Before every render', 'Never in production'],
      answer: 'Before the effect re-runs, and on unmount',
      explanation: 'It undoes the previous setup.',
      stepId: 'anatomy',
    },
    {
      id: 'react-effects-empty',
      prompt: 'What does an empty dependency array mean?',
      options: ['Run once after mount, clean up on unmount', 'Run after every render', 'Never run', 'Run before the first render'],
      answer: 'Run once after mount, clean up on unmount',
      explanation: 'Omitting the array runs it after every render.',
      stepId: 'deps',
    },
    {
      id: 'react-effects-twice',
      prompt: 'Your effect runs twice in development. Why?',
      options: ['Strict Mode re-mounts once on purpose to expose missing cleanups', 'A bug in React', 'The dependency array is wrong', 'Hot reload'],
      answer: 'Strict Mode re-mounts once on purpose to expose missing cleanups',
      explanation: 'Setup → cleanup → setup, in development only.',
      stepId: 'strict-double',
    },
    {
      id: 'react-effects-derived',
      prompt: 'An effect sets fullName whenever first or last changes. What’s better?',
      options: ['Compute fullName during render', 'Add a second effect', 'useLayoutEffect', 'Store it in a ref'],
      answer: 'Compute fullName during render',
      explanation: 'Derived values need no state and no effect.',
      stepId: 'not-needed',
    },
    {
      id: 'react-effects-post',
      prompt: 'Where should a POST triggered by a button click go?',
      options: ['In the click handler', 'In an effect watching a flag', 'In the render body', 'In useMemo'],
      answer: 'In the click handler',
      explanation: 'It happens because the user did something, not because a component rendered.',
      stepId: 'not-needed',
    },
    {
      id: 'react-effects-stale',
      prompt: 'An interval in an effect with [] always sets count to 1. What is the best fix?',
      options: ['setCount(c => c + 1)', 'Remove the dependency array', 'Use a global variable', 'Silence the lint warning'],
      answer: 'setCount(c => c + 1)',
      explanation: 'The updater never reads the stale count.',
      stepId: 'stale',
    },
    {
      id: 'react-effects-race',
      prompt: 'Quickly switching users sometimes shows the wrong user’s data. Why?',
      options: ['An older, slower response arrives last and overwrites the newer one', 'React caches the first user', 'State updates are batched', 'The keys are wrong'],
      answer: 'An older, slower response arrives last and overwrites the newer one',
      explanation: 'Abort the old request in the effect’s cleanup.',
      stepId: 'race',
    },
    {
      id: 'react-effects-abort',
      prompt: 'How does the effect stop a stale response being shown?',
      options: ['Its cleanup aborts the old request when id changes', 'It checks the response time', 'It retries the fetch', 'It uses useLayoutEffect'],
      answer: 'Its cleanup aborts the old request when id changes',
      explanation: 'The aborted fetch rejects with an AbortError, which is ignored.',
      stepId: 'abort',
    },
  ],
}
