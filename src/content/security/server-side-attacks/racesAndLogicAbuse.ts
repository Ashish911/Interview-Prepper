import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 8 (race conditions, and business logic abuse) and its
 * practice question Q38 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const timeline = timelineVisual({
  'one-voucher-twice': {
    title: 'Two requests, one voucher',
    ends: ['request', 'done'],
    events: [
      { id: 'a-read', at: 0.15, label: 'A reads', detail: '“voucher unused”', tone: 'blue' },
      { id: 'b-read', at: 0.3, label: 'B reads', detail: '“voucher unused”', tone: 'orange' },
      { id: 'a-write', at: 0.6, label: 'A writes', detail: '“used”', tone: 'blue' },
      { id: 'b-write', at: 0.75, label: 'B writes', detail: '“used”', tone: 'orange' },
    ],
    ranges: [{ id: 'gap', from: 0.15, to: 0.6, label: 'the race', tone: 'rose' }],
    caption: 'Both saw it unused before either wrote. The discount is given twice.',
  },
})

const board = boardVisual({
  'business-logic-abuse': {
    title: 'Backwards, twice, or negative',
    items: [
      { id: 'neg', name: 'A quantity of -5', tone: 'rose', holds: '-5' },
      { id: 'refund', name: 'Refunding more than was paid', tone: 'orange', holds: '$' },
      { id: 'skip', name: 'Skipping the payment step', tone: 'violet', holds: '→' },
      { id: 'stack', name: 'Stacking ten discount codes', tone: 'blue', holds: '10' },
    ],
    caption: 'Every request is valid; the combination isn’t. No scanner finds these.',
  },
})

export const secRacesAndLogicAbuse: TechnicalTopic = {
  kind: 'technical',
  id: 'races-and-logic-abuse',
  title: 'Races and Logic Abuse',
  summary: 'The same thing done twice at once, and valid steps in the wrong order.',
  steps: [
    {
      id: 'one-voucher-twice',
      heading: 'One voucher, twice',
      explanation:
        'Two requests arrive together, and both read “voucher unused” before either writes “used”. The customer gets the discount twice.\n\nThe check and the change are two steps, and the other request fits between them.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'one-atomic-step',
      heading: 'Make it one step',
      explanation:
        'Put the check in the `UPDATE`’s condition, then see how many rows changed. Only one request can win.\n\nUnique constraints, row locks and idempotency keys solve the same problem elsewhere. A `synchronized` block doesn’t, because you run more than one server.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// SAFE: checking and changing are one step, so only one request wins
int changed = jdbcClient.sql("""
        UPDATE vouchers SET used_by = :user
        WHERE code = :code AND used_by IS NULL
        """)
    .param("user", userId).param("code", code)
    .update();
if (changed == 0) throw new VoucherAlreadyUsed();`,
      },
    },
    {
      id: 'business-logic-abuse',
      heading: 'Business logic abuse',
      explanation:
        'Here every request is valid, but the combination isn’t. Ask: **what if someone does this backwards, twice, or with a negative number?**\n\nNo scanner finds these. Tests and threat modelling do.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-races-and-logic-abuse-q1',
      prompt: 'Two requests use the same voucher at the same moment. How do you stop it?',
      options: [
        'A synchronized block',
        'Check, then update, in two queries',
        'One UPDATE with used_by IS NULL in the condition, then check how many rows changed',
        'Ask the user to wait',
      ],
      answer: 'One UPDATE with used_by IS NULL in the condition, then check how many rows changed',
      explanation: 'A unique constraint also works. An in-memory lock doesn’t, with several servers.',
      stepId: 'one-atomic-step',
    },
    {
      id: 'sec-races-and-logic-abuse-q2',
      prompt: 'Why doesn’t `synchronized` fix the voucher race?',
      options: [
        'It’s too slow',
        'You run more than one server, and each has its own lock',
        'Java doesn’t support it',
        'It only works on GET',
      ],
      answer: 'You run more than one server, and each has its own lock',
      explanation: 'Let the database make it one step.',
      stepId: 'one-atomic-step',
    },
    {
      id: 'sec-races-and-logic-abuse-q3',
      prompt: 'Why did both requests get the discount?',
      options: [
        'The voucher had no expiry',
        'Both read “unused” before either wrote “used”',
        'The cache was stale',
        'The second request was a retry',
      ],
      answer: 'Both read “unused” before either wrote “used”',
      explanation: 'The check and the change were separate steps.',
      stepId: 'one-voucher-twice',
    },
    {
      id: 'sec-races-and-logic-abuse-q4',
      prompt: 'Which finds business logic abuse, such as ordering a quantity of -5?',
      options: ['A dependency scanner', 'Tests and threat modelling', 'A CDN', 'TLS'],
      answer: 'Tests and threat modelling',
      explanation: 'No scanner finds these: every request is valid on its own.',
      stepId: 'business-logic-abuse',
    },
    {
      id: 'sec-races-and-logic-abuse-q5',
      prompt: 'What question uncovers logic abuse?',
      options: [
        'Is the code formatted?',
        'What if someone does this backwards, twice, or with a negative number?',
        'Is the endpoint fast?',
        'Does it use HTTPS?',
      ],
      answer: 'What if someone does this backwards, twice, or with a negative number?',
      explanation: 'Refunding more than was paid, skipping payment, stacking discounts.',
      stepId: 'business-logic-abuse',
    },
  ],
}
