import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 1 (the security mindset: the CIA triad and trust
 * boundaries) and its practice questions Q1 and Q2 (ADR-0001). Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'three-things-to-protect': {
    title: 'The CIA triad',
    items: [
      { id: 'c', name: 'Confidentiality', detail: 'only the right people can read the data', tone: 'blue', holds: 'C' },
      { id: 'i', name: 'Integrity', detail: 'only the right people can change it', tone: 'violet', holds: 'I' },
      { id: 'a', name: 'Availability', detail: 'it works when people need it', tone: 'green', holds: 'A' },
    ],
    caption: 'Every attack in this Section breaks at least one of the three.',
  },
})

const flow = cacheFlowVisual({
  'where-checks-belong': {
    title: 'The shop and its trust boundary',
    nodes: [
      { id: 'browser', name: 'Browser', sub: 'outside', tone: 'orange' },
      { id: 'partner', name: 'Partner', sub: 'outside', tone: 'orange' },
      { id: 'packages', name: 'Packages', sub: 'outside', tone: 'orange' },
      { id: 'api', name: 'Orders API', sub: 'inside', holds: 'CHECK', tone: 'blue' },
      { id: 'db', name: 'PostgreSQL', sub: 'inside', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'api', label: 'user requests' },
      { from: 'partner', to: 'api', label: 'webhooks' },
      { from: 'packages', to: 'api', label: 'other people’s code', later: true },
      { from: 'api', to: 'db', label: 'limited user' },
    ],
    caption: 'Three arrows come in from outside. Each one needs its own check.',
  },
})

const compare = compareVisual({
  'the-browser-is-outside': {
    title: 'Where the check runs',
    sides: [
      { name: 'In React', holds: 'UI', tone: 'orange' },
      { name: 'On the server', holds: 'API', tone: 'green' },
    ],
    rows: [
      { id: 'r0', label: 'Who can skip it', values: ['Anyone with curl', 'Nobody'], win: 1 },
      { id: 'r1', label: 'Who it helps', values: ['Honest users', 'Everyone'] },
      { id: 'r2', label: 'Gives security', values: ['No', 'Yes'], win: 1 },
    ],
    caption: 'Checks in React are for honest users. Only the server’s checks protect anything.',
  },
})

export const secTrustBoundaries: TechnicalTopic = {
  kind: 'technical',
  id: 'trust-boundaries',
  title: 'Trust Boundaries',
  summary: 'What security protects, and where the checks belong.',
  steps: [
    {
      id: 'three-things-to-protect',
      heading: 'Three things to protect',
      explanation:
        'Almost every security bug comes from **trusting something you shouldn’t have**: an input, a caller, a dependency or a default setting.\n\nWhat it costs you is one of three things: **confidentiality**, **integrity** or **availability**, the CIA triad.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'where-checks-belong',
      heading: 'Where the checks belong',
      explanation:
        'A **trust boundary** is any place where data or a request passes from something you don’t control to something you do. That is where checks belong.\n\nThink of a public method on a library: you can’t assume anything about the caller, so you validate the arguments. Private methods can assume more, because you control every caller.',
      callout: { kind: 'key-idea', text: 'Requests, partner messages and other people’s code all cross the boundary. Each needs its own check.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'the-browser-is-outside',
      heading: 'The browser is outside',
      explanation:
        'React code runs on the user’s machine, so a user can edit it, skip it, or call your API directly with `curl`.\n\nA check in React helps honest users fill in the form. Only a check on the server gives you security.',
      callout: { kind: 'watch-out', text: 'Suggesting a check in React as the fix is a common interview mistake.' },
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'sec-trust-boundaries-q1',
      prompt: 'What are the three parts of the CIA triad?',
      options: [
        'Confidentiality, integrity and availability',
        'Cookies, identity and access',
        'Certificates, IAM and audits',
        'Code, infrastructure and alerts',
      ],
      answer: 'Confidentiality, integrity and availability',
      explanation: 'Only the right people can read data, only the right people can change it, and it’s there when needed.',
      stepId: 'three-things-to-protect',
    },
    {
      id: 'sec-trust-boundaries-q2',
      prompt: 'An attacker changes someone else’s order total. Which part of the triad is broken?',
      options: ['Availability', 'Confidentiality', 'Integrity', 'None of them'],
      answer: 'Integrity',
      explanation: 'Integrity means only the right people can change the data.',
      stepId: 'three-things-to-protect',
    },
    {
      id: 'sec-trust-boundaries-q3',
      prompt: 'Which is a trust boundary?',
      options: [
        'One private method calling another',
        'A request from the browser reaching your API',
        'Two classes in the same service',
        'A loop inside a function',
      ],
      answer: 'A request from the browser reaching your API',
      explanation: 'It passes from something you don’t control to something you do, so you validate and authorise there.',
      stepId: 'where-checks-belong',
    },
    {
      id: 'sec-trust-boundaries-q4',
      prompt: 'The checkout form in React refuses a quantity over 100. Is the API safe from bigger orders?',
      options: [
        'Yes, React runs the check first',
        'Yes, if the build is minified',
        'Only in production',
        'No: anyone can call the API directly and skip it',
      ],
      answer: 'No: anyone can call the API directly and skip it',
      explanation: 'React runs on the user’s machine. The server has to check the quantity too.',
      stepId: 'the-browser-is-outside',
    },
    {
      id: 'sec-trust-boundaries-q5',
      prompt: 'Which three things come into the shop from outside its control?',
      options: [
        'User requests, partner messages and other people’s code',
        'Logs, metrics and traces',
        'Its database, its cache and its queue',
        'Its own services, calling each other',
      ],
      answer: 'User requests, partner messages and other people’s code',
      explanation: 'The browser, partner services and open source packages are outside. Each arrow needs its own check.',
      stepId: 'where-checks-belong',
    },
  ],
}
