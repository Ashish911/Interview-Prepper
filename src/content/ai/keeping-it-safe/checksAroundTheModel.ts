import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 8 (security and safety), and docs/Design's AI Section,
 * whose Steps and Questions it keeps; the masterclass adds the rest
 * (ADR-0001). Nothing here may contradict them; new facts go back into the
 * masterclass.
 */

const flow = cacheFlowVisual({
  'before-and-after': {
    title: 'Two gates',
    nodes: [
      { id: 'i', name: 'Input check', sub: 'limits, abuse', tone: 'orange' },
      { id: 'm', name: 'Model', sub: '', tone: 'blue' },
      { id: 'o', name: 'Output check', sub: 'leaks, links, form', tone: 'orange' },
      { id: 'u', name: 'User', sub: '', tone: 'green' },
    ],
    arrows: [{ from: 'i', to: 'm' }, { from: 'm', to: 'o' }, { from: 'o', to: 'u' }],
    caption: 'If you stream the answer, check while it streams, or hold back the first sentence.',
  },
})

const board = boardVisual({
  'personal-data': {
    title: 'Before you send it',
    items: [
      { id: 'i0', name: 'Do I need it?', detail: 'leave it out if not', tone: 'green', holds: '?' },
      { id: 'i1', name: 'Can I mask it?', detail: 'names, card numbers, addresses', tone: 'blue', holds: '*' },
      { id: 'i2', name: 'Where does it go?', detail: 'country, contract, how long', tone: 'violet', holds: '@' },
      { id: 'i3', name: 'Who reads the logs?', detail: 'prompts hold the same data', tone: 'orange', holds: 'L' },
    ],
    caption: 'The same questions as for any other supplier.',
  },
})

export const aiChecksAroundTheModel: TechnicalTopic = {
  kind: 'technical',
  id: 'checks-around-the-model',
  title: 'Checks Around the Model',
  summary: 'What goes in, what comes out, and personal data.',
  steps: [
    {
      id: 'before-and-after',
      heading: 'Before and after',
      explanation:
        'Put a check on both sides. **Before**: is this abuse, is there personal data in it, is this customer over the limit? **After**: does it leak something, is the link real, is it in the right form?\n\nSmall and quick checks, in ordinary code where you can.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'its-answer-is-user-input',
      heading: 'Its answer is user input',
      explanation:
        'Text from a model is **input from outside**. Put it straight into HTML and you have cross-site scripting. Into SQL, and you have an injection.\n\nEverything you already do with form fields applies here.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `String city = model.ask("Which city is this about? " + mail);

// wrong: the model's text becomes part of the query
jdbc.query("SELECT * FROM shops WHERE city = '" + city + "'");

// right: it's a value, like any other input
jdbc.query("SELECT * FROM shops WHERE city = ?", city);`,
      },
    },
    {
      id: 'personal-data',
      heading: 'Personal data',
      explanation:
        'What you send to a model leaves your system. So send **less**: the order, not the whole customer.\n\nMask what it doesn’t need, know where it’s processed and how long it’s kept, and don’t put full prompts in logs everyone can read.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-checks-around-the-model-q1',
      prompt: 'Model text ends up in a web page. What do you do?',
      options: [
        'Shorten it',
        'Escape it, like any user input',
        'Nothing, it’s your own model',
        'Ask the model for safe HTML',
      ],
      answer: 'Escape it, like any user input',
      explanation: 'It can contain a script someone hid in a document.',
      stepId: 'its-answer-is-user-input',
    },
    {
      id: 'ai-checks-around-the-model-q2',
      prompt: 'What’s the simplest way to protect personal data here?',
      options: ['Don’t send what isn’t needed', 'Turn off streaming', 'Use a larger model', 'Encrypt the prompt'],
      answer: 'Don’t send what isn’t needed',
      explanation: 'What you don’t send can’t leak.',
      stepId: 'personal-data',
    },
    {
      id: 'ai-checks-around-the-model-q3',
      prompt: 'Why can full prompts in your logs be a problem?',
      options: [
        'They slow the model down',
        'They’re billed twice',
        'They change the answers',
        'They hold the personal data people typed',
      ],
      answer: 'They hold the personal data people typed',
      explanation: 'Logs need the same care as the database.',
      stepId: 'personal-data',
    },
    {
      id: 'ai-checks-around-the-model-q4',
      prompt: 'Model text goes into a page with links and images. Why check the links too?',
      options: [
        'They slow the page down',
        'They can send data out to someone else’s server',
        'Models can’t write links',
        'They break the schema',
      ],
      answer: 'They can send data out to someone else’s server',
      explanation: 'A link or image address can carry private data in it. Treat them like any other input from outside.',
      stepId: 'its-answer-is-user-input',
    },
    {
      id: 'ai-checks-around-the-model-q5',
      prompt: 'Your assistant may be asked about health, money or the law. What do you add?',
      options: [
        'A higher temperature',
        'Nothing special',
        'Limits on what it answers, sources, and an easy way to reach a person',
        'Longer answers',
      ],
      answer: 'Limits on what it answers, sources, and an easy way to reach a person',
      explanation: 'Where a wrong answer can hurt someone, narrow what it will answer, show where each answer came from, and make a human easy to reach.',
      stepId: 'before-and-after',
    },
  ],
}
