import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 1 (five principles to keep reusing) and its practice
 * question Q4 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'least-privilege': {
    title: 'Give it less',
    items: [
      { id: 'lp', name: 'Least privilege', detail: 'each person and process gets only the access it needs', tone: 'blue', holds: 'LP' },
      { id: 'small', name: 'Keep it small', detail: 'code, ports and data you don’t have can’t be attacked', tone: 'green', holds: 'KS' },
    ],
    caption: 'The orders API’s database user can’t drop tables, and nobody stores dates of birth they never use.',
  },
  'deny-by-default': {
    title: 'When in doubt, no',
    items: [
      { id: 'deny', name: 'Deny by default', detail: 'access is refused unless a rule allows it', tone: 'violet', holds: 'DD' },
      { id: 'closed', name: 'Fail closed', detail: 'an error means “no”, never “yes”', tone: 'rose', holds: 'FC' },
    ],
    caption: 'A new endpoint needs login until someone opens it. If the permission service times out, reject.',
  },
})

const stack = stackVisual({
  'defence-in-depth': {
    title: 'Defence in depth',
    layers: [
      { id: 'alerts', name: 'Alerts', note: 'someone notices if both fail', tone: 'orange' },
      { id: 'user', name: 'Limited database user', note: 'a missed bug can’t drop tables', tone: 'violet' },
      { id: 'params', name: 'Parameterised queries', note: 'the main fix', tone: 'blue', focus: true },
    ],
    caption: 'Assume any single control will fail, and put another behind it.',
  },
})

export const secFivePrinciples: TechnicalTopic = {
  kind: 'technical',
  id: 'five-security-principles',
  title: 'Five Principles',
  summary: 'Least privilege, defence in depth, deny by default, fail closed, keep it small.',
  steps: [
    {
      id: 'least-privilege',
      heading: 'Give everything less',
      explanation:
        '**Least privilege**: give each person and process only the access it needs. The orders API’s database user can read and write orders, and can’t drop tables.\n\n**Keep it small**: code, ports and data you don’t have can’t be attacked. Remove unused endpoints, and don’t store dates of birth you never use.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'defence-in-depth',
      heading: 'Defence in depth',
      explanation:
        'Assume any single control will fail. Parameterised queries stop SQL injection, a limited database user limits what a missed bug can do, and alerts tell you when something gets through.\n\nNone of them has to be perfect, because none of them is alone.',
      callout: { kind: 'key-idea', text: 'Always have a second layer, and say what it is in an interview.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'deny-by-default',
      heading: 'Deny by default, fail closed',
      explanation:
        '**Deny by default**: access is refused unless a rule allows it, so a new endpoint needs login until someone opens it on purpose.\n\n**Fail closed**: an error means “no”, never “yes”. If the permission service times out, reject the request.',
      callout: { kind: 'watch-out', text: 'A forgotten rule should lock a door, not leave one open.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-five-security-principles-q1',
      prompt: 'The permission service times out. What should the orders API do?',
      options: ['Allow the request and log it', 'Reject the request', 'Retry until it answers', 'Ask the browser'],
      answer: 'Reject the request',
      explanation: 'Fail closed: an error means “no”, never “yes”.',
      stepId: 'deny-by-default',
    },
    {
      id: 'sec-five-security-principles-q2',
      prompt: 'What does defence in depth mean?',
      options: [
        'Encrypting the data twice',
        'Putting every check in one place',
        'Assuming any one control will fail, so there’s another behind it',
        'Hiding the system deep in the network',
      ],
      answer: 'Assuming any one control will fail, so there’s another behind it',
      explanation: 'Parameterised queries, plus a limited database user, plus alerts.',
      stepId: 'defence-in-depth',
    },
    {
      id: 'sec-five-security-principles-q3',
      prompt: 'A developer adds a new endpoint and forgets to configure it. With deny by default, what happens?',
      options: ['It is open to everyone', 'It needs login until someone opens it', 'It returns a stack trace', 'It is open to admins only'],
      answer: 'It needs login until someone opens it',
      explanation: 'Access is refused unless a rule allows it.',
      stepId: 'deny-by-default',
    },
    {
      id: 'sec-five-security-principles-q4',
      prompt: 'The orders API’s database user can’t drop tables. Which principle is that?',
      options: ['Least privilege', 'Fail closed', 'Deny by default', 'Encryption at rest'],
      answer: 'Least privilege',
      explanation: 'Each person and process gets only the access it needs.',
      stepId: 'least-privilege',
    },
    {
      id: 'sec-five-security-principles-q5',
      prompt: 'Why remove an endpoint nobody uses, or stop storing a field you never read?',
      options: [
        'It makes the API faster',
        'Code and data you don’t have can’t be attacked',
        'Scanners require it',
        'It saves on logging',
      ],
      answer: 'Code and data you don’t have can’t be attacked',
      explanation: 'Keep it small: less to attack, and less to leak.',
      stepId: 'least-privilege',
    },
  ],
}
