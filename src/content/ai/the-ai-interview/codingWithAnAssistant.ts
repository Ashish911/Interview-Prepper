import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 1 and 11 (the three kinds of AI interview, and coding
 * rounds where AI is allowed), with Questions from its Q57 and Q58 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'ask-first': {
    title: 'Three kinds of AI interview',
    items: [
      { id: 'build', name: 'Building with AI', detail: 'Questions on LLMs, RAG, agents, testing and cost. They score judgement.', holds: '1', tone: 'blue' },
      { id: 'code', name: 'Coding with AI allowed', detail: 'A realistic task with an assistant. They score how you plan, check and own it.', holds: '2', tone: 'orange' },
      { id: 'run', name: 'Interviewed by an AI', detail: 'Recorded answers, or a bot to talk or type to. They score clear structure.', holds: '3', tone: 'violet' },
    ],
    caption: 'Ask the recruiter which kind you have: the preparation is different for each.',
  },
})

const timeline = timelineVisual({
  'run-the-hour': {
    title: 'How to run the hour',
    ends: ['the problem', 'what’s missing'],
    events: [
      { id: 'clarify', at: 0.04, label: 'Clarify', detail: 'before the assistant', tone: 'blue' },
      { id: 'plan', at: 0.2, label: 'Plan, own types', detail: 'you write the design', tone: 'blue' },
      { id: 'small', at: 0.38, label: 'Small pieces', detail: 'one function at a time', tone: 'orange' },
      { id: 'read', at: 0.56, label: 'Read aloud', detail: 'every line, its cost', tone: 'orange' },
      { id: 'edges', at: 0.74, label: 'Test the edges', detail: 'empty, one, duplicates', tone: 'violet' },
      { id: 'finish', at: 0.94, label: 'Reject, finish', detail: 'errors, tests, next', tone: 'green' },
    ],
    caption: 'The assistant writes code quickly, so the interviewer watches how you think, and wants to see you in charge.',
  },
})

const compare = compareVisual({
  'mistakes-and-drill': {
    title: 'In charge, or along for the ride',
    sides: [{ name: 'In charge', holds: '✓', tone: 'green' }, { name: 'Along for the ride', holds: '✗', tone: 'rose' }],
    rows: [
      { id: 'goal', label: 'Shows off', values: ['Solving the task', 'Clever prompting'], win: 0 },
      { id: 'scope', label: 'Features', values: ['What was asked, done well', 'Racing to add more'], win: 0 },
      { id: 'review', label: 'Reviewing', values: ['Every line, aloud', 'Stopped once it worked'], win: 0 },
      { id: 'refuse', label: 'Suggestions refused', values: ['At least one, with why', 'None'], win: 0 },
    ],
    caption: 'Canva’s advice for candidates warns against the three habits on the right.',
  },
})

export const aiCodingWithAnAssistant: TechnicalTopic = {
  kind: 'technical',
  id: 'coding-with-an-assistant',
  title: 'Coding With an Assistant',
  summary: 'Which round you have, how to run the hour, and staying in charge.',
  card: 'run-the-hour',
  steps: [
    {
      id: 'ask-first',
      heading: 'Ask which round you have',
      explanation:
        'There are three kinds of AI interview, and the preparation differs, so ask the recruiter which you have. For a coding round, also ask: **“Is AI allowed in this round, and which tools?”** Using it secretly can cost you the offer.\n\nCanva expects backend, frontend and machine learning candidates to use tools such as Copilot, Cursor or Claude. Meta is reported to use a built-in assistant for selected roles, with outside tools not allowed, and Google a trial with Gemini for some junior and mid-level US roles. Many companies still ban AI in interviews.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'run-the-hour',
      heading: 'How to run the hour',
      explanation:
        '**Clarify before you open the assistant**: repeat the problem, ask about size and edge cases. **Say your plan and write the main types yourself**, so the assistant fills in your design. **Ask for small pieces**: one function at a time, with inputs, outputs and limits.\n\n**Read every line aloud**: “This sorts first, so it’s O(n log n). That’s fine for this size.” **Test the edges**: empty, one item, duplicates, very large. **Reject something**: “This works, but it adds a library we don’t need.” **Finish with what is missing**: error handling, tests, what you’d do next.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'mistakes-and-drill',
      heading: 'Mistakes, and a drill',
      explanation:
        'Canva warns against three habits: showing off prompting instead of solving the task, racing to add features, and handing over so much that you stop reviewing.\n\nThe drill: a small realistic task, such as a parking garage or a booking system, 45 minutes with an assistant, screen recorded. Then, without looking at the code: why this data structure, what breaks first at 100 times the load, and which suggestion you refused.',
      callout: { kind: 'key-idea', text: 'Keep doing DSA without AI. You can only judge a suggestion if you could have found the approach yourself.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-coding-with-an-assistant-q1',
      prompt: 'What do you ask the recruiter before a coding round?',
      options: [
        'Which model they like best',
        'Is AI allowed in this round, and which tools?',
        'Whether the interviewer can see your prompts',
        'Nothing: assume AI is allowed',
      ],
      answer: 'Is AI allowed in this round, and which tools?',
      explanation: 'Many companies still ban AI in interviews, and using it secretly can cost you the offer.',
      stepId: 'ask-first',
    },
    {
      id: 'ai-coding-with-an-assistant-q2',
      prompt: 'Which kind of AI interview scores how you plan, check and own the result?',
      options: ['Building with AI', 'Interviewed by an AI', 'Coding with AI allowed', 'None of them'],
      answer: 'Coding with AI allowed',
      explanation: 'Building with AI scores judgement about LLM systems; an AI interviewer scores clear, structured answers.',
      stepId: 'ask-first',
    },
    {
      id: 'ai-coding-with-an-assistant-q3',
      prompt: 'When do you open the assistant?',
      options: [
        'Straight away, to save time',
        'After repeating the problem, asking about size and edge cases, and saying your plan',
        'Only once the tests fail',
        'Never in an interview',
      ],
      answer: 'After repeating the problem, asking about size and edge cases, and saying your plan',
      explanation: 'Write the main types yourself too. Then the assistant fills in your design, not its own.',
      stepId: 'run-the-hour',
    },
    {
      id: 'ai-coding-with-an-assistant-q4',
      prompt: 'The assistant suggests code you don’t understand. What do you do?',
      options: [
        'Use it: it probably works',
        'Don’t use it yet: ask it to explain, check the docs, test the edges, or ask for something simpler',
        'Delete everything and start again',
        'Ask the interviewer to explain it',
      ],
      answer: 'Don’t use it yet: ask it to explain, check the docs, test the edges, or ask for something simpler',
      explanation: 'You own whatever you commit.',
      stepId: 'run-the-hour',
    },
    {
      id: 'ai-coding-with-an-assistant-q5',
      prompt: 'Which habit does Canva warn candidates against?',
      options: [
        'Asking for one function at a time',
        'Reading the code aloud',
        'Handing over so much that you stop reviewing',
        'Rejecting a suggestion',
      ],
      answer: 'Handing over so much that you stop reviewing',
      explanation: 'The other two: showing off prompting instead of solving the task, and racing to add features.',
      stepId: 'mistakes-and-drill',
    },
  ],
}
