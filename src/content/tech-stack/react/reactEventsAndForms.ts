import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/React/React masterclass.md, Part 3, with
 * Questions from its interview bank, Q31–42 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const compare = compareVisual({
  controlled: {
    title: 'Controlled or not',
    sides: [{ name: 'Controlled', holds: 'RS', tone: 'blue' }, { name: 'Uncontrolled', holds: 'DOM', tone: 'green' }],
    rows: [
      { id: 'truth', label: 'Source of truth', values: ['React state', 'The DOM'] },
      { id: 'code', label: 'Code', values: ['value + onChange', 'defaultValue, a ref'] },
      { id: 'good', label: 'Good for', values: ['Live validation', 'Simple forms, files'] },
      { id: 'actions', label: 'With Actions', values: ['Possible', 'Natural: FormData'], win: 1 },
    ],
    caption: 'Large forms: React Hook Form (uncontrolled underneath) plus Zod is the common production choice.',
  },
})

const board = boardVisual({
  hooks: {
    title: 'Action hooks',
    items: [
      { id: 'state', name: 'useActionState', detail: '[state, action, isPending] for a form', tone: 'blue' },
      { id: 'status', name: 'useFormStatus', detail: 'The parent form’s pending state, in a button', tone: 'violet' },
      { id: 'optimistic', name: 'useOptimistic', detail: 'Show the result now; roll back on failure', tone: 'green' },
      { id: 'transition', name: 'useTransition', detail: '[isPending, startTransition] outside forms', tone: 'orange' },
    ],
    caption: 'React 19 tracks the pending, error and optimistic states of a submission for you.',
  },
})

const timeline = timelineVisual({
  optimistic: {
    title: 'An optimistic add',
    ends: ['submit', 'server replies'],
    events: [
      { id: 'submit', at: 0.04, label: 'submit', tone: 'blue' },
      { id: 'shown', at: 0.22, label: 'shown now', detail: 'pending: true', tone: 'green' },
      { id: 'ok', at: 0.86, label: 'saved', detail: 'real data replaces it', tone: 'green' },
    ],
    ranges: [{ id: 'request', from: 0.04, to: 0.86, label: 'request in flight', tone: 'violet' }],
    caption: 'The item appears at once. If the action fails, React rolls the optimistic state back.',
  },
})

export const reactEventsAndForms: TechnicalTopic = {
  kind: 'technical',
  id: 'react-events-and-forms',
  title: 'Events, Forms and Actions',
  summary: 'Event handlers, controlled and uncontrolled inputs, and React 19 Actions with optimistic updates.',
  steps: [
    {
      id: 'handlers',
      heading: 'Event handlers',
      explanation:
        'Event handlers are where **side effects** belong: they run because the user did something, not because a component rendered.\n\nPass the function itself, or wrap it in an arrow to pass arguments. Writing `onClick={handleClick()}` **calls it during render**.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `<button onClick={handleClick}>Save</button>              // pass the function
<button onClick={() => remove(item.id)}>Delete</button>  // wrap to pass args
<button onClick={handleClick()}>Wrong</button>           // runs during render!`,
      },
    },
    {
      id: 'synthetic',
      heading: 'Synthetic events',
      explanation:
        'React passes a **synthetic event** that wraps the browser event with the same API: `e.preventDefault()`, `e.stopPropagation()`, `e.target`. Handlers are attached **at the root**, not on each element, but behave as if they were on the element.\n\nA plain `onSubmit` must call `e.preventDefault()`, or the page reloads.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function Search({ onSearch }) {
  function handleSubmit(e) {
    e.preventDefault();            // or the browser reloads the page
    onSearch(new FormData(e.target).get('q'));
  }
  return <form onSubmit={handleSubmit}><input name="q" /></form>;
}`,
      },
    },
    {
      id: 'controlled',
      heading: 'Controlled and uncontrolled inputs',
      explanation:
        'A **controlled** input’s value lives in React state: `value={name}` plus `onChange`. It suits live validation and formatting as you type. An **uncontrolled** input keeps its value in the DOM: `defaultValue`, read with a ref or `FormData`. It suits simple forms, file inputs and Actions.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'actions',
      heading: 'Actions',
      explanation:
        'An **Action** is an async function passed to a form or wrapped in a transition. React tracks its pending state and errors, and resets the form after success. With `<form action={fn}>`, React prevents the reload for you.',
      illustration: {
        kind: 'code',
        language: 'jsx',
        source: `function AddTodo({ addTodo }) {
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
}`,
      },
    },
    {
      id: 'hooks',
      heading: 'The Action hooks',
      explanation:
        '`useActionState` returns the action’s result, the action and a pending flag. `useFormStatus` reads the parent form’s pending state from a nested submit button. `useTransition` runs actions outside forms.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'optimistic',
      heading: 'Optimistic updates',
      explanation:
        '`useOptimistic(state, updateFn)` shows the **expected** result immediately, while the request is in flight. If the action fails, React rolls it back.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'react-forms-call',
      prompt: 'What is wrong with onClick={handleClick()}?',
      options: ['It calls handleClick during render', 'Nothing', 'It passes the wrong event', 'It needs useCallback'],
      answer: 'It calls handleClick during render',
      explanation: 'Pass the function itself, or wrap it in an arrow.',
      stepId: 'handlers',
    },
    {
      id: 'react-forms-root',
      prompt: 'Where does React attach its event handlers?',
      options: ['At the root, though they behave as if on the element', 'On every element', 'On window only', 'In a Web Worker'],
      answer: 'At the root, though they behave as if on the element',
      explanation: 'The synthetic event keeps the browser event’s API.',
      stepId: 'synthetic',
    },
    {
      id: 'react-forms-reload',
      prompt: 'Why does a form with a plain onSubmit handler reload the page?',
      options: ['The handler didn’t call e.preventDefault()', 'React always reloads on submit', 'The button has no type', 'The form has no action URL'],
      answer: 'The handler didn’t call e.preventDefault()',
      explanation: 'With <form action={fn}>, React handles it for you.',
      stepId: 'synthetic',
    },
    {
      id: 'react-forms-controlled',
      prompt: 'Where does a controlled input’s value live?',
      options: ['In React state', 'In the DOM', 'In a ref', 'In localStorage'],
      answer: 'In React state',
      explanation: 'An uncontrolled input keeps its value in the DOM.',
      stepId: 'controlled',
    },
    {
      id: 'react-forms-file',
      prompt: 'Which kind of input suits a file upload?',
      options: ['Uncontrolled', 'Controlled', 'Either equally', 'Neither: use a ref only'],
      answer: 'Uncontrolled',
      explanation: 'Uncontrolled inputs suit simple forms, file inputs and Actions.',
      stepId: 'controlled',
    },
    {
      id: 'react-forms-action-state',
      prompt: 'What does useActionState return?',
      options: ['[state, action, isPending]', '[value, setValue]', '[isPending, startTransition]', 'A promise'],
      answer: '[state, action, isPending]',
      explanation: 'useTransition is the one that returns [isPending, startTransition].',
      stepId: 'actions',
    },
    {
      id: 'react-forms-form-status',
      prompt: 'A nested submit button needs to know if its form is submitting. Which hook?',
      options: ['useFormStatus', 'useActionState', 'useOptimistic', 'useId'],
      answer: 'useFormStatus',
      explanation: 'It reads the parent form’s pending state.',
      stepId: 'hooks',
    },
    {
      id: 'react-forms-optimistic',
      prompt: 'An optimistic update’s request fails. What happens?',
      options: ['React rolls the optimistic state back', 'The item stays', 'The page reloads', 'React retries forever'],
      answer: 'React rolls the optimistic state back',
      explanation: 'useOptimistic shows the expected result only while the action runs.',
      stepId: 'optimistic',
    },
  ],
}
