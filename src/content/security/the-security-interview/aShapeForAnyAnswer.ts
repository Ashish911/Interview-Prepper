import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, the interview playbook (a shape for any security answer)
 * and the cheat sheet's five sentences to remember (ADR-0001). Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'five-parts': {
    title: 'A shape for any security answer',
    items: [
      { id: 'risk', name: 'What’s at risk?', detail: 'name the data or the action', tone: 'rose', holds: '1' },
      { id: 'how', name: 'How does the attack work?', detail: 'one sentence, with a concrete example', tone: 'orange', holds: '2' },
      { id: 'fix', name: 'What’s the main fix?', detail: 'specific to your stack', tone: 'blue', holds: '3' },
      { id: 'layer', name: 'What’s the second layer?', detail: 'you don’t rely on one thing', tone: 'violet', holds: '4' },
      { id: 'know', name: 'How would you know?', detail: 'the test or the alert', tone: 'green', holds: '5' },
    ],
    caption: 'Interviewers look for three things: you notice risks, know the standard fix, and can say why it works.',
  },
  'the-sql-answer': {
    title: '“How do you prevent SQL injection?”',
    items: [
      { id: 'risk', name: 'Risk', detail: 'reading or changing the whole database', tone: 'rose', holds: '1' },
      { id: 'how', name: 'How', detail: 'a quote ends the string and adds new SQL', tone: 'orange', holds: '2' },
      { id: 'fix', name: 'Fix', detail: 'parameterised queries; a fixed list for sort columns', tone: 'blue', holds: '3' },
      { id: 'layer', name: 'Second layer', detail: 'a database user with only the rights it needs', tone: 'violet', holds: '4' },
      { id: 'know', name: 'Know', detail: 'a Semgrep rule for string-built queries', tone: 'green', holds: '5' },
    ],
    caption: 'Five short parts, from the risk to the Semgrep rule.',
  },
  'five-sentences': {
    title: 'Five sentences to remember',
    items: [
      { id: 'client', name: 'Never trust the client.', tone: 'blue', holds: '1' },
      { id: 'apart', name: 'Keep code and data apart.', tone: 'violet', holds: '2' },
      { id: 'owner', name: 'Check ownership on every record.', tone: 'rose', holds: '3' },
      { id: 'least', name: 'Give everything the least power it needs.', tone: 'orange', holds: '4' },
      { id: 'notice', name: 'Assume it will fail, and make sure you’d notice.', tone: 'green', holds: '5' },
    ],
    caption: 'From the masterclass’s cheat sheet.',
  },
})

export const secAShapeForAnyAnswer: TechnicalTopic = {
  kind: 'technical',
  id: 'a-shape-for-any-security-answer',
  title: 'A Shape for Any Answer',
  summary: 'Five parts that turn any security question into a strong answer.',
  steps: [
    {
      id: 'five-parts',
      heading: 'Five parts',
      explanation:
        'Interviewers don’t expect you to be a security specialist. What they look for is that you notice risks, know the standard fix and can explain why it works.\n\nSo: **what’s at risk**, **how the attack works**, **the main fix**, **the second layer**, and **how you’d know**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'the-sql-answer',
      heading: 'An example',
      explanation:
        '“The risk is an attacker reading or changing the whole database. It happens when input is joined into the SQL text, so a quote can end the string and add new SQL. I use parameterised queries, so the values are sent separately. For sort columns, which can’t be parameters, I map the input to a fixed list.\n\nAs a second layer, the application’s database user has only the rights it needs. I’d add a Semgrep rule for string-built queries, so it can’t creep back in.”',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'five-sentences',
      heading: 'Five sentences to remember',
      explanation:
        'Never trust the client. Keep code and data apart. Check ownership on every record. Give everything the least power it needs. Assume it will fail, and make sure you’d notice.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-a-shape-for-any-security-answer-q1',
      prompt: 'What are the five parts of a strong security answer?',
      options: [
        'Tool, vendor, price, licence, support',
        'What’s at risk, how the attack works, the main fix, the second layer, how you’d know',
        'History, theory, maths, code, tests',
        'Problem, blame, fix, apology, follow-up',
      ],
      answer: 'What’s at risk, how the attack works, the main fix, the second layer, how you’d know',
      explanation: 'It shows you notice risks, know the fix, and don’t rely on one thing.',
      stepId: 'five-parts',
    },
    {
      id: 'sec-a-shape-for-any-security-answer-q2',
      prompt: 'In the SQL injection answer, what is the second layer?',
      options: [
        'Parameterised queries',
        'A database user with only the rights it needs',
        'A longer password',
        'HTTPS',
      ],
      answer: 'A database user with only the rights it needs',
      explanation: 'The main fix is parameterised queries; the second layer limits a missed bug.',
      stepId: 'the-sql-answer',
    },
    {
      id: 'sec-a-shape-for-any-security-answer-q3',
      prompt: '“How would you know?” is answered by…',
      options: ['A test or an alert', 'A bigger budget', 'A vendor’s promise', 'The OWASP Top 10'],
      answer: 'A test or an alert',
      explanation: 'Such as a Semgrep rule for string-built queries.',
      stepId: 'five-parts',
    },
    {
      id: 'sec-a-shape-for-any-security-answer-q4',
      prompt: 'What do interviewers expect from a developer on security?',
      options: [
        'Specialist-level knowledge of every attack',
        'Noticing risks, knowing the standard fix, and explaining why it works',
        'A security certificate',
        'Memorised CVE numbers',
      ],
      answer: 'Noticing risks, knowing the standard fix, and explaining why it works',
      explanation: 'They don’t expect a security specialist.',
      stepId: 'five-parts',
    },
    {
      id: 'sec-a-shape-for-any-security-answer-q5',
      prompt: 'Which is one of the five sentences to remember?',
      options: [
        'Trust the gateway.',
        'Check ownership on every record.',
        'Hide what you can’t secure.',
        'Encrypt everything twice.',
      ],
      answer: 'Check ownership on every record.',
      explanation: 'With: never trust the client, keep code and data apart, least power, and assume it will fail.',
      stepId: 'five-sentences',
    },
  ],
}
