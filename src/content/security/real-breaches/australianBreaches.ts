import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 15 (real breaches: Optus and Medibank) and its
 * practice question Q60 (ADR-0001). Both causes are allegations from court
 * filings, still before the courts at last report, so they are told as
 * allegations. Nothing here may contradict the masterclass; new facts go back
 * into it.
 */

const board = boardVisual({
  'optus': {
    title: 'Optus, 2022: 9.5 million people',
    items: [
      { id: 'bug', name: 'A 2018 coding error', detail: 'broke access control on an API', tone: 'rose', holds: '18' },
      { id: 'exposed', name: 'Exposed, then unused', detail: 'left on the internet', tone: 'orange', holds: '?' },
      { id: 'fixed', name: 'Fixed on the main site', detail: 'in 2021, but missed here', tone: 'violet', holds: '21' },
    ],
    caption: 'Test that access is refused. Search for copies of a bug you fix. Switch off what you don’t use.',
  },
  'medibank': {
    title: 'Medibank, 2022: 520 GB of data',
    items: [
      { id: 'password', name: 'A saved work password', detail: 'stolen from a contractor’s home computer', tone: 'rose', holds: 'PW' },
      { id: 'vpn', name: 'No second factor', detail: 'on the VPN', tone: 'orange', holds: '1F' },
      { id: 'alerts', name: 'Alerts not acted on', detail: 'raised, then not escalated for weeks', tone: 'violet', holds: '!' },
    ],
    caption: 'Second factor everywhere, small admin rights, and alerts that someone owns.',
  },
})

export const secAustralianBreaches: TechnicalTopic = {
  kind: 'technical',
  id: 'australian-breaches',
  title: 'Optus and Medibank',
  summary: 'Two Australian breaches from ordinary gaps, and what each one teaches.',
  steps: [
    {
      id: 'optus',
      heading: 'Optus, 2022',
      explanation:
        'Most large breaches come from ordinary gaps someone could have closed earlier. Learn two or three well enough to tell in a minute.\n\nAt Optus, **regulators allege** that a coding error in 2018 broke the access control on an API. It was later exposed to the internet and left unused. The same error was fixed on the main site in 2021, but missed here.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'medibank',
      heading: 'Medibank, 2022',
      explanation:
        'At Medibank, **the regulator alleges** that a contractor’s saved work password was stolen from a home computer. The VPN didn’t ask for a second factor, and alerts weren’t acted on.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'say-alleges',
      heading: 'Say “the regulator alleges”',
      explanation:
        'Both causes are allegations from court filings, and both cases were still before the courts at last report. In an interview, say “the regulator alleges”.\n\nA good answer: what went wrong, then what you’d have done differently. For Optus: test refused access automatically, search for copies of any bug you fix, and keep an inventory so unused APIs are switched off.',
      callout: { kind: 'key-idea', text: 'Name the lesson, not only the headline.' },
    },
  ],
  questions: [
    {
      id: 'sec-australian-breaches-q1',
      prompt: 'Describe the Optus breach and what you’d have done differently.',
      options: [
        'A DDoS attack; add more servers',
        'The regulator alleges a coding error left an API without working access control, and an unused copy stayed exposed; test refused access, search for copies of fixed bugs, and keep an inventory',
        'A phishing email; train staff',
        'A stolen laptop; encrypt disks',
      ],
      answer: 'The regulator alleges a coding error left an API without working access control, and an unused copy stayed exposed; test refused access, search for copies of fixed bugs, and keep an inventory',
      explanation: 'Say “the regulator alleges”: the case was still before the courts at last report.',
      stepId: 'say-alleges',
    },
    {
      id: 'sec-australian-breaches-q2',
      prompt: 'At Medibank, what does the regulator allege the VPN lacked?',
      options: ['Encryption', 'A second factor', 'A firewall', 'Logging'],
      answer: 'A second factor',
      explanation: 'A contractor’s saved password was enough.',
      stepId: 'medibank',
    },
    {
      id: 'sec-australian-breaches-q3',
      prompt: 'The Optus bug was fixed on the main site in 2021. Why did it still matter?',
      options: [
        'The fix was reverted',
        'The same error was missed on another API, which stayed exposed',
        'The fix introduced a new bug',
        'It didn’t matter',
      ],
      answer: 'The same error was missed on another API, which stayed exposed',
      explanation: 'When you fix a bug, search for its copies.',
      stepId: 'optus',
    },
    {
      id: 'sec-australian-breaches-q4',
      prompt: 'How should you describe the causes of Optus and Medibank in an interview?',
      options: [
        'As proven facts',
        'As “the regulator alleges”, since they come from court filings',
        'As rumours',
        'Don’t mention them',
      ],
      answer: 'As “the regulator alleges”, since they come from court filings',
      explanation: 'Both were still before the courts at last report.',
      stepId: 'say-alleges',
    },
    {
      id: 'sec-australian-breaches-q5',
      prompt: 'Which lesson comes from Medibank?',
      options: [
        'Use UUIDs',
        'Second factor everywhere, small admin rights, and alerts that someone owns',
        'Pin GitHub Actions',
        'Use Argon2id',
      ],
      answer: 'Second factor everywhere, small admin rights, and alerts that someone owns',
      explanation: 'The warnings existed; nobody acted on them in time.',
      stepId: 'medibank',
    },
  ],
}
