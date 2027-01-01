import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 6 (evaluation), and docs/Design's AI Section, whose
 * Steps and Questions it keeps; the masterclass adds the rest (ADR-0001).
 * Nothing here may contradict them; new facts go back into the masterclass.
 */

const board = boardVisual({
  'twenty-questions-beat-a-good-feeling': {
    title: 'What’s in a good set',
    items: [
      { id: 'i0', name: 'Real questions', detail: 'from logs, not made up at a desk', tone: 'blue', holds: '?' },
      { id: 'i1', name: 'The hard ones', detail: 'that went wrong before', tone: 'rose', holds: '!' },
      { id: 'i2', name: 'Ones without an answer', detail: 'it should say so', tone: 'orange', holds: '0' },
      { id: 'i3', name: 'What counts as good', detail: 'written down for each', tone: 'green', holds: 'OK' },
    ],
    caption: 'Twenty good ones today are worth more than five hundred next quarter.',
  },
})

const compare = compareVisual({
  'three-ways-to-grade': {
    title: 'Grading 500 answers',
    sides: [{ name: 'With code', holds: '{ }', tone: 'green' }, { name: 'With a model', holds: 'AI', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'Good at', values: ['Facts, form, links', 'Tone, completeness, “does it answer this?”'] },
      { id: 'r1', label: 'Speed and cost', values: ['Free and instant', 'A bit of both'], win: 0 },
      { id: 'r2', label: 'Gives the same result', values: ['Always', 'Nearly always'], win: 0 },
      { id: 'r3', label: 'Needs', values: ['An exact rule', 'Clear rules and spot checks'] },
    ],
    caption: 'People come third: slow and dear, and the only ones who really know.',
  },
})

const bars = barsVisual({
  'did-it-break-anything': {
    title: 'Old and new prompt, 20 questions',
    bars: [
      { id: 'b0', name: 'Right before', value: 14, label: '14', tone: 'blue' },
      { id: 'b1', name: 'Fixed', value: 6, label: '+6', tone: 'green' },
      { id: 'b2', name: 'Broken', value: 3, label: '-3', tone: 'rose' },
      { id: 'b3', name: 'Right now', value: 17, label: '17', tone: 'blue' },
    ],
    caption: 'Seventeen is better than fourteen. It’s also three new complaints.',
  },
  'precision-and-recall': {
    title: 'Spotting viewing requests',
    bars: [
      { id: 'b0', name: 'Real requests', value: 100, label: '100', tone: 'blue' },
      { id: 'b1', name: 'Marked by the model', value: 90, label: '90', tone: 'violet' },
      { id: 'b3', name: 'Marked and right', value: 81, label: '81', tone: 'green' },
    ],
    caption: 'Precision: 81 of the 90 it marked. Recall: 81 of the 100 real ones.',
  },
})

export const aiATestSuiteForAnswers: TechnicalTopic = {
  kind: 'technical',
  id: 'a-test-suite-for-answers',
  title: 'A Test Suite for Answers',
  summary: 'Real questions, three ways to grade, and what a score hides.',
  steps: [
    {
      id: 'twenty-questions-beat-a-good-feeling',
      heading: 'Twenty questions beat a good feeling',
      explanation:
        'You change a prompt, try three questions, and it looks better. That’s how most bad changes get shipped.\n\nAn **eval** is a fixed list of real questions with what a good answer must contain. Run it on every change, like your unit tests.',
      callout: { kind: 'key-idea', text: 'No eval, no idea.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'three-ways-to-grade',
      heading: 'Three ways to grade',
      explanation:
        'Use **code** where you can: is the number right, is it valid JSON, does the link exist. For tone and completeness, let a **second model** grade it with clear rules. And let **people** look at a sample.\n\nCheck the grading model against people now and then. It makes mistakes too.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'did-it-break-anything',
      heading: 'Did it break anything?',
      explanation:
        'The new prompt goes from 70% to 85%. Great. But it also got three questions wrong that **used to be right**, and maybe those matter most.\n\nSo don’t only compare the scores. Look at what changed, question by question.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'precision-and-recall',
      heading: 'Precision and recall',
      explanation:
        'For a classifier, such as spotting viewing requests, score two things. **Precision**: of the messages marked “book a viewing”, how many really were? **Recall**: of the real viewing requests, how many did it catch?\n\n100 people want a viewing. The model marks 90, and 81 are right: precision is 81 of 90, or 90%, and recall is 81 of 100, or 81%. Then ask which mistake costs more: a missed viewing loses a client, a wrong one costs an apology.',
      callout: { kind: 'watch-out', text: 'Accuracy alone can lie. If 1% of payments are fraud, always saying “not fraud” is 99% accurate.' },
      illustration: { kind: 'visual', visual: bars },
    },
  ],
  questions: [
    {
      id: 'ai-a-test-suite-for-answers-q1',
      prompt: 'Where do the best eval questions come from?',
      options: [
        'The model itself',
        'The marketing team',
        'The documentation',
        'Real questions, above all the ones that went wrong',
      ],
      answer: 'Real questions, above all the ones that went wrong',
      explanation: 'They show what people really ask.',
      stepId: 'twenty-questions-beat-a-good-feeling',
    },
    {
      id: 'ai-a-test-suite-for-answers-q2',
      prompt: 'How do you check that an amount in the answer is right?',
      options: ['By running it twice', 'By asking the user', 'With code', 'With a second model'],
      answer: 'With code',
      explanation: 'An exact rule is free and never has a bad day.',
      stepId: 'three-ways-to-grade',
    },
    {
      id: 'ai-a-test-suite-for-answers-q3',
      prompt: 'The score rose from 70% to 85%. What else do you want to know?',
      options: [
        'How long the prompt is',
        'Which model graded it',
        'Which answers got worse',
        'How many tokens it used in training',
      ],
      answer: 'Which answers got worse',
      explanation: 'An average hides what broke.',
      stepId: 'did-it-break-anything',
    },
    {
      id: 'ai-a-test-suite-for-answers-q4',
      prompt: '100 people really want a viewing. The model marks 90 messages as viewing requests, and 81 of them are. What are precision and recall?',
      options: [
        'Precision 81%, recall 90%',
        'Both 90%',
        'Precision 90%, recall 81%',
        'Both 81%',
      ],
      answer: 'Precision 90%, recall 81%',
      explanation: 'Precision is 81 of the 90 it marked. Recall is 81 of the 100 real ones. Then ask which mistake costs more.',
      stepId: 'precision-and-recall',
    },
    {
      id: 'ai-a-test-suite-for-answers-q5',
      prompt: 'A fraud model is 99% accurate, and 1% of payments are fraud. Is it good?',
      options: [
        'Yes: 99% is excellent',
        'Maybe not: a model that always says “not fraud” is also 99% accurate',
        'Yes: accuracy is what matters',
        'No model can reach 99%',
      ],
      answer: 'Maybe not: a model that always says “not fraud” is also 99% accurate',
      explanation: 'When one class is rare, accuracy hides everything. Ask for precision and recall.',
      stepId: 'precision-and-recall',
    },
  ],
}
