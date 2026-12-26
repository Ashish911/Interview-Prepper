import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 4 (embeddings and search), and docs/Design's AI
 * Section, whose Steps and Questions it keeps; the masterclass adds the rest
 * (ADR-0001). Nothing here may contradict them; new facts go back into the
 * masterclass.
 */

const compare = compareVisual({
  'an-index-for-vectors': {
    title: 'Finding the nearest',
    sides: [
      { name: 'Approximate index', holds: 'FAST', tone: 'green' },
      { name: 'Compare with all', holds: 'ALL', tone: 'orange' },
    ],
    rows: [
      { id: 'r0', label: 'Looks at', values: ['A small part', 'Every vector'] },
      { id: 'r1', label: 'Finds', values: ['Nearly all the best', 'Always the best'], win: 1 },
      { id: 'r2', label: 'Ten million texts', values: ['Still fast', 'Too slow'], win: 0 },
      { id: 'r3', label: 'Use it when', values: ['There are many', 'There are few'] },
    ],
    caption: 'Start without an index. Add one when it gets slow.',
  },
  'words-still-matter': {
    title: 'Two ways to search',
    sides: [{ name: 'By meaning', holds: '~', tone: 'green' }, { name: 'By words', holds: 'ab', tone: 'orange' }],
    rows: [
      { id: 'r0', label: '“money back”', values: ['Finds refund policy', 'Finds nothing'], win: 0 },
      { id: 'r1', label: '“E-4012”', values: ['Something vaguely near', 'Exactly that page'], win: 1 },
      { id: 'r2', label: 'Typos', values: ['Mostly fine', 'Often a miss'], win: 0 },
      { id: 'r3', label: 'Together', values: ['Hybrid search', 'Hybrid search'] },
    ],
    caption: 'Neither wins on everything. Together they cover each other.',
  },
})

const flow = cacheFlowVisual({
  'rerank-the-short-list': {
    title: 'Two rounds',
    nodes: [
      { id: 'q', name: 'Question', sub: '', tone: 'violet' },
      { id: 's', name: 'Search', sub: '50 candidates', tone: 'blue' },
      { id: 'r', name: 'Reranker', sub: 'reads each pair', tone: 'orange' },
      { id: 'p', name: 'Prompt', sub: 'the best 5', tone: 'green' },
    ],
    arrows: [{ from: 'q', to: 's' }, { from: 's', to: 'r', label: '50' }, { from: 'r', to: 'p', label: '5' }],
    caption: 'Rough and fast first, careful and slow on what’s left.',
  },
})

export const aiFindingTheRightText: TechnicalTopic = {
  kind: 'technical',
  id: 'finding-the-right-text',
  title: 'Finding the Right Text',
  summary: 'Vector indexes, word search and reranking.',
  steps: [
    {
      id: 'an-index-for-vectors',
      heading: 'An index for vectors',
      explanation:
        'Comparing a question with ten thousand vectors is quick. With ten million it isn’t. An **approximate index** looks only in the promising corner and finds nearly all the best ones, much faster.\n\nIf you already run PostgreSQL, **pgvector** is often enough. OpenSearch and Pinecone do it too.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'words-still-matter',
      heading: 'Words still matter',
      explanation:
        'Search by meaning is weak at **exact** things: order numbers, error codes, product names. “E-4012” means nothing to it.\n\nSo good systems run **both**, by meaning and by words, and merge the two lists. That’s **hybrid search**.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'rerank-the-short-list',
      heading: 'Rerank the short list',
      explanation:
        'The first search is quick and rough. A **reranker** then reads the question and each candidate **together**, and puts the best on top.\n\nIt’s too slow for a million texts and just right for fifty.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'ai-finding-the-right-text-q1',
      prompt: 'What do you give up with an approximate index?',
      options: [
        'Now and then it misses one of the best matches',
        'The original text',
        'Privacy between customers',
        'The option to delete',
      ],
      answer: 'Now and then it misses one of the best matches',
      explanation: 'That’s the trade: a little accuracy for a lot of speed.',
      stepId: 'an-index-for-vectors',
    },
    {
      id: 'ai-finding-the-right-text-q2',
      prompt: 'Users search for error codes and get nonsense. What do you add?',
      options: ['A higher temperature', 'Word search next to vector search', 'Bigger chunks', 'A bigger model'],
      answer: 'Word search next to vector search',
      explanation: 'Exact strings are what word search is good at.',
      stepId: 'words-still-matter',
    },
    {
      id: 'ai-finding-the-right-text-q3',
      prompt: 'Why not rerank everything?',
      options: [
        'It only works in English',
        'It makes results worse',
        'It reads every pair, so it’s far too slow',
        'It needs training first',
      ],
      answer: 'It reads every pair, so it’s far too slow',
      explanation: 'So you use it on a short list only.',
      stepId: 'rerank-the-short-list',
    },
    {
      id: 'ai-finding-the-right-text-q4',
      prompt: 'Do you need a dedicated vector database to start?',
      options: [
        'Yes: PostgreSQL can’t store vectors',
        'Not at first: pgvector in PostgreSQL is enough for many products',
        'Yes, or you can’t rerank',
        'Only for hybrid search',
      ],
      answer: 'Not at first: pgvector in PostgreSQL is enough for many products',
      explanation: 'pgvector keeps access rules and vectors in one query. Move when size, speed or filtering becomes a measured problem.',
      stepId: 'an-index-for-vectors',
    },
    {
      id: 'ai-finding-the-right-text-q5',
      prompt: 'What is a good starting shape for search before the model?',
      options: [
        'Fetch 1 piece and send it',
        'Fetch about 20, keep about 5 after reranking',
        'Fetch 200 and send them all',
        'Rerank the whole index',
      ],
      answer: 'Fetch about 20, keep about 5 after reranking',
      explanation: 'Too few and the answer is missing; too many and it is slow and easy to miss the point. Fetch a short list fast, then rerank it carefully.',
      stepId: 'rerank-the-short-list',
    },
  ],
}
