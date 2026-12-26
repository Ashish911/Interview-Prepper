import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 6 (evaluation), and docs/Design's AI Section, whose
 * Steps and Questions it keeps; the masterclass adds the rest (ADR-0001).
 * Nothing here may contradict them; new facts go back into the masterclass.
 */

const timeline = timelineVisual({
  'roll-it-out-slowly': {
    title: 'A new prompt goes live',
    ends: ['written', 'everyone'],
    events: [
      { id: 'e0', at: 0.04, label: 'eval', detail: 'has to pass', tone: 'blue' },
      { id: 'e1', at: 0.32, label: '5%', detail: 'a few customers', tone: 'violet' },
      { id: 'e2', at: 0.6, label: 'compare', detail: 'with the old one', tone: 'orange' },
      { id: 'e3', at: 0.95, label: '100%', detail: 'old one kept ready', tone: 'green' },
    ],
    caption: 'The same steps as in the Deployments module, for a text file.',
  },
})

const board = boardVisual({
  'watch-real-traffic': {
    title: 'What to keep an eye on',
    items: [
      { id: 'i0', name: 'Traces', detail: 'every step of one answer', tone: 'blue', holds: 'T' },
      { id: 'i1', name: 'Thumbs down', detail: 'and what was asked', tone: 'rose', holds: '-' },
      { id: 'i2', name: '“I can’t find that”', detail: 'rising? a page is missing', tone: 'orange', holds: '0' },
      { id: 'i3', name: 'Cost and time', detail: 'per customer, per feature', tone: 'violet', holds: '$' },
    ],
    caption: 'Traces hold what people typed, so treat them as personal data.',
  },
})

const flow = cacheFlowVisual({
  'turn-complaints-into-tests': {
    title: 'A loop that gets better',
    nodes: [
      { id: 'c', name: 'Bad answer', sub: 'someone reports it', tone: 'rose' },
      { id: 't', name: 'Eval set', sub: 'one more question', tone: 'blue' },
      { id: 'f', name: 'Fix', sub: 'prompt, search or tool', tone: 'orange' },
      { id: 's', name: 'Ship', sub: 'if everything passes', tone: 'green' },
    ],
    arrows: [
      { from: 'c', to: 't' },
      { from: 't', to: 'f' },
      { from: 'f', to: 's' },
      { from: 's', to: 'c', label: 'and again' },
    ],
    caption: 'You’d do the same with a bug: first a test that fails, then the fix.',
  },
})

export const aiAfterItShips: TechnicalTopic = {
  kind: 'technical',
  id: 'after-it-ships',
  title: 'After It Ships',
  summary: 'Careful rollouts, real traffic, and complaints as tests.',
  steps: [
    {
      id: 'roll-it-out-slowly',
      heading: 'Roll it out slowly',
      explanation:
        'A prompt is code: it belongs in **version control**, and it goes live the way a release does. First the eval, then a few customers, then everyone.\n\nKeep the old one ready, so going back takes a minute.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'watch-real-traffic',
      heading: 'Watch real traffic',
      explanation:
        'Real people ask things your list doesn’t have. For every answer, keep a **trace**: the question, the pages found, the tools called, the tokens, the time.\n\nWithout it you can’t explain one single bad answer.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'turn-complaints-into-tests',
      heading: 'Turn complaints into tests',
      explanation:
        'Every bad answer someone reports is a free test. Add it to the set, fix it, and it can’t quietly come back.\n\nAfter a few months this list is worth more than the prompt.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'ai-after-it-ships-q1',
      prompt: 'Where should prompts live?',
      options: [
        'In the database, edited live',
        'In a chat message',
        'Only in the provider’s dashboard',
        'In version control, with the code',
      ],
      answer: 'In version control, with the code',
      explanation: 'Then you can review, test and roll back.',
      stepId: 'roll-it-out-slowly',
    },
    {
      id: 'ai-after-it-ships-q2',
      prompt: 'More and more answers say “I can’t find that”. What’s likely?',
      options: [
        'The model got lazy',
        'A document is missing or search got worse',
        'Too many users',
        'The temperature is too low',
      ],
      answer: 'A document is missing or search got worse',
      explanation: 'It’s a useful signal about your documents.',
      stepId: 'watch-real-traffic',
    },
    {
      id: 'ai-after-it-ships-q3',
      prompt: 'A customer reports a wrong answer. What do you do first?',
      options: ['Add it to the eval set', 'Switch models', 'Change the prompt until it’s right', 'Apologise and close it'],
      answer: 'Add it to the eval set',
      explanation: 'First a test that fails, then the fix.',
      stepId: 'turn-complaints-into-tests',
    },
    {
      id: 'ai-after-it-ships-q4',
      prompt: 'A new model version is out. Do you upgrade?',
      options: [
        'Yes, everyone, the day it ships',
        'Run your eval on both, compare quality, cost and speed, then release to a few with a way back',
        'Never: models only get worse',
        'Upgrade, then watch for complaints',
      ],
      answer: 'Run your eval on both, compare quality, cost and speed, then release to a few with a way back',
      explanation: 'Pin the model version you run, so an update can’t change behaviour behind your back, and look at what got worse, not only the score.',
      stepId: 'roll-it-out-slowly',
    },
    {
      id: 'ai-after-it-ships-q5',
      prompt: 'After launch, which signals tell you whether it works?',
      options: [
        'Only the eval score from before launch',
        'The number of tokens used',
        'Thumbs up and down, rephrased questions, handovers to a person, and the business result',
        'How long the prompt is',
      ],
      answer: 'Thumbs up and down, rephrased questions, handovers to a person, and the business result',
      explanation: 'Then put real failures back into the eval set, just as a bug becomes a unit test.',
      stepId: 'watch-real-traffic',
    },
  ],
}
