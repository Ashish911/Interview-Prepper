import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 9, with
 * Questions from its interview bank, Q119–130 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const stack = stackVisual({
  stack: {
    title: 'The testing stack',
    layers: [
      { id: 'unit', name: 'Unit: Vitest', note: 'Pure functions, reducers, hooks (renderHook)', tone: 'green', size: 1 },
      { id: 'component', name: 'Component: RTL', note: 'React Testing Library + user-event', tone: 'blue', size: 0.8, focus: true },
      { id: 'msw', name: 'API mocking: MSW', note: 'Real fetch, intercepted at the network', tone: 'violet', size: 0.6 },
      { id: 'e2e', name: 'End-to-end: Playwright', note: 'Real browser, critical journeys', tone: 'orange', size: 0.4 },
    ],
    caption: 'Test the way a user uses it: by what they see and do, not by component internals.',
  },
})

const board = boardVisual({
  queries: {
    title: 'Query priority',
    items: [
      { id: 'role', name: 'getByRole', detail: 'What assistive tech sees', mark: 'FIRST', markTone: 'green', holds: '1', tone: 'green' },
      { id: 'label', name: 'getByLabelText', detail: 'Form fields', holds: '2', tone: 'blue' },
      { id: 'text', name: 'getByText', detail: 'Visible text', holds: '3', tone: 'violet' },
      { id: 'testid', name: 'getByTestId', detail: 'When nothing else fits', mark: 'LAST', markTone: 'rose', holds: '4', tone: 'paper' },
    ],
    caption: 'findBy* waits for async UI; queryBy* returns null, for asserting something is absent.',
  },
  a11y: {
    title: 'Accessibility essentials',
    items: [
      { id: 'elements', name: 'Real elements', detail: '<button> acts, <a href> navigates, <label> names', tone: 'blue' },
      { id: 'alt', name: 'alt on every image', detail: 'alt="" if decorative', tone: 'green' },
      { id: 'focus', name: 'Manage focus', detail: 'Into a dialog on open, back on close', tone: 'violet' },
      { id: 'announce', name: 'Announce results', detail: 'role="alert" or aria-live', tone: 'orange' },
      { id: 'check', name: 'Check it', detail: 'Keyboard only, and axe', tone: 'paper' },
    ],
    caption: 'Role-based tests push you towards accessible markup at the same time.',
  },
})

export const reactTesting: TechnicalTopic = {
  kind: 'technical',
  id: 'react-testing',
  title: 'Testing, Accessibility and TypeScript',
  summary: 'Testing like a user with Testing Library and MSW, accessibility essentials, and typing React.',
  steps: [
    {
      id: 'stack',
      heading: 'The testing stack',
      explanation:
        'Test React the way a user uses it: find things by what they **see and do**, not by component internals. That makes tests survive refactors and pushes you towards accessible markup at the same time.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'rtl',
      heading: 'A component test',
      explanation:
        'Render the component, act as the user with `user-event`, and assert on what appears. `findByRole` **waits** for the alert to show up.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `test('shows an error when the title is empty', async () => {
  const user = userEvent.setup();
  render(<AddTodo addTodo={vi.fn()} />);
  await user.click(screen.getByRole('button', { name: /add/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
});`,
      },
    },
    {
      id: 'queries',
      heading: 'Query priority',
      explanation:
        'Prefer `getByRole`, then `getByLabelText`, then `getByText`, and use `getByTestId` only as a last resort.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'a11y',
      heading: 'Accessibility essentials',
      explanation:
        'Use real elements, give every image `alt`, move focus into an opened dialog and back when it closes, and announce async results. Check with the keyboard only, and with axe.\n\nThe native `<dialog>` with `showModal()` gives you the dialog role, focus trapping and Escape.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'typescript',
      heading: 'TypeScript with React',
      explanation:
        'Type props with a `type` or `interface`, and let inference handle most hooks. Annotate `useState` when the initial value is too narrow, such as `null`.\n\nModel loading states as a **discriminated union**, so impossible states can’t be represented.',
      illustration: {
        kind: 'code',
        language: 'tsx',
        source: `type ButtonProps = {
  variant?: 'primary' | 'ghost';
  onClick: () => void;
  children: React.ReactNode;
} & React.ComponentPropsWithoutRef<'button'>;   // all native button props

function Button({ variant = 'primary', children, ...rest }: ButtonProps) {
  return <button className={variant} {...rest}>{children}</button>;
}

const [user, setUser] = useState<User | null>(null);

type Load =
  | { status: 'loading' }
  | { status: 'ok'; data: Order[] }
  | { status: 'error'; error: string };`,
      },
    },
    {
      id: 'hook-tests',
      heading: 'Testing custom hooks',
      explanation:
        'Test a custom hook with `renderHook`, and wrap updates in `act` so React applies them before you assert.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `const { result } = renderHook(() => useCounter());
act(() => result.current.increment());
expect(result.current.count).toBe(1);`,
      },
    },
  ],
  questions: [
    {
      id: 'react-test-user',
      prompt: 'What principle makes React tests survive refactors?',
      options: ['Mock every child', 'Test private state', 'Test what the user sees and does, not component internals', 'Snapshot every component'],
      answer: 'Test what the user sees and does, not component internals',
      explanation: 'It also pushes you towards accessible markup.',
      stepId: 'stack',
    },
    {
      id: 'react-test-msw',
      prompt: 'What does Mock Service Worker mock?',
      options: ['React components', 'Real fetch calls, intercepted at the network layer', 'Timers', 'The DOM'],
      answer: 'Real fetch calls, intercepted at the network layer',
      explanation: 'Your code’s fetch runs unchanged.',
      stepId: 'stack',
    },
    {
      id: 'react-test-findby',
      prompt: 'Which query waits for UI that appears asynchronously?',
      options: ['findByRole', 'queryByRole', 'getByRole', 'getByTestId'],
      answer: 'findByRole',
      explanation: 'findBy* returns a promise that resolves when the element appears.',
      stepId: 'rtl',
    },
    {
      id: 'react-test-priority',
      prompt: 'Which query should you reach for first?',
      options: ['getByText', 'container.querySelector', 'getByTestId', 'getByRole'],
      answer: 'getByRole',
      explanation: 'getByTestId is the last resort.',
      stepId: 'queries',
    },
    {
      id: 'react-test-absent',
      prompt: 'How do you assert that an element is not on screen?',
      options: ['getByRole throws, so catch it', 'Check the snapshot', 'findByRole with a timeout', 'expect(screen.queryByRole(...)).toBeNull()'],
      answer: 'expect(screen.queryByRole(...)).toBeNull()',
      explanation: 'queryBy* returns null instead of throwing.',
      stepId: 'queries',
    },
    {
      id: 'react-test-dialog',
      prompt: 'What does the native <dialog> with showModal() give you?',
      options: ['Only styling', 'Server rendering', 'Nothing: build it with divs', 'The dialog role, focus trapping and closing on Escape'],
      answer: 'The dialog role, focus trapping and closing on Escape',
      explanation: 'Still move focus in on open and back to the trigger on close.',
      stepId: 'a11y',
    },
    {
      id: 'react-test-union',
      prompt: 'Why model loading state as a discriminated union?',
      options: ['So impossible states, such as loading with an error, can’t be represented', 'React requires it', 'It renders faster', 'To avoid useState'],
      answer: 'So impossible states, such as loading with an error, can’t be represented',
      explanation: 'The status field narrows the type in each branch.',
      stepId: 'typescript',
    },
    {
      id: 'react-test-renderhook',
      prompt: 'How do you test a custom hook in isolation?',
      options: ['You can’t', 'Render it inside a class', 'Call it like a normal function', 'renderHook, with updates wrapped in act'],
      answer: 'renderHook, with updates wrapped in act',
      explanation: 'Calling a hook outside a component breaks the rules of hooks.',
      stepId: 'hook-tests',
    },
  ],
}
