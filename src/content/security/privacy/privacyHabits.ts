import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 12 (data privacy: habits that prevent trouble) and its
 * practice question Q54 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const board = boardVisual({
  'collect-less': {
    title: 'Habits that prevent trouble',
    items: [
      { id: 'less', name: 'Collect less', detail: '“over 18: yes”, not the date of birth', tone: 'blue', holds: '1' },
      { id: 'delete', name: 'Delete on a schedule', detail: 'an end date per kind of data, and a job that enforces it', tone: 'violet', holds: '2' },
      { id: 'logs', name: 'Not in logs, URLs, analytics', detail: 'log a customer ID, not an email', tone: 'orange', holds: '3' },
      { id: 'test', name: 'No production data in test', detail: 'generate fake data instead', tone: 'rose', holds: '4' },
      { id: 'audit', name: 'Record who looked', detail: 'staff access leaves an audit trail', tone: 'green', holds: '5' },
    ],
    caption: 'And 6: plan for “show me” and “delete me” requests, backups and partners included.',
  },
})

export const secPrivacyHabits: TechnicalTopic = {
  kind: 'technical',
  id: 'privacy-habits',
  title: 'Privacy Habits',
  summary: 'The safest data is data you never collected.',
  steps: [
    {
      id: 'collect-less',
      heading: 'Six habits',
      explanation:
        'Engineers decide what gets stored, logged, copied and deleted, so privacy is partly your job. **The safest data is data you never collected.**\n\nCollect less, delete on a schedule, keep personal data out of logs, URLs and analytics, never copy production data into test systems, and record who looked.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'show-me-delete-me',
      heading: '“Show me” and “delete me”',
      explanation:
        'Plan for requests to see or delete a person’s data. Know every place it lives, including backups and partners.\n\n**Pseudonymised isn’t anonymous.** Replacing names with IDs still leaves personal data if someone can link it back.',
      callout: { kind: 'watch-out', text: 'This is general information, not legal advice.' },
    },
  ],
  questions: [
    {
      id: 'sec-privacy-habits-q1',
      prompt: 'How does an engineer reduce privacy risk?',
      options: [
        'Collect everything, just in case',
        'Collect less, delete on schedule, keep personal data out of logs and test systems, limit who can see it, and record access',
        'Encrypt logs and keep them forever',
        'Copy production into test for realism',
      ],
      answer: 'Collect less, delete on schedule, keep personal data out of logs and test systems, limit who can see it, and record access',
      explanation: 'The safest data is data you never collected.',
      stepId: 'collect-less',
    },
    {
      id: 'sec-privacy-habits-q2',
      prompt: 'You only need to know a customer is over 18. What do you store?',
      options: ['Their date of birth', 'A scan of their licence', '“Over 18: yes”', 'Their age, updated yearly'],
      answer: '“Over 18: yes”',
      explanation: 'Collect less.',
      stepId: 'collect-less',
    },
    {
      id: 'sec-privacy-habits-q3',
      prompt: 'What should a log line identify a customer by?',
      options: ['Their email address', 'Their full name', 'Their customer ID', 'Their phone number'],
      answer: 'Their customer ID',
      explanation: 'Keep personal data out of logs, URLs and analytics.',
      stepId: 'collect-less',
    },
    {
      id: 'sec-privacy-habits-q4',
      prompt: 'Names were replaced with IDs in an export. Is it anonymous?',
      options: [
        'Yes',
        'No: it’s still personal data if someone can link it back',
        'Only if the IDs are UUIDs',
        'Yes, if it’s encrypted',
      ],
      answer: 'No: it’s still personal data if someone can link it back',
      explanation: 'Pseudonymised isn’t anonymous.',
      stepId: 'show-me-delete-me',
    },
    {
      id: 'sec-privacy-habits-q5',
      prompt: 'A tester asks for a copy of production data. What do you offer?',
      options: ['A full copy', 'A copy with emails removed', 'Generated fake data', 'Read access to production'],
      answer: 'Generated fake data',
      explanation: 'Never copy production data into test systems.',
      stepId: 'collect-less',
    },
  ],
}
