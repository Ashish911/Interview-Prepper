import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 2 and 3 (how a model picks its words, made-up facts,
 * structured output), and docs/Design's AI Section, whose Steps and Questions
 * it keeps; the masterclass adds the rest (ADR-0001). Nothing here may
 * contradict them; new facts go back into the masterclass.
 */

const flow = cacheFlowVisual({
  'a-list-of-chances': {
    title: 'One round',
    nodes: [
      { id: 'txt', name: 'Text so far', sub: 'the server failed, so…', tone: 'violet' },
      { id: 'llm', name: 'Model', sub: 'reads all of it', tone: 'blue' },
      { id: 'odds', name: 'Chances', sub: 'logs 44%, database 22%', tone: 'orange' },
      { id: 'pick', name: 'Pick one', sub: '“logs”', tone: 'green' },
    ],
    arrows: [
      { from: 'txt', to: 'llm' },
      { from: 'llm', to: 'odds' },
      { from: 'odds', to: 'pick' },
      { from: 'pick', to: 'txt', label: 'add it, and again' },
    ],
    caption: 'An answer of 500 tokens is 500 of these rounds.',
  },
})

const compare = compareVisual({
  temperature: {
    title: 'Two settings',
    sides: [{ name: 'Low, near 0', holds: '0', tone: 'green' }, { name: 'High, above 1', holds: '1+', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'Picks', values: ['The likeliest', 'Now and then an odd one'] },
      { id: 'r1', label: 'Feels', values: ['Steady, a bit dull', 'Varied'] },
      { id: 'r2', label: 'Use it for', values: ['Extraction, code, answers', 'Names, ideas, drafts'] },
      { id: 'r3', label: 'Risk', values: ['Repeats itself', 'Drifts off'] },
    ],
    caption: 'Temperature 0 is steadier. It isn’t more correct.',
  },
})

const board = boardVisual({
  'top-p': {
    title: 'Three knobs',
    items: [
      { id: 'i0', name: 'Temperature', detail: 'how even the chances are', tone: 'blue', holds: 'T' },
      { id: 'i1', name: 'Top-p', detail: 'how much of the tail is cut', tone: 'violet', holds: 'p' },
      { id: 'i2', name: 'Max tokens', detail: 'where the answer is cut off', tone: 'orange', holds: '…' },
    ],
    caption: 'Max tokens doesn’t make an answer shorter. It just stops it, even in the middle of a sentence.',
  },
})

export const aiOneTokenAtATime: TechnicalTopic = {
  kind: 'technical',
  id: 'one-token-at-a-time',
  title: 'One Token at a Time',
  summary: 'Chances, temperature and top-p.',
  steps: [
    {
      id: 'a-list-of-chances',
      heading: 'A list of chances',
      explanation:
        'Given the text so far, a model gives **every possible next token a chance**. One is picked and added, and the whole thing runs again for the next one.\n\nThat’s all it does. Facts, code and jokes all come out of this one step, repeated.',
      callout: { kind: 'key-idea', text: 'It’s also why answers arrive bit by bit, and why long ones take long.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'temperature',
      heading: 'Temperature',
      explanation:
        '**Temperature** changes how even the chances are. Low: the top token nearly always wins. High: unlikely ones get a real chance.\n\nUse a low value for data extraction and code, a higher one for ideas and wording.',
      callout: { kind: 'watch-out', text: 'Some newer models don’t let you set this at all. Check the documentation of the one you use.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'top-p',
      heading: 'Top-p',
      explanation:
        '**Top-p** cuts off the tail before picking. With 0.9, it keeps the likeliest tokens until they add up to 90%, and ignores the rest.\n\nIt keeps some variety without ever picking something absurd. Change temperature **or** top-p, not both at once, or you won’t know what did what.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-one-token-at-a-time-q1',
      prompt: 'What does a model do to write a 200-token answer?',
      options: [
        'Looks the answer up and copies it',
        'Picks 200 tokens at once',
        'Picks one token, 200 times in a row',
        'Writes a draft and shortens it',
      ],
      answer: 'Picks one token, 200 times in a row',
      explanation: 'Each new token is added to the text, then the next is chosen.',
      stepId: 'a-list-of-chances',
    },
    {
      id: 'ai-one-token-at-a-time-q2',
      prompt: 'You pull dates and amounts out of invoices. Which temperature?',
      options: ['As high as the API allows', 'High', 'Low', 'It makes no difference'],
      answer: 'Low',
      explanation: 'You want the likeliest reading, every time.',
      stepId: 'temperature',
    },
    {
      id: 'ai-one-token-at-a-time-q3',
      prompt: 'Answers stop in the middle of a sentence. What do you check?',
      options: ['Max tokens', 'The size of the index', 'Temperature', 'Top-p'],
      answer: 'Max tokens',
      explanation: 'Max tokens is a hard stop, not a target length.',
      stepId: 'top-p',
    },
    {
      id: 'ai-one-token-at-a-time-q4',
      prompt: 'Temperature is 0. What can you promise?',
      options: [
        'The same text on every call',
        'Correct answers',
        'Steadier output, but not identical text every time',
        'Faster answers',
      ],
      answer: 'Steadier output, but not identical text every time',
      explanation: 'Hosted models can still vary a little, and providers update them. So test for qualities, such as naming the right policy, not exact strings.',
      stepId: 'temperature',
    },
    {
      id: 'ai-one-token-at-a-time-q5',
      prompt: 'With top-p at 0.9, which tokens can be picked?',
      options: [
        'Any token with at least a 90% chance',
        'The likeliest ones that together add up to 90% of the chance',
        'The top nine tokens',
        'Every token, nine times out of ten',
      ],
      answer: 'The likeliest ones that together add up to 90% of the chance',
      explanation: 'Top-p keeps the likeliest tokens until their chances add up to 0.9 and ignores the tail, so there is variety but nothing absurd.',
      stepId: 'top-p',
    },
  ],
}
