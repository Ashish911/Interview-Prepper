import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 13 (detect and respond: what to log, and alerts worth
 * waking up for) and its practice question Q56 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'what-to-log': {
    title: 'What to log',
    sides: [
      { name: 'Log it', holds: 'LOG', tone: 'green' },
      { name: 'Never log it', holds: 'NO', tone: 'rose' },
    ],
    rows: [
      { id: 'login', label: 'Login', values: ['Successes, failures, resets', 'Passwords, even wrong ones'] },
      { id: 'access', label: 'Access', values: ['Refused access, 403s', 'Session IDs, tokens, keys'] },
      { id: 'admin', label: 'Admin', values: ['Admin and permission changes', ''] },
      { id: 'data', label: 'Personal data', values: ['Exports and bulk reads', 'Card or tax file numbers'] },
      { id: 'other', label: 'Payments and messages', values: ['Bank detail changes', 'Private messages'] },
    ],
    caption: 'And no whole request bodies by default.',
  },
})

const board = boardVisual({
  'alerts-worth-waking-up-for': {
    title: 'Alerts worth waking up for',
    items: [
      { id: 'spray', name: 'Failed logins across accounts', tone: 'rose', holds: '!' },
      { id: 'reads', name: 'One user reading far more', detail: 'than normal', tone: 'orange', holds: '!' },
      { id: 'admin', name: 'New admin, new key', detail: 'or logging switched off', tone: 'violet', holds: '!' },
      { id: 'egress', name: 'A never-seen address', detail: 'your servers calling it', tone: 'blue', holds: '!' },
      { id: 'secrets', name: 'Secrets read oddly', detail: 'by an unusual identity', tone: 'green', holds: '!' },
    ],
    caption: 'A log that nobody reads only helps the investigation afterwards.',
  },
})

export const secLoggingAndAlerting: TechnicalTopic = {
  kind: 'technical',
  id: 'security-logging-and-alerting',
  title: 'Logging and Alerting',
  summary: 'What to record, what never to, and alerts someone owns.',
  steps: [
    {
      id: 'what-to-log',
      heading: 'What to log',
      explanation:
        'Prevention will fail at some point. What matters then is how quickly you notice.\n\nLog logins, failures, resets and MFA changes, refused access, admin actions, exports and changes to payment details. **Never** log passwords, tokens, keys, full card or tax file numbers, or whole request bodies by default.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'a-log-entry',
      heading: 'A useful entry',
      explanation:
        'Each entry needs **who, what, which record, when, from where, and whether it worked**, plus a request ID.\n\nSend logs to a central place that the application can’t edit, because an attacker’s first move is often to delete them.',
    },
    {
      id: 'alerts-worth-waking-up-for',
      heading: 'Alerts worth waking up for',
      explanation:
        'Alert on many failed logins across many accounts, one user reading far more records than normal, a new admin or access key, logging being switched off, servers calling an address they’ve never called, and production secrets read by an unusual identity.',
      callout: { kind: 'watch-out', text: 'Logging without alerting: in the Medibank case, the regulator says warnings were raised but not escalated until weeks later.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-security-logging-and-alerting-q1',
      prompt: 'What would you log and alert on for a login service?',
      options: [
        'Every password tried, for forensics',
        'Successes, failures, resets and MFA changes with user, IP and time; alert on failures across accounts and unusual logins followed by sensitive changes',
        'Nothing, logs are a privacy risk',
        'Only successful logins',
      ],
      answer: 'Successes, failures, resets and MFA changes with user, IP and time; alert on failures across accounts and unusual logins followed by sensitive changes',
      explanation: 'Never passwords, not even wrong ones.',
      stepId: 'what-to-log',
    },
    {
      id: 'sec-security-logging-and-alerting-q2',
      prompt: 'Why send logs somewhere the application can’t edit?',
      options: [
        'It’s cheaper',
        'An attacker’s first move is often to delete them',
        'For faster search',
        'Applications can’t write logs',
      ],
      answer: 'An attacker’s first move is often to delete them',
      explanation: 'A central store the app can only write to.',
      stepId: 'a-log-entry',
    },
    {
      id: 'sec-security-logging-and-alerting-q3',
      prompt: 'Which should never be logged?',
      options: ['A refused 403', 'An admin’s permission change', 'A session token', 'A data export'],
      answer: 'A session token',
      explanation: 'Session IDs, tokens and API keys stay out of logs.',
      stepId: 'what-to-log',
    },
    {
      id: 'sec-security-logging-and-alerting-q4',
      prompt: 'What does a useful security log entry contain?',
      options: [
        'Just a timestamp',
        'Who, what, which record, when, from where, whether it worked, and a request ID',
        'The full request body',
        'The user’s password hash',
      ],
      answer: 'Who, what, which record, when, from where, whether it worked, and a request ID',
      explanation: 'Enough to reconstruct what happened.',
      stepId: 'a-log-entry',
    },
    {
      id: 'sec-security-logging-and-alerting-q5',
      prompt: 'The logs showed the attack, but nobody acted for weeks. What was missing?',
      options: [
        'More logs',
        'Alerts that a named person owns and acts on',
        'Longer retention',
        'Encryption',
      ],
      answer: 'Alerts that a named person owns and acts on',
      explanation: 'A log nobody reads only helps the investigation afterwards.',
      stepId: 'alerts-worth-waking-up-for',
    },
  ],
}
