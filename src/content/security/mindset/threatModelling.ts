import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 1 (threat modelling in 30 minutes, and its traps) and
 * its practice question Q3 (ADR-0001). Nothing here may contradict it; new
 * facts go back into the masterclass.
 */

const board = boardVisual({
  'pretend-change-deny': {
    title: 'STRIDE, first half',
    items: [
      { id: 's', name: 'Spoofing', detail: 'a fake “payment succeeded” webhook', mark: 'SIGN', tone: 'blue', holds: 'S' },
      { id: 't', name: 'Tampering', detail: 'editing the price in the request body', mark: 'CHECK', tone: 'violet', holds: 'T' },
      { id: 'r', name: 'Repudiation', detail: 'an admin says they never issued a refund', mark: 'AUDIT', tone: 'orange', holds: 'R' },
    ],
    caption: 'Can someone pretend, change, or deny what they did?',
  },
  'read-stop-climb': {
    title: 'STRIDE, second half',
    items: [
      { id: 'i', name: 'Information disclosure', detail: 'opening another customer’s order', mark: 'AUTHZ', tone: 'blue', holds: 'I' },
      { id: 'd', name: 'Denial of service', detail: 'a search that scans the whole table', mark: 'LIMIT', tone: 'rose', holds: 'D' },
      { id: 'e', name: 'Elevation of privilege', detail: 'sending "role": "ADMIN" at sign-up', mark: 'DTO', tone: 'violet', holds: 'E' },
    ],
    caption: 'Can someone read, stop, or climb higher than they should?',
  },
  'rank-and-decide': {
    title: 'For each threat, choose',
    items: [
      { id: 'fix', name: 'Fix it', tone: 'green', holds: '1' },
      { id: 'reduce', name: 'Reduce it', tone: 'blue', holds: '2' },
      { id: 'hand', name: 'Hand it to someone else', detail: 'a payment provider holds card data', tone: 'violet', holds: '3' },
      { id: 'accept', name: 'Accept it', detail: 'and write down who agreed', tone: 'orange', holds: '4' },
    ],
    caption: 'Rank first by likelihood × impact, then decide.',
  },
  'threat-traps': {
    title: 'Three traps',
    items: [
      { id: 'internal', name: '“It’s internal”', detail: 'attackers who get in move sideways', mark: 'ZERO TRUST', tone: 'rose' },
      { id: 'url', name: '“Nobody would guess it”', detail: 'URLs leak through logs, history and bundles', mark: 'HIDDEN ≠ SAFE', tone: 'rose' },
      { id: 'late', name: '“We’ll add it at the end”', detail: 'a permission model can’t be patched in', mark: 'TOO LATE', tone: 'rose' },
    ],
    caption: 'Internal calls still need authentication. Hiding something isn’t protecting it.',
  },
})

export const secThreatModelling: TechnicalTopic = {
  kind: 'technical',
  id: 'threat-modelling',
  title: 'Threat Modelling',
  summary: 'Asking “how could this go wrong?” while it’s still cheap to change.',
  steps: [
    {
      id: 'pretend-change-deny',
      heading: 'Draw it, then ask',
      explanation:
        'Threat modelling means asking “how could this go wrong?” while the design is still cheap to change. Draw the system, mark the trust boundaries, then walk through **STRIDE** at each one.\n\nThe first three letters: **spoofing** (pretending to be someone), **tampering** (changing what you shouldn’t) and **repudiation** (denying what you did).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'read-stop-climb',
      heading: 'The other three letters',
      explanation:
        '**Information disclosure**: reading what you shouldn’t. **Denial of service**: making it unavailable. **Elevation of privilege**: gaining more access.\n\nEach letter has its main defence: signatures, server-side checks, audit logs, authorisation, limits and explicit input DTOs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rank-and-decide',
      heading: 'Rank, then decide',
      explanation:
        'Rank each threat by **likelihood × impact**. Then, for each one, fix it, reduce it, hand it to someone else, or accept it.\n\nIf you accept a risk, write down who agreed. Letting a payment provider hold the card data is handing it to someone else.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'threat-traps',
      heading: 'Three traps',
      explanation:
        '“**It’s an internal API, so it’s fine.**” Attackers who get in anywhere move sideways, so internal calls need authentication too. That idea is called zero trust.\n\n“**Nobody would guess that URL.**” Hiding isn’t protecting. And a missing permission model can’t be patched in during the last sprint.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-threat-modelling-q1',
      prompt: 'A request body says `"total": 1.00` for a laptop, and the server believes it. Which STRIDE letter is it?',
      options: ['Repudiation', 'Spoofing', 'Denial of service', 'Tampering'],
      answer: 'Tampering',
      explanation: 'Someone changed data they shouldn’t. The server must look up the price itself.',
      stepId: 'pretend-change-deny',
    },
    {
      id: 'sec-threat-modelling-q2',
      prompt: 'An admin says they never issued a refund. What would settle it?',
      options: ['An audit log', 'A faster database', 'A CSP header', 'A shorter session'],
      answer: 'An audit log',
      explanation: 'That’s repudiation, and its defence is a record of who did what.',
      stepId: 'pretend-change-deny',
    },
    {
      id: 'sec-threat-modelling-q3',
      prompt: 'How do you run a quick threat model?',
      options: [
        'Run a scanner and read its report',
        'Draw the system, mark the trust boundaries, ask the STRIDE questions at each, then rank',
        'List every library in the project',
        'Wait for the penetration test',
      ],
      answer: 'Draw the system, mark the trust boundaries, ask the STRIDE questions at each, then rank',
      explanation: 'Rank what you find by likelihood and impact, then fix, reduce, hand off or accept each one.',
      stepId: 'pretend-change-deny',
    },
    {
      id: 'sec-threat-modelling-q4',
      prompt: 'A user sends `"role": "ADMIN"` when signing up. Which threat is that?',
      options: ['Information disclosure', 'Elevation of privilege', 'Repudiation', 'Denial of service'],
      answer: 'Elevation of privilege',
      explanation: 'They’re trying to gain more access. Explicit input DTOs and role checks stop it.',
      stepId: 'read-stop-climb',
    },
    {
      id: 'sec-threat-modelling-q5',
      prompt: 'You decide to accept a risk. What must you also do?',
      options: ['Nothing more', 'Hide the endpoint', 'Write down who agreed', 'Turn on debug logging'],
      answer: 'Write down who agreed',
      explanation: 'An accepted risk needs an owner, so it gets looked at again.',
      stepId: 'rank-and-decide',
    },
    {
      id: 'sec-threat-modelling-q6',
      prompt: '“It’s an internal API, so it doesn’t need authentication.” What’s wrong with that?',
      options: [
        'Nothing, the firewall covers it',
        'Internal APIs are slower with authentication',
        'It only matters for GraphQL',
        'Attackers who get in anywhere move sideways through internal services',
      ],
      answer: 'Attackers who get in anywhere move sideways through internal services',
      explanation: 'Internal calls still need authentication. This idea is called zero trust.',
      stepId: 'threat-traps',
    },
  ],
}
