import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 11 (AI security: prompt injection, the dangerous
 * combination, controls that work, and the OWASP list for AI applications)
 * and its practice questions Q50 and Q51 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'no-separation': {
    title: 'Two kinds of injection',
    sides: [
      { name: 'SQL injection', holds: 'SQL', tone: 'green' },
      { name: 'Prompt injection', holds: 'AI', tone: 'orange' },
    ],
    rows: [
      { id: 'sep', label: 'Code and data apart', values: ['Parameters', 'No such separation'], win: 0 },
      { id: 'fix', label: 'A complete fix', values: ['Yes', 'No'], win: 0 },
      { id: 'filters', label: 'Filters and wording', values: ['Not needed', 'Lower the risk only'] },
      { id: 'plan', label: 'So you', values: ['Use parameters', 'Limit what it can do'] },
    ],
    caption: 'Design the system so that a fooled model can’t do much harm.',
  },
})

const board = boardVisual({
  'the-dangerous-combination': {
    title: 'The dangerous combination',
    items: [
      { id: 'private', name: 'Private data', detail: 'it can read things that matter', tone: 'blue', holds: '1' },
      { id: 'untrusted', name: 'Content strangers write', detail: 'web pages, emails, PDFs, reviews', tone: 'orange', holds: '2' },
      { id: 'out', name: 'A way to send data out', detail: 'email, a web request, an image link', tone: 'rose', holds: '3' },
    ],
    caption: 'Remove any one of them and that route closes.',
  },
  'controls-that-work': {
    title: 'Controls that work',
    items: [
      { id: 'user', name: 'Act as the user', detail: 'the user’s permissions, never an admin key', tone: 'blue' },
      { id: 'ask', name: 'Ask a person', detail: 'before it pays, deletes or sends', tone: 'violet' },
      { id: 'output', name: 'Output is untrusted input', detail: 'escape it; never run it as SQL or shell', tone: 'rose' },
      { id: 'limits', name: 'Set limits', detail: 'steps, tokens and money', tone: 'orange' },
      { id: 'secrets', name: 'No secrets in prompts', detail: 'assume the system prompt leaks', tone: 'green' },
    ],
    caption: 'Also: filter search results by permission first, and treat MCP servers as dependencies.',
  },
  'the-owasp-ai-list': {
    title: 'OWASP for AI applications, 2026: top five',
    items: [
      { id: 'pi', name: 'Prompt injection', tone: 'rose', holds: '1' },
      { id: 'sid', name: 'Sensitive information disclosure', tone: 'orange', holds: '2' },
      { id: 'agency', name: 'Excessive agency', detail: 'the model can do too much', tone: 'violet', holds: '3' },
      { id: 'supply', name: 'Supply chain', tone: 'blue', holds: '4' },
      { id: 'poison', name: 'Data and model poisoning', tone: 'green', holds: '5' },
    ],
    caption: 'Then unbounded consumption, misinformation, hidden context, vectors, and output handling.',
  },
})

export const secAFooledModel: TechnicalTopic = {
  kind: 'technical',
  id: 'a-fooled-model',
  title: 'Designing for a Fooled Model',
  summary: 'Prompt injection can’t be fully stopped, so limit what it can reach.',
  steps: [
    {
      id: 'no-separation',
      heading: 'No separation',
      explanation:
        'Prompt injection is text that the model treats as an instruction when it should be plain data. It can be **direct**, typed in the chat, or **indirect**, hidden in a page, an email, a PDF or a product review the model reads.\n\nSQL injection has a real fix, because parameters keep code and data apart. Prompts have no such separation.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'the-dangerous-combination',
      heading: 'The dangerous combination',
      explanation:
        'Data theft becomes possible when one agent has all three: access to **private data**, exposure to content **strangers can write**, and **a way to send data out**.\n\nRemove any one of them and that route closes. This is the first thing to check when you review an agent design.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'security-in-the-code',
      heading: 'Security in the code, not the prompt',
      explanation:
        'The model chooses the tool and the order ID. **It never chooses the user**: that comes from the session. The tool checks the arguments’ shape, checks ownership, and returns only safe fields.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `// The model chooses the tool and the order ID. It never chooses the user.
async function getOrder(args: unknown, session: Session) {
  const { orderId } = GetOrderArgs.parse(args);              // check the shape
  const order = await orders.findForCustomer(orderId, session.customerId);
  if (!order) throw new NotFoundError();
  return toPublicOrder(order);                               // only safe fields
}`,
      },
    },
    {
      id: 'controls-that-work',
      heading: 'Controls that work',
      explanation:
        'Tools act with the logged-in user’s permissions. A person approves anything that costs money, deletes data or sends a message. The model’s output is untrusted input: escape it, never run it.\n\nSet limits on steps, tokens and money, keep secrets out of prompts, filter search results by permission before the model sees them, and treat MCP servers and plugins as dependencies.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'the-owasp-ai-list',
      heading: 'The OWASP list for AI applications',
      explanation:
        'The 2026 list starts with prompt injection, sensitive information disclosure and **excessive agency**: the model can do too much. Its leaders give the same advice as this Topic.\n\nThere is a separate OWASP list for agents.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-a-fooled-model-q1',
      prompt: 'How is prompt injection different from SQL injection?',
      options: [
        'It isn’t: parameters fix both',
        'SQL has parameters that separate code from data; prompts have no such separation, so you can’t fix it completely',
        'Prompt injection only affects images',
        'SQL injection can’t be fixed either',
      ],
      answer: 'SQL has parameters that separate code from data; prompts have no such separation, so you can’t fix it completely',
      explanation: 'Limit what a fooled model can reach and do.',
      stepId: 'no-separation',
    },
    {
      id: 'sec-a-fooled-model-q2',
      prompt: 'An AI support agent can look up orders. How do you secure it?',
      options: [
        'Tell it in the prompt to only show the user’s orders',
        'Take the user from the session, never the model; check ownership in the tool; return safe fields; ask before refunds; set limits and logs',
        'Give it an admin key so it never fails',
        'Hide the system prompt',
      ],
      answer: 'Take the user from the session, never the model; check ownership in the tool; return safe fields; ask before refunds; set limits and logs',
      explanation: 'Security lives in the code, not in the prompt.',
      stepId: 'security-in-the-code',
    },
    {
      id: 'sec-a-fooled-model-q3',
      prompt: 'Which three things together make data theft possible for an agent?',
      options: [
        'A big model, long prompts and streaming',
        'Private data, content strangers can write, and a way to send data out',
        'Caching, retries and logs',
        'Images, PDFs and HTML',
      ],
      answer: 'Private data, content strangers can write, and a way to send data out',
      explanation: 'Remove any one and that route closes.',
      stepId: 'the-dangerous-combination',
    },
    {
      id: 'sec-a-fooled-model-q4',
      prompt: 'The model returns HTML for the chat window. How do you treat it?',
      options: [
        'Render it directly, the model is trusted',
        'As untrusted input: escape it before showing it as HTML',
        'Run it as a script to test it',
        'Store it as SQL',
      ],
      answer: 'As untrusted input: escape it before showing it as HTML',
      explanation: 'Improper output handling is on the OWASP list for AI applications.',
      stepId: 'controls-that-work',
    },
    {
      id: 'sec-a-fooled-model-q5',
      prompt: 'Search results feed a model’s answer. When do you filter them by the user’s permissions?',
      options: ['After the model answers', 'Before the model sees them', 'Never', 'Only for admins'],
      answer: 'Before the model sees them',
      explanation: 'Filter by permission before, not after.',
      stepId: 'controls-that-work',
    },
    {
      id: 'sec-a-fooled-model-q6',
      prompt: 'What is “excessive agency” on the OWASP list for AI applications?',
      options: [
        'The model is too slow',
        'The model can do too much',
        'Too many users',
        'Prompts that are too long',
      ],
      answer: 'The model can do too much',
      explanation: 'Fewer tools, the user’s rights, and a person’s approval for serious actions.',
      stepId: 'the-owasp-ai-list',
    },
  ],
}
