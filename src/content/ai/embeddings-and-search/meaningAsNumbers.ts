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

const flow = cacheFlowVisual({
  'a-place-on-a-map': {
    title: 'From text to numbers',
    nodes: [
      { id: 't', name: '“money back”', sub: 'your text', tone: 'violet' },
      { id: 'e', name: 'Embedding model', sub: 'not a chat model', tone: 'blue' },
      { id: 'v', name: '[0.12, -0.48, …]', sub: 'hundreds of numbers', tone: 'orange' },
      { id: 'n', name: 'Nearest texts', sub: 'refund policy', tone: 'green' },
    ],
    arrows: [{ from: 't', to: 'e' }, { from: 'e', to: 'v' }, { from: 'v', to: 'n', label: 'compare' }],
    caption: 'Use the same embedding model for documents and questions. Two models, two different maps.',
  },
})

const compare = compareVisual({
  'cut-documents-into-chunks': {
    title: 'Size of a chunk',
    sides: [
      { name: 'A few hundred tokens', holds: 'OK', tone: 'green' },
      { name: 'Whole document', holds: 'BIG', tone: 'orange' },
    ],
    rows: [
      { id: 'r0', label: 'The vector means', values: ['One subject', 'A bit of everything'], win: 0 },
      { id: 'r1', label: 'What you send along', values: ['One paragraph', '40 pages'], win: 0 },
      { id: 'r2', label: 'Too small?', values: ['A sentence without its subject', '-'] },
    ],
    caption: 'Split on headings and paragraphs where you can, and keep the title with every chunk.',
  },
})

export const aiMeaningAsNumbers: TechnicalTopic = {
  kind: 'technical',
  id: 'meaning-as-numbers',
  title: 'Meaning as Numbers',
  summary: 'What an embedding is, how to compare two, and how to cut up documents.',
  steps: [
    {
      id: 'a-place-on-a-map',
      heading: 'A place on a map',
      explanation:
        'An **embedding model** turns a piece of text into a long list of numbers, a **vector**. Texts that mean about the same get lists that lie close together.\n\n“I want my money back” ends up next to “refund policy”, without one word in common.',
      callout: { kind: 'key-idea', text: 'Near on the map means alike in meaning.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'how-close-is-close',
      heading: 'How close is close?',
      explanation:
        '**Cosine similarity** compares the direction of two vectors. 1 means the same direction, 0 means nothing in common.\n\nIt’s a loop you can write in an interview.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `static double cosine(double[] a, double[] b) {
    double dot = 0, lenA = 0, lenB = 0;
    for (int i = 0; i < a.length; i++) {
        dot  += a[i] * b[i];
        lenA += a[i] * a[i];
        lenB += b[i] * b[i];
    }
    return dot / (Math.sqrt(lenA) * Math.sqrt(lenB));
}`,
      },
    },
    {
      id: 'cut-documents-into-chunks',
      heading: 'Cut documents into chunks',
      explanation:
        'A 40-page manual as one vector is a blur of everything in it. So you split it into **chunks**, usually a few hundred tokens, and embed each one.\n\nLet them **overlap** a little, so a sentence on the border isn’t cut in half.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-meaning-as-numbers-q1',
      prompt: 'Why does “money back” find “refund policy”?',
      options: ['Someone typed in synonyms', 'Their vectors are close together', 'It searches the web', 'They share a word'],
      answer: 'Their vectors are close together',
      explanation: 'The embedding model puts texts with similar meaning close together.',
      stepId: 'a-place-on-a-map',
    },
    {
      id: 'ai-meaning-as-numbers-q2',
      prompt: 'You switch to a new embedding model. What now?',
      options: ['Only embed new documents', 'Lower the temperature', 'Embed all documents again', 'Nothing'],
      answer: 'Embed all documents again',
      explanation: 'Vectors from two models can’t be compared.',
      stepId: 'a-place-on-a-map',
    },
    {
      id: 'ai-meaning-as-numbers-q3',
      prompt: 'Cosine similarity of 1 means?',
      options: [
        'The two vectors point the same way',
        'They have nothing in common',
        'The texts are identical',
        'The first is longer',
      ],
      answer: 'The two vectors point the same way',
      explanation: 'It compares direction, so 1 is as alike as it gets.',
      stepId: 'how-close-is-close',
    },
    {
      id: 'ai-meaning-as-numbers-q4',
      prompt: 'Why let chunks overlap?',
      options: [
        'The API requires it',
        'To make search faster',
        'So a sentence on a border isn’t cut in half',
        'To save storage',
      ],
      answer: 'So a sentence on a border isn’t cut in half',
      explanation: 'Overlap costs a little storage and keeps sentences whole.',
      stepId: 'cut-documents-into-chunks',
    },
    {
      id: 'ai-meaning-as-numbers-q5',
      prompt: 'How do you start splitting a long manual into chunks?',
      options: [
        'Exactly 1,000 characters each, wherever that falls',
        'One chunk per document',
        'Follow its structure first, headings and sections, then limit the size',
        'One chunk per sentence',
      ],
      answer: 'Follow its structure first, headings and sections, then limit the size',
      explanation: 'Follow the structure, then limit the size with a small overlap, and keep the title with each piece. Test it: the best size depends on the documents.',
      stepId: 'cut-documents-into-chunks',
    },
  ],
}
