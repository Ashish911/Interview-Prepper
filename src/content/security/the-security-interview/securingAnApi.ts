import type { TechnicalTopic } from '../../../catalogue/types'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, the interview playbook ("How would you secure this API?",
 * and in a system design round) (ADR-0001). Its seven steps are drawn as six
 * layers, the queries and the secrets sharing one. Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const stack = stackVisual({
  'outside-in': {
    title: 'Securing an API, outside in',
    layers: [
      { id: 'watch', name: 'Logs, alerts, scans, tests', note: 'including tests for refused access', tone: 'green' },
      { id: 'data', name: 'Queries and secrets', note: 'parameterised, a limited user; a manager; encryption', tone: 'violet' },
      { id: 'io', name: 'Input and output', note: 'a schema in, named fields out', tone: 'orange' },
      { id: 'authz', name: 'Role, then ownership', note: 'the function, then the record', tone: 'rose', focus: true },
      { id: 'token', name: 'Token checks', note: 'signature, issuer, audience, expiry', tone: 'blue' },
      { id: 'edge', name: 'The edge', note: 'HTTPS, a CDN or firewall, rate limits', tone: 'paper' },
    ],
    caption: 'If you have time for only one, spend it on the role and ownership checks.',
  },
})

export const secSecuringAnApi: TechnicalTopic = {
  kind: 'technical',
  id: 'how-would-you-secure-this-api',
  title: '“How Would You Secure This API?”',
  summary: 'The most common open question, walked from the outside in.',
  steps: [
    {
      id: 'outside-in',
      heading: 'Walk from the outside in',
      explanation:
        'HTTPS, a CDN or firewall, and rate limits at the edge. Token checks: signature, issuer, audience, expiry. A role check for the function, then an **ownership check for the record**. Input validated by a schema, output limited to named fields.\n\nParameterised queries with a limited database user. Secrets from a manager, encryption in transit and at rest. Logs, alerts, dependency scanning, and tests for refused access.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'spend-it-on-ownership',
      heading: 'If you have time for one',
      explanation:
        'Spend it on the **role and ownership checks**. Broken access control is the top risk, and the one people forget.\n\n“We use HTTPS and JWT” isn’t a complete answer: it says nothing about whose order this is.',
      callout: { kind: 'key-idea', text: 'Check ownership on every record.' },
    },
    {
      id: 'in-a-system-design-round',
      heading: 'In a system design round',
      explanation:
        'You don’t need a long security section. One sentence at each boundary is enough: “The gateway checks the token, and the orders service checks that this customer owns the order.”\n\nThen name the most sensitive data, and how you would protect it.',
    },
  ],
  questions: [
    {
      id: 'sec-how-would-you-secure-this-api-q1',
      prompt: '“How would you secure this API?” You have time for one point. Which?',
      options: [
        'HTTPS',
        'The role check for the function, then the ownership check for the record',
        'A CDN',
        'Dependency scanning',
      ],
      answer: 'The role check for the function, then the ownership check for the record',
      explanation: 'It’s the top risk, and the one people forget.',
      stepId: 'spend-it-on-ownership',
    },
    {
      id: 'sec-how-would-you-secure-this-api-q2',
      prompt: 'Which order walks an API from the outside in?',
      options: [
        'Queries, tokens, edge, logs',
        'Edge, token checks, role and ownership, input and output, queries and secrets, logs and tests',
        'Logs, edge, queries, tokens',
        'Ownership, edge, logs, tokens',
      ],
      answer: 'Edge, token checks, role and ownership, input and output, queries and secrets, logs and tests',
      explanation: 'From HTTPS at the edge to tests for refused access.',
      stepId: 'outside-in',
    },
    {
      id: 'sec-how-would-you-secure-this-api-q3',
      prompt: 'In a system design round, how much security should you say?',
      options: [
        'A long section on every attack',
        'Nothing, it’s not a security interview',
        'One sentence at each boundary, then the most sensitive data and how you’d protect it',
        'Only the encryption algorithm',
      ],
      answer: 'One sentence at each boundary, then the most sensitive data and how you’d protect it',
      explanation: '“The gateway checks the token, and the orders service checks that this customer owns the order.”',
      stepId: 'in-a-system-design-round',
    },
    {
      id: 'sec-how-would-you-secure-this-api-q4',
      prompt: 'Why is “we use HTTPS and JWT” not a complete answer?',
      options: [
        'JWT is deprecated',
        'It says nothing about whether this caller may touch this record',
        'HTTPS is slow',
        'It is a complete answer',
      ],
      answer: 'It says nothing about whether this caller may touch this record',
      explanation: 'It’s a common mistake in interviews.',
      stepId: 'spend-it-on-ownership',
    },
    {
      id: 'sec-how-would-you-secure-this-api-q5',
      prompt: 'Which token checks belong in the answer?',
      options: [
        'Its length only',
        'That it decodes',
        'Signature, issuer, audience and expiry',
        'Its colour in the debugger',
      ],
      answer: 'Signature, issuer, audience and expiry',
      explanation: 'Decoding isn’t checking.',
      stepId: 'outside-in',
    },
  ],
}
