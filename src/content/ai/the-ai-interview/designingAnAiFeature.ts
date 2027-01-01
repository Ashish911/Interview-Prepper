import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 10 (an AI system design walkthrough), with Questions
 * from its Q55 and the walkthrough itself (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const timeline = timelineVisual({
  'clarify-and-define-good': {
    title: 'A support assistant, in 43 minutes',
    ends: ['0 min', '43 min'],
    events: [
      { id: 'clarify', at: 0.02, label: 'Clarify', detail: '5 min', tone: 'blue' },
      { id: 'good', at: 0.14, label: 'Define good', detail: '3 min: a test set', tone: 'orange' },
      { id: 'small', at: 0.22, label: 'Start small', detail: '5 min', tone: 'blue' },
      { id: 'draw', at: 0.36, label: 'Draw it', detail: '10 min', tone: 'blue' },
      { id: 'deep', at: 0.6, label: 'Go deep', detail: '10 min: your pick', tone: 'violet' },
      { id: 'fail', at: 0.85, label: 'Fail, then launch', detail: '7 + 3 min', tone: 'orange' },
    ],
    ranges: [{ id: 'ai', from: 0.12, to: 0.2, label: 'the AI step', tone: 'orange' }],
    caption: 'Your normal system design order, plus two AI steps: what “good” means, early, and a plan for wrong answers.',
  },
})

const flow = cacheFlowVisual({
  'start-small-and-draw-it': {
    title: 'The first version, drawn',
    nodes: [
      { id: 'browser', name: 'Browser', sub: 'signed in' },
      { id: 'api', name: 'Your API', sub: 'login, limits', holds: 'API', tone: 'blue' },
      { id: 'articles', name: 'Help articles', sub: 'search', tone: 'green' },
      { id: 'model', name: 'Model', sub: 'answers, streamed', tone: 'violet' },
      { id: 'orders', name: 'Orders', sub: 'a tool, later', tone: 'paper' },
    ],
    arrows: [
      { from: 'browser', to: 'api', label: 'question' },
      { from: 'api', to: 'articles', label: 'search' },
      { from: 'api', to: 'model', label: 'prompt + pages' },
      { from: 'api', to: 'orders', label: 'customer from session', later: true },
    ],
    caption: 'Help articles only at first, for support staff. The order lookup comes later, and your code adds the customer ID.',
  },
})

const board = boardVisual({
  'failure-and-launch': {
    title: 'What can go wrong, and the launch',
    items: [
      { id: 'down', name: 'Provider down', detail: 'Timeout, a second model or a plain message.', mark: 'PLAN', tone: 'rose' },
      { id: 'wrong', name: 'A wrong answer', detail: 'Hand over to a person when it isn’t sure.', mark: 'PLAN', tone: 'rose' },
      { id: 'inject', name: 'Orders in a note', detail: 'Injected text inside an order note is data, not orders.', mark: 'PLAN', tone: 'rose' },
      { id: 'busy', name: 'A busy sale day', detail: 'Queues, limits per customer, a cache.', mark: 'PLAN', tone: 'orange' },
      { id: 'launch', name: 'Launch', detail: 'Staff first, then 5% of customers, with an off switch.', mark: 'GO', markTone: 'green', tone: 'green' },
    ],
    caption: 'Watch handovers and complaints as it grows.',
  },
})

export const aiDesigningAnAiFeature: TechnicalTopic = {
  kind: 'technical',
  id: 'designing-an-ai-feature',
  title: 'Designing an AI Feature',
  summary: 'A support assistant, designed aloud: clarify, define good, start small, plan for wrong answers.',
  card: 'start-small-and-draw-it',
  steps: [
    {
      id: 'clarify-and-define-good',
      heading: 'Clarify, then define good',
      explanation:
        '“Design a support assistant that answers customers from our help articles and can check an order.” Use your normal system design order, and add two AI steps: decide what **good** means early, and plan for **wrong answers**.\n\nClarify: who uses it, what happens today, which mistakes are unacceptable, how many questions a day. Then define good, for example: answers supported by an article, order details always right, a handover when it is unsure. Propose a **test set of 50 real questions**.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'start-small-and-draw-it',
      heading: 'Start small, then draw it',
      explanation:
        'Start with **help articles only**, no order lookup, used by **support staff** before customers. That alone lowers the risk a great deal.\n\nThen draw it: the browser calls your API, which checks login and limits; the API searches the articles and builds the prompt; the model answers and your API streams it back. Order lookup is a **tool**, and your code adds the customer ID from the session.',
      callout: { kind: 'key-idea', text: 'Then offer a choice for the deep part: search quality, safety or cost.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'failure-and-launch',
      heading: 'Failure, scale and launch',
      explanation:
        'Plan for the provider being down, a wrong answer, injected text inside an order note, and a busy sale day. Launch to staff first, then 5% of customers; watch handovers and complaints, and keep an off switch.\n\nWhat strong candidates say: “Order status should come from the database, word for word. I don’t want the model rewriting numbers.” “If search finds nothing relevant, we don’t call the model. We hand over.” “I’d compare this with better search on the help page. That might solve most of it.”',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-designing-an-ai-feature-q1',
      prompt: 'What does an AI design add to your usual system design order?',
      options: [
        'Picking the model first, then the vector database',
        'Deciding what “good” means early, and planning for wrong answers',
        'Fine-tuning before anything else',
        'Nothing: the model handles the hard parts',
      ],
      answer: 'Deciding what “good” means early, and planning for wrong answers',
      explanation: 'Everything else follows the order you already use: clarify, start small, draw it, go deep, failure and scale, launch.',
      stepId: 'clarify-and-define-good',
    },
    {
      id: 'ai-designing-an-ai-feature-q2',
      prompt: 'How do you propose to measure “good” for the support assistant?',
      options: [
        'Ask a few colleagues whether it feels right',
        'Count the tokens it uses',
        'A test set of about 50 real questions, with what a good answer must contain',
        'Wait for complaints after launch',
      ],
      answer: 'A test set of about 50 real questions, with what a good answer must contain',
      explanation: 'For example: supported by an article, order details always right, and a handover when it is unsure.',
      stepId: 'clarify-and-define-good',
    },
    {
      id: 'ai-designing-an-ai-feature-q3',
      prompt: 'What is a sensible first version?',
      options: [
        'Help articles only, no order lookup, used by support staff before customers',
        'Every feature at once, for every customer',
        'An agent that can refund orders',
        'A fine-tuned model on all past chats',
      ],
      answer: 'Help articles only, no order lookup, used by support staff before customers',
      explanation: 'Starting small with staff lowers the risk a great deal, and gives you real questions for the test set.',
      stepId: 'start-small-and-draw-it',
    },
    {
      id: 'ai-designing-an-ai-feature-q4',
      prompt: 'Where does the order lookup tool get the customer ID?',
      options: ['From the model’s tool call', 'From the customer’s message', 'From the signed-in session, added by your code', 'From the help article'],
      answer: 'From the signed-in session, added by your code',
      explanation: 'Never from the model, or one customer could ask for another’s orders.',
      stepId: 'start-small-and-draw-it',
    },
    {
      id: 'ai-designing-an-ai-feature-q5',
      prompt: 'Should the model write the order status in its own words?',
      options: [
        'Yes: it reads better',
        'No: order status comes from the database, word for word',
        'Only for large orders',
        'Yes, at temperature 0',
      ],
      answer: 'No: order status comes from the database, word for word',
      explanation: 'You don’t want a model rewriting numbers. Exact facts come from the system that owns them.',
      stepId: 'failure-and-launch',
    },
    {
      id: 'ai-designing-an-ai-feature-q6',
      prompt: 'How do you launch it?',
      options: [
        'To everyone at once, on a quiet day',
        'Staff first, then 5% of customers, watching handovers and complaints, with an off switch',
        'Only after fine-tuning',
        'To 5% of customers, with no way back',
      ],
      answer: 'Staff first, then 5% of customers, watching handovers and complaints, with an off switch',
      explanation: 'A careful rollout, as for any risky release, and a way to turn it off at once.',
      stepId: 'failure-and-launch',
    },
  ],
}
