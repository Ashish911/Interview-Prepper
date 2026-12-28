import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 12 (rules you may meet in Australia, and the Essential
 * Eight and what follows it) and its practice question Q53 (ADR-0001), as
 * checked there on 29 December 2026. Laws change, so check again before
 * quoting one. Nothing here may contradict the masterclass; new facts go back
 * into it.
 */

const board = boardVisual({
  'privacy-act-and-breaches': {
    title: 'The Privacy Act, for engineers',
    items: [
      { id: 'app11', name: 'Principle 11', detail: 'protect personal information; delete or de-identify it when done', tone: 'blue', holds: '11' },
      { id: 'ndb', name: 'Notifiable Data Breaches', detail: 'serious harm likely: tell the OAIC and the people affected', tone: 'rose', holds: 'NDB' },
      { id: 'assess', name: 'Assess within 30 days', detail: 'a suspected breach must be assessed', tone: 'orange', holds: '30' },
      { id: 'sue', name: 'A right to sue', detail: 'for serious invasions of privacy', tone: 'violet', holds: 'SUE' },
    ],
    caption: 'Tell them “as soon as practicable”. This is general information, not legal advice.',
  },
  'other-rules': {
    title: 'Other rules you may meet',
    items: [
      { id: 'cps', name: 'CPS 234', detail: 'banks, insurers and super funds, and their suppliers', tone: 'blue' },
      { id: 'pci', name: 'PCI DSS', detail: 'card data: use the provider’s hosted fields', tone: 'orange' },
      { id: 'gdpr', name: 'GDPR', detail: 'people in the EU; report breaches within 72 hours', tone: 'violet' },
      { id: 'nz', name: 'NZ Privacy Act 2020', detail: 'serious breaches reported there as well', tone: 'green' },
    ],
    caption: 'With hosted fields, card numbers never reach your servers.',
  },
  'essential-eight': {
    title: 'The Essential Eight',
    items: [
      { id: 'apps', name: 'Patch applications', tone: 'blue', holds: '1' },
      { id: 'os', name: 'Patch operating systems', tone: 'blue', holds: '2' },
      { id: 'mfa', name: 'Multi-factor authentication', tone: 'violet', holds: '3' },
      { id: 'admin', name: 'Restrict admin rights', tone: 'violet', holds: '4' },
      { id: 'control', name: 'Application control', detail: 'only approved programs run', tone: 'orange', holds: '5' },
    ],
    caption: 'Then: restrict Office macros, harden user applications, and regular backups.',
  },
})

const timeline = timelineVisual({
  'what-s-changing': {
    title: 'What’s changing',
    ends: ['2025', '2027'],
    events: [
      { id: 'sue', at: 0.22, label: 'Right to sue', detail: 'in force 10 June 2025', tone: 'violet' },
      { id: 'draft', at: 0.8, label: 'Draft bill', detail: 'August 2026: 72 hours?', tone: 'orange' },
      { id: 'asd', at: 0.88, label: 'ASD Essentials', detail: 'October 2026', tone: 'blue' },
      { id: 'auto', at: 0.96, label: 'Automated decisions', detail: 'from 10 December 2026', tone: 'rose' },
    ],
    caption: 'On 29 December 2026 the 72-hour deadline wasn’t law yet. Check before you quote it.',
  },
})

export const secAustralianRules: TechnicalTopic = {
  kind: 'technical',
  id: 'australian-rules',
  title: 'Rules in Australia',
  summary: 'The Privacy Act, breach reporting, and the Essential Eight.',
  steps: [
    {
      id: 'privacy-act-and-breaches',
      heading: 'The Privacy Act and breaches',
      explanation:
        'Principle 11 of the Privacy Act 1988 says to take reasonable steps to protect personal information, and to delete or de-identify it when it’s no longer needed.\n\nUnder the **Notifiable Data Breaches** scheme, if a breach is likely to cause serious harm, tell the regulator (OAIC) and the people affected as soon as practicable. A suspected breach must be assessed within 30 days.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'what-s-changing',
      heading: 'What’s changing',
      explanation:
        'A right to sue for serious invasions of privacy has been in force since 10 June 2025. Since 10 December 2026, privacy policies must explain computer-made decisions that could significantly affect people.\n\nA draft bill from August 2026 proposes a fixed **72-hour** deadline for reporting breaches. And the courts are issuing penalties: Australian Clinical Labs was ordered to pay $5.8 million.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'other-rules',
      heading: 'Other rules you may meet',
      explanation:
        '**CPS 234** is the security standard for banks, insurers and super funds, and in practice their suppliers. **PCI DSS** applies if you handle card data. **GDPR** applies to services for people in the EU, with 72 hours to report a breach. New Zealand’s Privacy Act 2020 needs serious breaches reported there too.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'essential-eight',
      heading: 'The Essential Eight',
      explanation:
        'The Australian Signals Directorate’s baseline, scored by maturity level from 0 to 3. In October 2026 it released a broader successor, the **ASD Essentials**; both are kept during the changeover, so know both names.\n\n**ISO 27001** and **SOC 2** are ways for a company to prove its security practices. For engineers they mean evidence: reviewed pull requests, access reviews and logged changes.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-australian-rules-q1',
      prompt: 'What does the Notifiable Data Breaches scheme require?',
      options: [
        'Nothing for small breaches or large ones',
        'If a breach is likely to cause serious harm, tell the OAIC and the people affected as soon as practicable; assess a suspected breach within 30 days',
        'A public press release within 24 hours',
        'Only telling the police',
      ],
      answer: 'If a breach is likely to cause serious harm, tell the OAIC and the people affected as soon as practicable; assess a suspected breach within 30 days',
      explanation: 'A draft law would set a fixed 72 hours.',
      stepId: 'privacy-act-and-breaches',
    },
    {
      id: 'sec-australian-rules-q2',
      prompt: 'Is the 72-hour breach reporting deadline law in Australia?',
      options: [
        'Yes, since 2025',
        'It was proposed in a draft bill in August 2026; check its status before you quote it',
        'Yes, under GDPR only',
        'It applies to banks only',
      ],
      answer: 'It was proposed in a draft bill in August 2026; check its status before you quote it',
      explanation: 'On 29 December 2026 there was no sign it had become law.',
      stepId: 'what-s-changing',
    },
    {
      id: 'sec-australian-rules-q3',
      prompt: 'How do you keep card numbers off your servers under PCI DSS?',
      options: [
        'Encrypt them in your database',
        'Use your payment provider’s hosted fields',
        'Store only the last 8 digits',
        'Ask customers to email them',
      ],
      answer: 'Use your payment provider’s hosted fields',
      explanation: 'Card numbers never reach your servers.',
      stepId: 'other-rules',
    },
    {
      id: 'sec-australian-rules-q4',
      prompt: 'What is the Essential Eight?',
      options: [
        'Eight OWASP risks',
        'The Australian Signals Directorate’s security baseline, scored by maturity level 0 to 3',
        'Eight privacy principles',
        'An ISO standard',
      ],
      answer: 'The Australian Signals Directorate’s security baseline, scored by maturity level 0 to 3',
      explanation: 'Its broader successor, the ASD Essentials, came in October 2026.',
      stepId: 'essential-eight',
    },
    {
      id: 'sec-australian-rules-q5',
      prompt: 'What does Privacy Act principle 11 ask of engineers?',
      options: [
        'Reasonable steps to protect personal information, and deleting or de-identifying it when no longer needed',
        'Storing data in Australia only',
        'Encrypting every field',
        'Annual penetration tests',
      ],
      answer: 'Reasonable steps to protect personal information, and deleting or de-identifying it when no longer needed',
      explanation: 'General information, not legal advice.',
      stepId: 'privacy-act-and-breaches',
    },
    {
      id: 'sec-australian-rules-q6',
      prompt: 'For an engineer, what do ISO 27001 and SOC 2 mean in practice?',
      options: [
        'A new programming language',
        'Evidence: reviewed pull requests, access reviews and logged changes',
        'Nothing',
        'Encrypting laptops only',
      ],
      answer: 'Evidence: reviewed pull requests, access reviews and logged changes',
      explanation: 'They’re ways for a company to prove its practices to customers.',
      stepId: 'essential-eight',
    },
  ],
}
