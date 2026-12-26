import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 2 and 7 (tokens, the context window, cost), and
 * docs/Design's AI Section, whose Steps and Questions it keeps; the
 * masterclass adds the rest (ADR-0001). Nothing here may contradict them; new
 * facts go back into the masterclass.
 */

const board = boardVisual({
  'text-becomes-tokens': {
    title: 'Rules of thumb for English',
    items: [
      { id: 'i0', name: '1 token', detail: 'about 4 characters', tone: 'blue', holds: '4' },
      { id: 'i1', name: '100 tokens', detail: 'about 75 words', tone: 'green', holds: '75' },
      { id: 'i2', name: '1 to 2 sentences', detail: 'about 30 tokens', tone: 'violet', holds: '30' },
      {
        id: 'i3',
        name: 'Code, other languages',
        detail: 'often more tokens for the same length',
        tone: 'orange',
        holds: '+',
      },
    ],
    caption: 'Good for an estimate. For a real count, use the tokenizer of the model you call.',
  },
})

const bars = barsVisual({
  'what-a-request-costs': {
    title: 'One question to a document assistant',
    bars: [
      { id: 'b0', name: 'Input', value: 4000, label: '4,000 tokens', tone: 'orange' },
      { id: 'b1', name: 'Output', value: 500, label: '500 tokens', tone: 'blue' },
    ],
    caption: 'The numbers used in the “Serving an AI App” interview. Prices change, so work with the current price list.',
  },
})

const compare = compareVisual({
  'the-part-that-never-changes-goes-first': {
    title: 'Order of a prompt',
    sides: [
      { name: 'Fixed part first', holds: 'OK', tone: 'green' },
      { name: 'Date and name first', holds: 'X', tone: 'orange' },
    ],
    rows: [
      { id: 'r0', label: 'Starts with', values: ['Instructions, tools', 'Today’s date, the user’s name'] },
      { id: 'r1', label: 'Next request', values: ['Same start', 'Different from the first line'] },
      { id: 'r2', label: 'Cached part', values: ['Nearly all of it', 'Nothing'], win: 0 },
      { id: 'r3', label: 'Cost of the input', values: ['Lower', 'Full price'], win: 0 },
    ],
    caption: 'One changing line at the top throws the whole cache away.',
  },
})

export const aiTokens: TechnicalTopic = {
  kind: 'technical',
  id: 'tokens',
  title: 'Tokens',
  summary: 'Text becomes tokens, and tokens decide speed, limits and price.',
  steps: [
    {
      id: 'text-becomes-tokens',
      heading: 'Text becomes tokens',
      explanation:
        'A language model never sees letters or words. A **tokenizer** first cuts the text into **tokens**: a common word is one token, a rare word is several.\n\nIn English, one token is about **4 characters**, or three quarters of a word. So 100 tokens is about 75 words.',
      callout: { kind: 'key-idea', text: 'Everything is measured in tokens: how long a prompt may be, how fast an answer comes, and what you pay.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'what-a-request-costs',
      heading: 'What a request costs',
      explanation:
        'You pay for **input tokens** (all you send) and **output tokens** (all it writes), and output usually costs more per token.\n\nIn a chat over documents the input is much the bigger pile: instructions, history and the pages you found.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'the-part-that-never-changes-goes-first',
      heading: 'The part that never changes goes first',
      explanation:
        'Many providers can **cache** the start of a prompt and charge less when the next request starts the same way.\n\nIt only works up to the first difference. So put the fixed instructions first and the user’s question last.',
      callout: { kind: 'watch-out', text: 'A timestamp in the first line of the instructions is the classic way to lose the cache without noticing.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-tokens-q1',
      prompt: 'Roughly how many tokens is a 750-word English page?',
      options: ['About 750', 'About 300', 'About 5,000', 'About 1,000'],
      answer: 'About 1,000',
      explanation: '100 tokens is about 75 words, so 750 words is about 1,000 tokens.',
      stepId: 'text-becomes-tokens',
    },
    {
      id: 'ai-tokens-q2',
      prompt: 'Why does a page of code often use more tokens than a page of prose?',
      options: [
        'Code is sent twice',
        'Spaces are counted double',
        'Models refuse to compress code',
        'Its short symbols are often a token each',
      ],
      answer: 'Its short symbols are often a token each',
      explanation: 'Brackets, operators and odd names split into many small tokens.',
      stepId: 'text-becomes-tokens',
    },
    {
      id: 'ai-tokens-q3',
      prompt: 'A chat over documents costs more than you planned. Where do you look first?',
      options: [
        'The input: history and fetched pages',
        'The number of users online',
        'The temperature',
        'The length of the answers',
      ],
      answer: 'The input: history and fetched pages',
      explanation: 'Input is usually many times bigger than output in this kind of app.',
      stepId: 'what-a-request-costs',
    },
    {
      id: 'ai-tokens-q4',
      prompt: 'What breaks prompt caching?',
      options: ['Something that changes near the start', 'A long answer', 'Too many users', 'A high temperature'],
      answer: 'Something that changes near the start',
      explanation: 'The cache matches from the first token up to the first difference.',
      stepId: 'the-part-that-never-changes-goes-first',
    },
    {
      id: 'ai-tokens-q5',
      prompt: 'At $3 per million input tokens and $15 per million output tokens, what does one request of 4,000 tokens in and 500 out cost?',
      options: [
        'About 20 cents',
        'About 2 cents',
        'About a tenth of a cent',
        'About $2',
      ],
      answer: 'About 2 cents',
      explanation: '4,000 × $3 per million is $0.012, and 500 × $15 per million is $0.0075: about 2 cents. At 10,000 requests a day that is about $195 a day. Say the method aloud, and that you would check the current price.',
      stepId: 'what-a-request-costs',
    },
  ],
}
