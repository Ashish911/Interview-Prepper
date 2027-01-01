import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 2 and 7 (tokens, the context window, cost), and
 * docs/Design's AI Section, whose Steps and Questions it keeps; the
 * masterclass adds the rest (ADR-0001). Nothing here may contradict them; new
 * facts go back into the masterclass.
 */

const stack = stackVisual({
  'everything-it-can-see': {
    title: 'One request',
    layers: [
      { id: 'l0', name: 'Instructions', note: 'who it is, what it may do', tone: 'blue' },
      { id: 'l1', name: 'Documents', note: 'the pages you found', tone: 'violet' },
      { id: 'l2', name: 'Chat so far', note: 'sent again every time', tone: 'orange', focus: true },
      { id: 'l3', name: 'Question', note: 'the new message', tone: 'green' },
      { id: 'l4', name: 'Room for the answer', note: 'has to fit as well', tone: 'paper' },
    ],
    caption: 'All of this shares one limit.',
  },
})

const compare = compareVisual({
  'when-it-gets-full': {
    title: 'Making room',
    sides: [{ name: 'Summarise', holds: 'S', tone: 'green' }, { name: 'Drop the oldest', holds: 'X', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'Keeps', values: ['The main points', 'Only recent turns'], win: 0 },
      { id: 'r1', label: 'Loses', values: ['Exact details', 'Everything older'] },
      { id: 'r2', label: 'Costs', values: ['One more model call', 'Nothing'], win: 1 },
      { id: 'r3', label: 'Good for', values: ['Long support chats', 'Short, simple chats'] },
    ],
    caption: 'Keep facts that must not get lost, like an order number, outside the chat and send them every time.',
  },
})

const board = boardVisual({
  'more-isn-t-always-better': {
    title: 'What a bloated prompt does',
    items: [
      { id: 'i0', name: 'Slower', detail: 'the first word takes longer', tone: 'orange', holds: '1' },
      { id: 'i1', name: 'Dearer', detail: 'you pay for all of it, every time', tone: 'orange', holds: '2' },
      {
        id: 'i2',
        name: 'Distracted',
        detail: 'the useful line sits between many others',
        tone: 'rose',
        holds: '3',
      },
    ],
    caption: 'Pick what goes in. That’s what search is for, in modules 03 and 04.',
  },
})

export const aiTheContextWindow: TechnicalTopic = {
  kind: 'technical',
  id: 'the-context-window',
  title: 'The Context Window',
  summary: 'What the model can see in one call, and what to do when it’s full.',
  steps: [
    {
      id: 'everything-it-can-see',
      heading: 'Everything it can see',
      explanation:
        'The **context window** is the most a model can look at in one call: your instructions, documents, the chat so far, the question **and the answer it writes**.\n\nBetween calls it remembers nothing. A chat only seems to have a memory because your app sends the whole history again each time.',
      callout: { kind: 'key-idea', text: 'No memory between calls. What you don’t send, it doesn’t know.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'when-it-gets-full',
      heading: 'When it gets full',
      explanation:
        'Long chats run into the limit. You can **drop** the oldest turns, or replace them with a **summary**.\n\nDropping is simple and loses facts completely. A summary keeps the thread and loses the details.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'more-isn-t-always-better',
      heading: 'More isn’t always better',
      explanation:
        'A bigger window doesn’t mean you should fill it. A long prompt is **slower**, **costs more**, and makes it easier for the model to miss the one line that matters.\n\nSend the three pages that help, not the thirty that might.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-the-context-window-q1',
      prompt: 'What does a model remember from your previous call?',
      options: [
        'Nothing, unless you send it again',
        'Everything from the same user',
        'Only the instructions',
        'The last ten messages',
      ],
      answer: 'Nothing, unless you send it again',
      explanation: 'Each call stands alone. Your app sends the history.',
      stepId: 'everything-it-can-see',
    },
    {
      id: 'ai-the-context-window-q2',
      prompt: 'Which of these also needs room in the context window?',
      options: ['The list of users', 'Your server logs', 'The model’s training data', 'The answer'],
      answer: 'The answer',
      explanation: 'Input and output share the limit, so keep room for the answer.',
      stepId: 'everything-it-can-see',
    },
    {
      id: 'ai-the-context-window-q3',
      prompt: 'A user gives an order number early in a long chat. How do you make sure it isn’t lost?',
      options: [
        'Store it outside the chat and send it every time',
        'Raise the temperature',
        'Hope the summary keeps it',
        'Ask for shorter answers',
      ],
      answer: 'Store it outside the chat and send it every time',
      explanation: 'Summaries lose details, so facts that matter get their own place.',
      stepId: 'when-it-gets-full',
    },
    {
      id: 'ai-the-context-window-q4',
      prompt: 'The window is huge. Why not send all 300 pages?',
      options: [
        'It’s slower, costs more, and the useful line gets lost',
        'It’s not allowed',
        'Tokens run out for other users',
        'The model stops reading after ten pages',
      ],
      answer: 'It’s slower, costs more, and the useful line gets lost',
      explanation: 'Room isn’t the only cost.',
      stepId: 'more-isn-t-always-better',
    },
    {
      id: 'ai-the-context-window-q5',
      prompt: 'Models now take huge context windows. Do you still need RAG?',
      options: [
        'No: the model can read every document now',
        'Often yes: sending everything is slower, costs more, hides the key line and ignores who may see what',
        'Only for code',
        'No: a large window remembers earlier calls',
      ],
      answer: 'Often yes: sending everything is slower, costs more, hides the key line and ignores who may see what',
      explanation: 'For a few short documents, sending them all is simpler and fine. Beyond that, picking what goes in is cheaper, faster and respects permissions.',
      stepId: 'more-isn-t-always-better',
    },
  ],
}
