import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 4 (RAG), and docs/Design's AI Section, whose Steps and
 * Questions it keeps; the masterclass adds the rest (ADR-0001). Nothing here
 * may contradict them; new facts go back into the masterclass.
 */

const flow = cacheFlowVisual({
  'look-it-up-first': {
    title: 'One question',
    nodes: [
      { id: 'u', name: 'User', sub: 'how long for a refund?', tone: 'violet' },
      { id: 's', name: 'Search', sub: 'your documents', tone: 'blue' },
      { id: 'p', name: 'Prompt', sub: 'question + 3 pages', tone: 'orange' },
      { id: 'm', name: 'Model', sub: 'answers from those', tone: 'green' },
    ],
    arrows: [{ from: 'u', to: 's' }, { from: 's', to: 'p' }, { from: 'p', to: 'm' }],
    caption: 'Three boring steps, and most AI features in companies are built this way.',
  },
})

const timeline = timelineVisual({
  'getting-documents-in': {
    title: 'From upload to searchable',
    ends: ['upload', 'searchable'],
    events: [
      { id: 'e0', at: 0.04, label: 'upload', detail: 'original kept', tone: 'blue' },
      { id: 'e1', at: 0.27, label: 'extract', detail: 'PDF to text', tone: 'violet' },
      { id: 'e2', at: 0.5, label: 'split', detail: 'into chunks', tone: 'violet' },
      { id: 'e3', at: 0.73, label: 'embed', detail: 'one vector each', tone: 'orange' },
      { id: 'e4', at: 0.95, label: 'index', detail: 'with owner and rights', tone: 'green' },
    ],
    caption: 'Bad text in means bad answers out. Look at what your PDFs turn into.',
  },
})

const board = boardVisual({
  'prompt-rag-or-fine-tune': {
    title: 'What each one fixes',
    items: [
      { id: 'prompt', name: 'Prompting', detail: 'unclear instructions; minutes to change', tone: 'blue', holds: '1' },
      { id: 'rag', name: 'RAG', detail: 'missing or changing facts, with sources', tone: 'green', holds: '2' },
      { id: 'tune', name: 'Fine-tuning', detail: 'a steady style, format or narrow skill', tone: 'violet', holds: '3' },
      { id: 'none', name: 'No model', detail: 'a rule, a search box or a form', tone: 'orange', holds: '0' },
    ],
    caption: 'Cheapest first. Fine-tuning needs many good examples and a test set.',
  },
})

export const aiThePipeline: TechnicalTopic = {
  kind: 'technical',
  id: 'the-pipeline',
  title: 'The Pipeline',
  summary: 'Getting documents in, finding the right ones, and answering with a source.',
  steps: [
    {
      id: 'look-it-up-first',
      heading: 'Look it up first',
      explanation:
        'A model doesn’t know your refund policy. **Retrieval-augmented generation**, RAG, fixes that: search your own documents first, put what you find in the prompt, and ask for an answer from **that**.\n\nThe model stays the same. When a document changes, the next answer is right.',
      callout: { kind: 'key-idea', text: 'Don’t teach the model your facts. Hand them over with the question.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'getting-documents-in',
      heading: 'Getting documents in',
      explanation:
        'Before anyone asks anything, each document goes through a small pipeline: take the text out, cut it into chunks, embed them, and store them **with their owner and rights**.\n\nIt runs in the background, after an upload.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'answer-with-a-source',
      heading: 'Answer with a source',
      explanation:
        'Tell the model three things: answer **only** from these pages, **name the page** you used, and say so when **it isn’t in there**.\n\nThe link is for the user, and for you: it shows whether search found the right page.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `Answer the question using only the pages below.
Name the page you used, like [refund-policy].
If the pages don't contain the answer, say:
"I can't find that in our documents."

<pages>
[refund-policy] Refunds are paid within 14 days...
[delivery] Orders leave our warehouse within...
</pages>

Question: How long do refunds take?`,
      },
    },
    {
      id: 'prompt-rag-or-fine-tune',
      heading: 'Prompt, RAG or fine-tuning',
      explanation:
        'Try them in order of cost: a better **prompt** first, then **RAG** if knowledge is missing, then **fine-tuning** if the behaviour is still wrong.\n\nFine-tuning is a poor way to add facts. It is hard to update, can’t show where an answer came from, and can’t respect who may see what. And ask whether you need a model at all: a rule, a search box or a form is cheaper and easier to test.',
      callout: { kind: 'watch-out', text: '“We’d fine-tune it on our documents so it knows them” is the common trap.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-the-pipeline-q1',
      prompt: 'Your refund policy changes. What do you do in a RAG system?',
      options: ['Write a new prompt', 'Raise top-p', 'Train the model again', 'Index the new page again'],
      answer: 'Index the new page again',
      explanation: 'The facts live in your documents, not in the model.',
      stepId: 'look-it-up-first',
    },
    {
      id: 'ai-the-pipeline-q2',
      prompt: 'What has to be stored with every chunk?',
      options: [
        'Whose it is and who may see it',
        'The user’s last question',
        'The temperature',
        'The answer to likely questions',
      ],
      answer: 'Whose it is and who may see it',
      explanation: 'Otherwise you can’t filter on it when you search.',
      stepId: 'getting-documents-in',
    },
    {
      id: 'ai-the-pipeline-q3',
      prompt: 'Why tell the model it may say “I can’t find that”?',
      options: [
        'Otherwise it makes up an answer from pages that don’t fit',
        'It makes search faster',
        'It’s required by law',
        'It’s cheaper',
      ],
      answer: 'Otherwise it makes up an answer from pages that don’t fit',
      explanation: 'By default it will always write something.',
      stepId: 'answer-with-a-source',
    },
    {
      id: 'ai-the-pipeline-q4',
      prompt: 'Search finds nothing relevant to the question. What should happen?',
      options: [
        'Call the model anyway, with no pages',
        'Call a bigger model',
        'Don’t call the model: say it isn’t there, or hand over to a person',
        'Search again until something comes back',
      ],
      answer: 'Don’t call the model: say it isn’t there, or hand over to a person',
      explanation: 'Without the right page the model can only guess. If search finds nothing relevant, hand over instead.',
      stepId: 'answer-with-a-source',
    },
    {
      id: 'ai-the-pipeline-q5',
      prompt: '“We’ll fine-tune the model on our documents so it knows them.” What is wrong with that?',
      options: [
        'Nothing: it’s the best way to add facts',
        'Fine-tuning is a poor way to add facts: hard to update, no sources, and no way to respect who may see what',
        'Fine-tuning only works on images',
        'It makes the model slower',
      ],
      answer: 'Fine-tuning is a poor way to add facts: hard to update, no sources, and no way to respect who may see what',
      explanation: 'RAG is for facts that change or need sources. Fine-tuning is for a steady style, format or narrow skill.',
      stepId: 'prompt-rag-or-fine-tune',
    },
    {
      id: 'ai-the-pipeline-q6',
      prompt: 'In what order do you try the three?',
      options: [
        'Fine-tuning, then RAG, then a better prompt',
        'Prompt first, then RAG, then fine-tuning',
        'RAG, then fine-tuning, then the prompt',
        'All three at once',
      ],
      answer: 'Prompt first, then RAG, then fine-tuning',
      explanation: 'In order of cost: a better prompt for unclear instructions, RAG when knowledge is missing, fine-tuning if behaviour is still wrong. And ask whether you need a model at all.',
      stepId: 'prompt-rag-or-fine-tune',
    },
  ],
}
