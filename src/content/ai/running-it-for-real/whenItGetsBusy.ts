import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 7 (running it in production), and docs/Design's AI
 * Section, whose Steps and Questions it keeps; the masterclass adds the rest
 * (ADR-0001). Nothing here may contradict them; new facts go back into the
 * masterclass.
 */

const flow = cacheFlowVisual({
  'one-door-to-every-model': {
    title: 'A model gateway',
    nodes: [
      { id: 'a', name: 'Your app', sub: '', tone: 'blue' },
      { id: 'g', name: 'Gateway', sub: 'limits, retries, fallback', tone: 'orange' },
      { id: 'p', name: 'Provider A', sub: '', tone: 'violet' },
      { id: 'q', name: 'Provider B', sub: 'if A is down', tone: 'violet' },
    ],
    arrows: [{ from: 'a', to: 'g' }, { from: 'g', to: 'p' }, { from: 'g', to: 'q' }],
    caption: 'The same idea as an API gateway, with tokens instead of requests.',
  },
})

const board = boardVisual({
  'too-many-requests': {
    title: 'What to do with a 429',
    items: [
      { id: 'i0', name: 'Back off', detail: 'longer each time, plus a random bit', tone: 'blue', holds: '1' },
      { id: 'i1', name: 'Queue', detail: 'reports and summaries can wait', tone: 'violet', holds: '2' },
      { id: 'i2', name: 'Switch', detail: 'to a second model', tone: 'orange', holds: '3' },
      { id: 'i3', name: 'Say so', detail: '“busy, answers are slower now”', tone: 'rose', holds: '4' },
    ],
    caption: 'Long answers hold connections open, so also watch how many you have at once.',
  },
})

const compare = compareVisual({
  'a-budget-for-everyone': {
    title: 'What do you limit?',
    sides: [{ name: 'Tokens', holds: 'TK', tone: 'green' }, { name: 'Requests', holds: 'RQ', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'A one-line question', values: ['Counts for little', 'Counts as 1'] },
      { id: 'r1', label: 'A 200-page upload', values: ['Counts for a lot', 'Counts as 1'] },
      { id: 'r2', label: 'Matches the bill', values: ['Yes', 'No'], win: 0 },
      { id: 'r3', label: 'Also useful', values: ['Per minute and per month', 'Against floods'] },
    ],
    caption: 'Next: put it all together in the “Serving an AI App” interview.',
  },
})

export const aiWhenItGetsBusy: TechnicalTopic = {
  kind: 'technical',
  id: 'when-it-gets-busy',
  title: 'When It Gets Busy',
  summary: 'One gateway, too many requests, and a budget per customer.',
  steps: [
    {
      id: 'one-door-to-every-model',
      heading: 'One door to every model',
      explanation:
        'Put a **gateway** between your app and the models. It knows the keys, counts tokens, tries again, and switches to another model when one is down.\n\nYour app asks for “an answer”. It doesn’t need to know who gave it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'too-many-requests',
      heading: 'Too many requests',
      explanation:
        'At peak the provider answers **429**: over your limit. Trying again at once makes it worse.\n\nWait a little longer each time, with some randomness. Queue what can wait, send some to another model, and tell people honestly when it’s slow.',
      callout: { kind: 'watch-out', text: 'A second provider only helps if you test it before you need it. Prompts don’t always carry over.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'a-budget-for-everyone',
      heading: 'A budget for everyone',
      explanation:
        'One customer with a script can use up your whole month. So count **tokens per customer**, not only requests, and set a limit per minute and per month.\n\nShow people what they’ve used before they hit the wall.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-when-it-gets-busy-q1',
      prompt: 'Why put a gateway between your app and the models?',
      options: [
        'It makes answers smarter',
        'Providers require it',
        'It replaces the database',
        'Limits, retries and switching models live in one place',
      ],
      answer: 'Limits, retries and switching models live in one place',
      explanation: 'Your app stays simple, and you can change models without touching it.',
      stepId: 'one-door-to-every-model',
    },
    {
      id: 'ai-when-it-gets-busy-q2',
      prompt: 'The provider returns 429. What’s the worst reaction?',
      options: [
        'Queue what can wait',
        'Tell users it’s slower now',
        'Use another model for a while',
        'Try again at once, over and over',
      ],
      answer: 'Try again at once, over and over',
      explanation: 'You add load exactly when there’s too much.',
      stepId: 'too-many-requests',
    },
    {
      id: 'ai-when-it-gets-busy-q3',
      prompt: 'Why limit tokens and not only requests?',
      options: [
        'Requests can’t be counted',
        'One request can be tiny or 200 pages',
        'Tokens are easier to count',
        'Users prefer it',
      ],
      answer: 'One request can be tiny or 200 pages',
      explanation: 'Tokens follow the cost, requests don’t.',
      stepId: 'a-budget-for-everyone',
    },
    {
      id: 'ai-when-it-gets-busy-q4',
      prompt: 'The provider is down. What should the user see?',
      options: [
        'A spinner until it’s back',
        'A fast, honest message or a simpler feature, such as normal search',
        'An empty answer',
        'Another customer’s cached answer',
      ],
      answer: 'A fast, honest message or a simpler feature, such as normal search',
      explanation: 'Behind it: a timeout, limited retries with backoff, and a second model if it’s worth it.',
      stepId: 'one-door-to-every-model',
    },
    {
      id: 'ai-when-it-gets-busy-q5',
      prompt: 'One customer uses most of your rate limit. Besides a token budget, what helps?',
      options: [
        'Raise everyone’s limit',
        'Queue fairly, and keep live traffic apart from background jobs',
        'Turn off streaming',
        'Retry their requests at once',
      ],
      answer: 'Queue fairly, and keep live traffic apart from background jobs',
      explanation: 'Limit tokens per customer, not only requests, share the limit fairly, and show customers their usage.',
      stepId: 'a-budget-for-everyone',
    },
  ],
}
