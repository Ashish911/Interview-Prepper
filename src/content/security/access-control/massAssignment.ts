import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 6 (changing fields you shouldn't, and trusting values
 * the client sends) and its practice question Q28 (ADR-0001). Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'trusting-client-values': {
    title: 'Look these up yourself',
    items: [
      { id: 'price', name: 'Price and total', detail: '"total": 1.00 buys a laptop for a dollar', mark: 'SERVER', tone: 'rose' },
      { id: 'discount', name: 'Discounts', mark: 'SERVER', tone: 'orange' },
      { id: 'user', name: 'User IDs', detail: 'take them from the verified token', mark: 'TOKEN', tone: 'violet' },
      { id: 'role', name: 'Roles', mark: 'SERVER', tone: 'blue' },
      { id: 'paid', name: '“Payment completed”', detail: 'only the payment provider can say so', mark: 'PROVIDER', tone: 'green' },
    ],
    caption: 'If the client can send it, the client can change it.',
  },
})

export const secMassAssignment: TechnicalTopic = {
  kind: 'technical',
  id: 'mass-assignment',
  title: 'Mass Assignment',
  summary: 'Fields you never meant to expose, and values the client shouldn’t set.',
  steps: [
    {
      id: 'whole-body-copy',
      heading: 'Copying the whole body',
      explanation:
        'Copying a whole request body onto a record lets a user set fields you never meant to expose, such as `role` or `creditBalance`. This is **mass assignment**.\n\nName the fields a user may change, and parse them with a schema.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `// UNSAFE: a user can send { "role": "ADMIN" } or { "creditBalance": 9999 }
await db.user.update({ where: { id }, data: req.body });

// SAFE: name the fields a user may change
const { displayName, phone } = UpdateProfile.parse(req.body);
await db.user.update({ where: { id: req.user.id }, data: { displayName, phone } });`,
      },
    },
    {
      id: 'records-both-ways',
      heading: 'Named fields, both ways',
      explanation:
        'In Spring, never use a JPA entity as a `@RequestBody`. Use a record with only the allowed fields.\n\nDo the same for responses, so that `passwordHash` or an internal note can’t slip out. The OWASP API list calls both directions broken object property level authorisation.',
      callout: { kind: 'key-idea', text: 'List request and response fields explicitly.' },
    },
    {
      id: 'trusting-client-values',
      heading: 'Trusting values the client sends',
      explanation:
        'The shop must look up the price itself. If the request includes `"total": 1.00` and the server believes it, someone buys a laptop for a dollar.\n\nThe same goes for discounts, user IDs, roles and “payment completed” flags.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-mass-assignment-q1',
      prompt: 'What is mass assignment?',
      options: [
        'Sending many requests at once',
        'Copying a whole request body onto a record, so users can set fields like role',
        'Assigning many users the same role',
        'A bulk database import',
      ],
      answer: 'Copying a whole request body onto a record, so users can set fields like role',
      explanation: 'Accept a DTO or schema with only the allowed fields.',
      stepId: 'whole-body-copy',
    },
    {
      id: 'sec-mass-assignment-q2',
      prompt: 'Why not use a JPA entity as a `@RequestBody`?',
      options: [
        'Entities are slow to parse',
        'Every field on the entity becomes settable from the request',
        'Spring doesn’t allow it',
        'Entities can’t be validated',
      ],
      answer: 'Every field on the entity becomes settable from the request',
      explanation: 'Use a record with only the fields a user may change.',
      stepId: 'records-both-ways',
    },
    {
      id: 'sec-mass-assignment-q3',
      prompt: 'A checkout request includes `"total": 1.00`. What should the server do with it?',
      options: [
        'Charge it',
        'Round it up',
        'Ignore it and look up the price itself',
        'Charge it if the user is logged in',
      ],
      answer: 'Ignore it and look up the price itself',
      explanation: 'Otherwise someone buys a laptop for a dollar.',
      stepId: 'trusting-client-values',
    },
    {
      id: 'sec-mass-assignment-q4',
      prompt: 'The user API returns the entity, including `passwordHash`. What’s the fix?',
      options: [
        'Hash it twice',
        'Return a response record with only named fields',
        'Encrypt the response',
        'Rename the field',
      ],
      answer: 'Return a response record with only named fields',
      explanation: 'List response fields explicitly, so internal ones can’t slip out.',
      stepId: 'records-both-ways',
    },
    {
      id: 'sec-mass-assignment-q5',
      prompt: 'Which of these may the server take from the request body as the client sent it?',
      options: ['The order total', 'The user’s role', 'A “payment completed” flag', 'A delivery note'],
      answer: 'A delivery note',
      explanation: 'Prices, roles, user IDs and payment status must come from the server, the token or the provider.',
      stepId: 'trusting-client-values',
    },
  ],
}
