import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 7 (running it in production), and docs/Design's AI
 * Section, whose Steps and Questions it keeps; the masterclass adds the rest
 * (ADR-0001). Nothing here may contradict them; new facts go back into the
 * masterclass.
 */

const timeline = timelineVisual({
  'stream-the-answer': {
    title: 'One answer, 8 seconds',
    ends: ['asked', 'finished'],
    events: [
      { id: 'e0', at: 0.03, label: 'question', detail: '', tone: 'blue' },
      { id: 'e1', at: 0.1, label: 'first token', detail: 'under 1 s', tone: 'green' },
      { id: 'e2', at: 0.55, label: 'reading along', detail: '', tone: 'violet' },
      { id: 'e3', at: 0.95, label: 'last token', detail: '8 s', tone: 'orange' },
    ],
    caption: 'The same 8 seconds, but nobody stares at a blank screen.',
  },
})

const compare = compareVisual({
  'keep-the-gpu-busy': {
    title: 'Four slots on one GPU',
    sides: [{ name: 'Continuous', holds: 'GO', tone: 'green' }, { name: 'Fixed groups', holds: 'WAIT', tone: 'orange' }],
    rows: [
      {
        id: 'r0',
        label: 'A slot is free',
        values: ['Filled at the next token', 'Empty until all are done'],
        win: 0,
      },
      { id: 'r1', label: 'One long answer', values: ['Holds up only itself', 'Holds up three others'], win: 0 },
      { id: 'r2', label: 'GPU in use', values: ['High', 'Low when lengths differ'] },
      { id: 'r3', label: 'You get it from', values: ['vLLM and similar servers', 'Doing it by hand'] },
    ],
    caption: 'You don’t write this yourself. You need to know why you want it.',
  },
  'a-small-model-first': {
    title: 'Which model?',
    sides: [{ name: 'Small', holds: 'S', tone: 'green' }, { name: 'Large', holds: 'L', tone: 'orange' }],
    rows: [
      {
        id: 'r0',
        label: 'Good at',
        values: ['Sorting, extracting, short answers', 'Reasoning, long or vague questions'],
      },
      { id: 'r1', label: 'Time and price', values: ['Low', 'High'], win: 0 },
      { id: 'r2', label: 'Mistakes', values: ['More on hard questions', 'Fewer'], win: 1 },
      { id: 'r3', label: 'Decide with', values: ['The eval for that task', 'The eval for that task'] },
    ],
    caption: 'Choose the cheapest model that passes, for each task.',
  },
})

export const aiFastEnough: TechnicalTopic = {
  kind: 'technical',
  id: 'fast-enough',
  title: 'Fast Enough',
  summary: 'Streaming, batching and picking the right model.',
  steps: [
    {
      id: 'stream-the-answer',
      heading: 'Stream the answer',
      explanation:
        'A full answer can take 8 seconds. Nobody waits that long for a blank screen. So **stream** it: show each token as it comes.\n\nWhat people feel is the **time to first token**. Aim for under a second. Server-Sent Events are made for this.',
      callout: { kind: 'key-idea', text: 'Short prompts, a cached start and nearby servers all make the first token come sooner.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'keep-the-gpu-busy',
      heading: 'Keep the GPU busy',
      explanation:
        'If you run a model yourself, the GPU is the bill, busy or not. Requests are handled in groups, but answers differ in length, so in a fixed group everyone waits for the slowest.\n\n**Continuous batching** lets a new request join as soon as one is finished.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'a-small-model-first',
      heading: 'A small model first',
      explanation:
        'Not every question needs the best model. Sorting a mail or picking a category can go to a **small, fast** one. Save the big one for hard questions.\n\nYour eval tells you which tasks the small one can take.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-fast-enough-q1',
      prompt: 'What do users feel most in a streamed answer?',
      options: ['Total time', 'Size of the model', 'Number of tokens', 'Time to first token'],
      answer: 'Time to first token',
      explanation: 'Once text appears, they’re reading.',
      stepId: 'stream-the-answer',
    },
    {
      id: 'ai-fast-enough-q2',
      prompt: 'Why do fixed batches waste a GPU?',
      options: [
        'They send the prompt twice',
        'They use more memory',
        'Finished slots stay empty until the longest answer is done',
        'They only work at night',
      ],
      answer: 'Finished slots stay empty until the longest answer is done',
      explanation: 'Answers have different lengths, so slots fall idle.',
      stepId: 'keep-the-gpu-busy',
    },
    {
      id: 'ai-fast-enough-q3',
      prompt: 'How do you decide if a small model is good enough?',
      options: [
        'Compare the prices',
        'Run the eval for that task on it',
        'Ask the provider',
        'Look at its number of parameters',
      ],
      answer: 'Run the eval for that task on it',
      explanation: 'Good enough is something you measure.',
      stepId: 'a-small-model-first',
    },
    {
      id: 'ai-fast-enough-q4',
      prompt: 'A job needs two minutes of model work. How should the user wait?',
      options: [
        'Keep the request open for two minutes',
        'Put it on a queue and tell them when it’s done',
        'Show a spinner and stream nothing',
        'Run it twice at once',
      ],
      answer: 'Put it on a queue and tell them when it’s done',
      explanation: 'Stream what people wait for, run independent steps at the same time, and move long jobs to a queue.',
      stepId: 'stream-the-answer',
    },
    {
      id: 'ai-fast-enough-q5',
      prompt: 'How do you choose a model for a task?',
      options: [
        'Always the biggest',
        'Always the cheapest',
        'Start with a strong one to see it can be done, then try smaller ones on your eval until quality drops',
        'Whichever has the largest context window',
      ],
      answer: 'Start with a strong one to see it can be done, then try smaller ones on your eval until quality drops',
      explanation: 'Also weigh speed, price, privacy and where it runs.',
      stepId: 'a-small-model-first',
    },
  ],
}
