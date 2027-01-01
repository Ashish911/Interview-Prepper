import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 15 (real breaches and what they teach, and three
 * patterns to notice) (ADR-0001). The masterclass took Log4Shell, xz Utils,
 * Capital One and Equifax from general knowledge, without looking them up.
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'code-you-didn-t-write': {
    title: 'Other people’s code',
    items: [
      { id: 'tanstack', name: 'TanStack, 2026', detail: 'a stranger’s PR poisoned the release build', mark: 'SPLIT BUILDS', tone: 'rose' },
      { id: 'react2shell', name: 'React2Shell, 2025', detail: 'code run without logging in', mark: 'PATCH FAST', tone: 'orange' },
      { id: 'log4shell', name: 'Log4Shell, 2021', detail: 'a logged string fetched and ran remote code', mark: 'SBOM', tone: 'violet' },
      { id: 'xz', name: 'xz Utils, 2024', detail: 'two years earning trust, then a back door', mark: 'BE CURIOUS', tone: 'blue' },
    ],
    caption: 'An engineer noticed xz because logins were half a second slow.',
  },
  'cloud-and-patching': {
    title: 'Settings and patches',
    items: [
      { id: 'capone', name: 'Capital One, 2019', detail: 'SSRF got the server’s credentials; its role read too much', mark: 'IMDSv2', tone: 'orange', holds: '100M' },
      { id: 'equifax', name: 'Equifax, 2017', detail: 'a known Struts bug unpatched for months; monitoring blind', mark: 'INVENTORY', tone: 'rose', holds: '147M' },
    ],
    caption: 'An expired certificate had blinded Equifax’s monitoring tool. Monitor the monitoring.',
  },
  'three-patterns': {
    title: 'Three patterns to notice',
    items: [
      { id: 'forgotten', name: 'Forgotten things', detail: 'old APIs, unpatched libraries, unused accounts', tone: 'violet', holds: '1' },
      { id: 'power', name: 'Too much power in one place', detail: 'one password, role or pipeline opened everything', tone: 'rose', holds: '2' },
      { id: 'slow', name: 'Slow noticing', detail: 'the warnings existed; nobody owned acting on them', tone: 'orange', holds: '3' },
    ],
    caption: 'Ordinary gaps, every time.',
  },
})

export const secBreachesThatTeach: TechnicalTopic = {
  kind: 'technical',
  id: 'breaches-that-teach',
  title: 'Breaches That Teach',
  summary: 'Supply chain, cloud and patching breaches, and the three patterns behind them.',
  steps: [
    {
      id: 'code-you-didn-t-write',
      heading: 'Code you didn’t write',
      explanation:
        '**TanStack** (2026): separate untrusted builds from releases, and wait before installing new versions. **React2Shell** (2025): know what you run, and be able to patch within hours. **Log4Shell** (2021): data must never become code, and an SBOM tells you where a library is used.\n\n**xz Utils** (2024): open source trust can be attacked, so be curious about odd behaviour.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cloud-and-patching',
      heading: 'Settings and patches',
      explanation:
        '**Capital One** (2019, about 100 million people): SSRF through a misconfigured firewall got the server’s cloud credentials, and its role could read far too much storage. Least-privilege roles and IMDSv2.\n\n**Equifax** (2017, about 147 million): a known Struts bug wasn’t patched for months. Keep an inventory, set patch deadlines, and monitor the monitoring.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'three-patterns',
      heading: 'Three patterns',
      explanation:
        '**Forgotten things**: old APIs, unpatched libraries and unused accounts appear again and again. **Too much power in one place**: one password, role or pipeline opened everything. **Slow noticing**: the warnings often existed, and nobody was responsible for acting on them.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-breaches-that-teach-q1',
      prompt: 'Which two controls answer the Capital One breach?',
      options: [
        'Argon2id and passkeys',
        'Least-privilege roles and IMDSv2',
        'CSP and SameSite',
        'Lockfiles and SBOMs',
      ],
      answer: 'Least-privilege roles and IMDSv2',
      explanation: 'SSRF got the server’s credentials, and its role could read far too much.',
      stepId: 'cloud-and-patching',
    },
    {
      id: 'sec-breaches-that-teach-q2',
      prompt: 'What was the lesson of Log4Shell?',
      options: [
        'Logs should be encrypted',
        'Data must never become code, and an SBOM tells you where a library is used',
        'Java is unsafe',
        'Turn off logging',
      ],
      answer: 'Data must never become code, and an SBOM tells you where a library is used',
      explanation: 'A logged string fetched and ran remote code.',
      stepId: 'code-you-didn-t-write',
    },
    {
      id: 'sec-breaches-that-teach-q3',
      prompt: 'How was the xz Utils back door noticed?',
      options: [
        'A scanner flagged it',
        'An engineer noticed logins were half a second slow',
        'The attacker confessed',
        'A CVE was published first',
      ],
      answer: 'An engineer noticed logins were half a second slow',
      explanation: 'Be curious about odd behaviour.',
      stepId: 'code-you-didn-t-write',
    },
    {
      id: 'sec-breaches-that-teach-q4',
      prompt: 'Equifax’s monitoring tool missed the attack. Why?',
      options: [
        'It was never installed',
        'An expired certificate had blinded it',
        'It was too noisy',
        'It only watched Windows',
      ],
      answer: 'An expired certificate had blinded it',
      explanation: 'Monitor the monitoring.',
      stepId: 'cloud-and-patching',
    },
    {
      id: 'sec-breaches-that-teach-q5',
      prompt: 'Which pattern do old APIs, unpatched libraries and unused accounts show?',
      options: ['Slow noticing', 'Forgotten things', 'Too much power in one place', 'Bad luck'],
      answer: 'Forgotten things',
      explanation: 'They appear again and again.',
      stepId: 'three-patterns',
    },
  ],
}
