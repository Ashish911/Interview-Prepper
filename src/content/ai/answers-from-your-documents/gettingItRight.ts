import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 4 (RAG), and docs/Design's AI Section, whose Steps and
 * Questions it keeps; the masterclass adds the rest (ADR-0001). Nothing here
 * may contradict them; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'which-half-broke': {
    title: 'The answer is wrong',
    sides: [
      { name: 'Page was missing', holds: 'S', tone: 'green' },
      { name: 'Page was there', holds: 'M', tone: 'orange' },
    ],
    rows: [
      { id: 'r0', label: 'It’s a', values: ['Search problem', 'Model or prompt problem'] },
      {
        id: 'r1',
        label: 'Try',
        values: ['Hybrid search, other chunks, reranking', 'Clearer prompt, fewer pages, better model'],
      },
      { id: 'r2', label: 'Measure', values: ['Right page in the top 5?', 'Is each claim in the pages?'] },
    ],
    caption: 'Measure the two apart. One overall score hides which one is bad.',
  },
})

const board = boardVisual({
  'keep-it-fresh': {
    title: 'What has to stay in step',
    items: [
      { id: 'i0', name: 'Changed', detail: 'replace its chunks', tone: 'blue', holds: '~' },
      { id: 'i1', name: 'Deleted', detail: 'remove its chunks, also for privacy', tone: 'rose', holds: 'X' },
      { id: 'i2', name: 'Rights changed', detail: 'update them on the chunks', tone: 'violet', holds: 'R' },
      { id: 'i3', name: 'Two versions', detail: 'keep only the current one', tone: 'orange', holds: '2' },
    ],
    caption: 'Let the change to the document start the job. A nightly sync is always a day behind.',
  },
})

export const aiGettingItRight: TechnicalTopic = {
  kind: 'technical',
  id: 'getting-it-right',
  title: 'Getting It Right',
  summary: 'Customer data, finding the weak half, and keeping it fresh.',
  steps: [
    {
      id: 'only-this-customer-s-pages',
      heading: 'Only this customer’s pages',
      explanation:
        'In one index with everyone’s documents, the best match can belong to **another customer**. So the filter goes **inside the search**, not after it.\n\nIf you fetch first and filter later, you may be left with nothing, and one forgotten check leaks data.',
      callout: { kind: 'watch-out', text: 'A question in the prompt like “only use this customer’s data” is not a filter.' },
      illustration: {
        kind: 'code',
        language: 'sql',
        source: `SELECT title, body
FROM   chunks
WHERE  tenant_id = :tenant              -- always, on the server
AND    allowed_roles && :roles
ORDER  BY embedding <=> :question       -- nearest first
LIMIT  5;`,
      },
    },
    {
      id: 'which-half-broke',
      heading: 'Which half broke?',
      explanation:
        'A wrong answer has one of two causes. Either **search** didn’t find the right page, or the **model** had it and still got it wrong.\n\nLook at the pages that were in the prompt. That tells you which half to fix.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'keep-it-fresh',
      heading: 'Keep it fresh',
      explanation:
        'The index is a **copy** of your documents, and copies go stale. An old refund page still gets found, and still gets quoted.\n\nWhen a document changes, index it again. When it’s deleted, **delete its chunks too**.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-getting-it-right-q1',
      prompt: 'Where does the filter on customer belong?',
      options: ['In the browser', 'Inside the search query, on the server', 'In the prompt', 'In a check on the answer'],
      answer: 'Inside the search query, on the server',
      explanation: 'Then other customers’ pages can’t even be found.',
      stepId: 'only-this-customer-s-pages',
    },
    {
      id: 'ai-getting-it-right-q2',
      prompt: 'The right page was in the prompt, but the answer is wrong. What do you look at?',
      options: ['The prompt and the model', 'The size of the chunks', 'The vector index', 'The upload'],
      answer: 'The prompt and the model',
      explanation: 'Search did its job, so the other half is weak.',
      stepId: 'which-half-broke',
    },
    {
      id: 'ai-getting-it-right-q3',
      prompt: 'A customer deletes a document. What’s easy to forget?',
      options: ['Its file name', 'Its upload date', 'The user’s password', 'Its chunks in the index'],
      answer: 'Its chunks in the index',
      explanation: 'Otherwise its text keeps showing up in answers.',
      stepId: 'keep-it-fresh',
    },
    {
      id: 'ai-getting-it-right-q4',
      prompt: 'A RAG answer is wrong. In what order do you check?',
      options: [
        'The model, then the prompt, then search',
        'Is it in the documents, was it retrieved, did it survive reranking, did the model ignore it',
        'Temperature first, then the model',
        'Embed everything again, then look',
      ],
      answer: 'Is it in the documents, was it retrieved, did it survive reranking, did the model ignore it',
      explanation: 'Fix the first step that failed. Only change the prompt or the model once you know the right piece reached it.',
      stepId: 'which-half-broke',
    },
    {
      id: 'ai-getting-it-right-q5',
      prompt: 'You change the embedding model. How do you switch without downtime?',
      options: [
        'Mix old and new vectors in the one index',
        'Build a second index beside the first, compare them on your eval set, then switch reads',
        'Embed only new documents with the new model',
        'Switch at night and hope',
      ],
      answer: 'Build a second index beside the first, compare them on your eval set, then switch reads',
      explanation: 'Vectors from different models can’t be mixed. Write new documents to both, compare, switch reads, then remove the old index.',
      stepId: 'keep-it-fresh',
    },
  ],
}
