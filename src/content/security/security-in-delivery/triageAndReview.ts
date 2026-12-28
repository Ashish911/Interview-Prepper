import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 14 (when a scanner reports 200 problems, reviewing
 * code for security, and write abuse stories) and its practice question Q59
 * (ADR-0001). Nothing here may contradict it; new facts go back into the
 * masterclass.
 */

const stack = stackVisual({
  'two-hundred-problems': {
    title: 'Sort 200 findings by asking',
    layers: [
      { id: 'reach', name: 'What could it reach?', note: 'from there, if exploited', tone: 'green', size: 1 },
      { id: 'use', name: 'Do we use the code?', note: 'the vulnerable part, really', tone: 'violet', size: 0.8 },
      { id: 'exposed', name: 'Is it on the internet?', note: 'is our affected system reachable', tone: 'orange', size: 0.6 },
      { id: 'exploited', name: 'Exploited right now?', note: 'in the real world', tone: 'rose', size: 0.4, focus: true },
    ],
    caption: 'Then set deadlines: 48 hours for an exploited, internet-facing bug, 30 days for a high one.',
  },
})

const board = boardVisual({
  'reviewing-code': {
    title: 'In a pull request, look for',
    items: [
      { id: 'endpoint', name: 'A new endpoint', detail: 'login, role and ownership checked?', tone: 'rose', holds: '1' },
      { id: 'input', name: 'Input reaching an interpreter', detail: 'SQL, a shell, a path, a URL or HTML?', tone: 'orange', holds: '2' },
      { id: 'fields', name: 'Fields listed explicitly', detail: 'in requests and responses?', tone: 'violet', holds: '3' },
      { id: 'limits', name: 'Limits', detail: 'on size, page length, time and rate?', tone: 'blue', holds: '4' },
      { id: 'errors', name: 'Errors', detail: 'do they leak, or carry on?', tone: 'green', holds: '5' },
    ],
    caption: 'Then races, secrets in logs, protections switched off, new dependencies, and a refusal test.',
  },
})

export const secTriageAndReview: TechnicalTopic = {
  kind: 'technical',
  id: 'triage-and-review',
  title: 'Triage and Review',
  summary: 'What to fix first, what to look for in a pull request, and abuse stories.',
  steps: [
    {
      id: 'two-hundred-problems',
      heading: 'When a scanner reports 200 problems',
      explanation:
        'Don’t start at the top of the list. Ask, in order: is it **being exploited** now? Is our affected system **reachable from the internet**? Do we **actually use** the vulnerable code? What could an attacker **reach** from there?\n\nThen set deadlines. If you accept a risk, write down who agreed and when to look again.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'reviewing-code',
      heading: 'Reviewing code for security',
      explanation:
        'Ten things to look for: checks on a new endpoint, input reaching an interpreter, explicit fields, limits, and what happens on an error.\n\nThen: could two requests at once break it? Is a secret or personal detail logged or returned? Was a protection switched off? Is a new dependency needed, maintained and correctly named? Is there a test for the person who should be refused?',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'abuse-stories',
      heading: 'Write abuse stories',
      explanation:
        'Next to “As a customer, I can view my order”, write “**As another customer, I can’t view it**”. Each abuse story becomes a test.\n\nIf you come from testing, this is a natural strength to talk about: you already think in terms of what shouldn’t happen.',
    },
  ],
  questions: [
    {
      id: 'sec-triage-and-review-q1',
      prompt: 'The scanner reports 200 vulnerabilities. What now?',
      options: [
        'Fix them from the top of the list',
        'Sort by what’s exploited, what’s exposed, whether you use the code, and what it could reach; set deadlines; record accepted risks with an owner and review date',
        'Ignore them until a pen test',
        'Turn the scanner off',
      ],
      answer: 'Sort by what’s exploited, what’s exposed, whether you use the code, and what it could reach; set deadlines; record accepted risks with an owner and review date',
      explanation: 'Severity alone doesn’t tell you what to fix first.',
      stepId: 'two-hundred-problems',
    },
    {
      id: 'sec-triage-and-review-q2',
      prompt: 'What deadline suits an exploited, internet-facing bug?',
      options: ['48 hours', '30 days', 'The next quarter', 'The next major release'],
      answer: '48 hours',
      explanation: 'A high one might get 30 days.',
      stepId: 'two-hundred-problems',
    },
    {
      id: 'sec-triage-and-review-q3',
      prompt: 'What is an abuse story?',
      options: [
        'A complaint from a user',
        'A story about a breach',
        'The opposite of a user story, such as “As another customer, I can’t view it”, which becomes a test',
        'A threat actor’s profile',
      ],
      answer: 'The opposite of a user story, such as “As another customer, I can’t view it”, which becomes a test',
      explanation: 'Each one is a refusal test.',
      stepId: 'abuse-stories',
    },
    {
      id: 'sec-triage-and-review-q4',
      prompt: 'A pull request adds an endpoint. What’s the first security question?',
      options: [
        'Is it well named?',
        'Does it check login, role and ownership?',
        'Is it fast?',
        'Is it documented?',
      ],
      answer: 'Does it check login, role and ownership?',
      explanation: 'The first item on the review checklist.',
      stepId: 'reviewing-code',
    },
    {
      id: 'sec-triage-and-review-q5',
      prompt: 'You accept a risk instead of fixing it. What do you record?',
      options: ['Nothing', 'Who agreed, and when to look again', 'Only the CVE number', 'The scanner’s name'],
      answer: 'Who agreed, and when to look again',
      explanation: 'An accepted risk needs an owner and a review date.',
      stepId: 'two-hundred-problems',
    },
  ],
}
