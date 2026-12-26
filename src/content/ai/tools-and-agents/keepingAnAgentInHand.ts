import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 3 and 5 (tool calling and agents), and docs/Design's
 * AI Section, whose Steps and Questions it keeps; the masterclass adds the
 * rest (ADR-0001). Nothing here may contradict them; new facts go back into
 * the masterclass.
 */

const compare = compareVisual({
  'workflow-or-agent': {
    title: 'Who decides the steps?',
    sides: [{ name: 'Workflow', holds: '1 2 3', tone: 'green' }, { name: 'Agent', holds: '?', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'Steps', values: ['Fixed, in your code', 'Chosen by the model'] },
      { id: 'r1', label: 'Cost and time', values: ['You can predict it', 'It varies'], win: 0 },
      { id: 'r2', label: 'Testing', values: ['Step by step', 'Only the result'], win: 0 },
      { id: 'r3', label: 'Good for', values: ['Sorting mail, filling forms', 'Research, fixing code'] },
    ],
    caption: 'Start with the simplest thing that works. Often that’s one good prompt.',
  },
  'ask-before-it-acts': {
    title: 'Two kinds of tools',
    sides: [
      { name: 'Only reads', holds: 'R', tone: 'green' },
      { name: 'Changes something', holds: 'W', tone: 'orange' },
    ],
    rows: [
      { id: 'r0', label: 'Examples', values: ['findOrder, search', 'cancelOrder, sendEmail'] },
      { id: 'r1', label: 'Runs', values: ['Straight away', 'After a yes'] },
      { id: 'r2', label: 'Safe to repeat', values: ['Yes', 'Only with an idempotency key'], win: 0 },
      { id: 'r3', label: 'If it’s wrong', values: ['A strange answer', 'A customer without an order'] },
    ],
    caption: '“Cancel order 118 (49 euro)?” is a good question. “Continue?” isn’t.',
  },
})

const board = boardVisual({
  'know-when-to-stop': {
    title: 'Four brakes',
    items: [
      { id: 'i0', name: 'Most steps', detail: 'for example 10', tone: 'blue', holds: '10' },
      { id: 'i1', name: 'A budget', detail: 'tokens or money per task', tone: 'orange', holds: '$' },
      { id: 'i2', name: 'A time limit', detail: 'per tool and for the whole task', tone: 'violet', holds: 'T' },
      { id: 'i3', name: 'The same call twice', detail: 'stop, or change something', tone: 'rose', holds: '=' },
    ],
    caption: 'When a brake catches, hand over to a person with what’s been done so far.',
  },
})

export const aiKeepingAnAgentInHand: TechnicalTopic = {
  kind: 'technical',
  id: 'keeping-an-agent-in-hand',
  title: 'Keeping an Agent in Hand',
  summary: 'When not to use one, when to stop, and when to ask.',
  steps: [
    {
      id: 'workflow-or-agent',
      heading: 'Workflow or agent',
      explanation:
        'If you know the steps, **write them down in code** and let the model do its part in each. That’s a **workflow**: predictable, cheaper, easy to test.\n\nAn **agent** picks its own steps. Use it when you can’t know them beforehand.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'know-when-to-stop',
      heading: 'Know when to stop',
      explanation:
        'A failing tool plus an eager model is a loop that **never ends**, and every round costs more than the last, because the history grows.\n\nSo set limits outside the model. It can’t talk its way past those.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'ask-before-it-acts',
      heading: 'Ask before it acts',
      explanation:
        'Reading an order can’t do harm. Cancelling one can. So split your tools in two: what it may do **by itself**, and what needs **a person’s yes**.\n\nShow exactly what will happen, and make sure doing it twice has no effect.',
      callout: { kind: 'key-idea', text: 'The approval sits in your code. The model can’t skip it.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-keeping-an-agent-in-hand-q1',
      prompt: 'The steps are always the same three. What do you build?',
      options: ['A bigger prompt with all tools', 'An agent', 'A workflow', 'A fine-tuned model'],
      answer: 'A workflow',
      explanation: 'Known steps belong in code.',
      stepId: 'workflow-or-agent',
    },
    {
      id: 'ai-keeping-an-agent-in-hand-q2',
      prompt: 'Why does every extra round of an agent cost more?',
      options: [
        'The whole history is sent again',
        'The temperature rises',
        'Tools charge per call',
        'The model gets slower',
      ],
      answer: 'The whole history is sent again',
      explanation: 'Each call contains everything so far.',
      stepId: 'know-when-to-stop',
    },
    {
      id: 'ai-keeping-an-agent-in-hand-q3',
      prompt: 'What’s a good approval question?',
      options: ['“Continue?”', '“Allow all actions?”', '“Are you sure?”', '“Cancel order 118 (49 euro)?”'],
      answer: '“Cancel order 118 (49 euro)?”',
      explanation: 'People can only approve what they can see.',
      stepId: 'ask-before-it-acts',
    },
    {
      id: 'ai-keeping-an-agent-in-hand-q4',
      prompt: 'Each step of an agent succeeds 95% of the time. Roughly how often does a ten-step task succeed?',
      options: [
        'About 95%',
        'About 90%',
        'About 60%',
        'About 10%',
      ],
      answer: 'About 60%',
      explanation: 'Small errors add up: 0.95 to the power of ten is about 0.6. Fewer steps, checks between them, and a person for what can’t be undone.',
      stepId: 'know-when-to-stop',
    },
    {
      id: 'ai-keeping-an-agent-in-hand-q5',
      prompt: 'An agent crashes halfway through a task that sends emails. How do you make the retry safe?',
      options: [
        'Start again from the beginning',
        'Save state after each step and give each action an idempotency key',
        'Ask the model whether it sent them',
        'Retry faster',
      ],
      answer: 'Save state after each step and give each action an idempotency key',
      explanation: 'Then it continues from the last saved step and nothing is sent twice. For actions that can’t be undone, ask a person first.',
      stepId: 'ask-before-it-acts',
    },
  ],
}
