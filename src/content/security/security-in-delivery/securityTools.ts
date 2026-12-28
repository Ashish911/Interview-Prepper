import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 14 (building security into delivery: what each tool
 * finds and misses, and where to run them) and its practice question Q58
 * (ADR-0001). Nothing here may contradict it; new facts go back into the
 * masterclass.
 */

const board = boardVisual({
  'what-each-tool-finds': {
    title: 'What each check finds, and misses',
    items: [
      { id: 'secrets', name: 'Secret scanning', detail: 'keys in code and history; misses secrets with no pattern', mark: 'Gitleaks', tone: 'blue' },
      { id: 'sast', name: 'SAST', detail: 'injection, unsafe functions; misses permission and logic bugs', mark: 'Semgrep', tone: 'violet' },
      { id: 'sca', name: 'SCA', detail: 'known bugs in libraries; misses brand-new malicious ones', mark: 'Dependabot', tone: 'orange' },
      { id: 'dast', name: 'DAST', detail: 'missing headers, some XSS; misses complex flows', mark: 'ZAP', tone: 'green' },
      { id: 'own', name: 'Your own tests', detail: 'broken access rules; misses what you didn’t think of', mark: 'JUnit', tone: 'rose' },
    ],
    caption: 'And container and infrastructure scanning (Trivy, Checkov), and people: a penetration test.',
  },
})

const timeline = timelineVisual({
  'where-to-run-them': {
    title: 'Where to run them',
    ends: ['commit', 'release'],
    events: [
      { id: 'commit', at: 0.08, label: 'Before commit', detail: 'secrets, lint: seconds', tone: 'blue' },
      { id: 'pr', at: 0.38, label: 'Each pull request', detail: 'SAST, SCA, your tests', tone: 'violet' },
      { id: 'night', at: 0.66, label: 'Every night', detail: 'image rescans, DAST', tone: 'orange' },
      { id: 'release', at: 0.92, label: 'Big release', detail: 'threat model, pen test', tone: 'rose' },
    ],
    caption: 'On pull requests, block only on serious new findings.',
  },
})

export const secSecurityTools: TechnicalTopic = {
  kind: 'technical',
  id: 'security-tools',
  title: 'Security Tools',
  summary: 'What each scanner finds, what it misses, and where it runs.',
  steps: [
    {
      id: 'what-each-tool-finds',
      heading: 'What each tool finds and misses',
      explanation:
        'Fixing a problem in design takes a conversation; after release it can take an incident. So check a little at every step, and let tools do the repetitive part.\n\n**SAST** reads your source code, **DAST** tests the running app from outside, and **SCA** finds known bugs in your dependencies.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'weakest-where-risk-is-highest',
      heading: 'Weakest where it matters most',
      explanation:
        'Access control and business logic depend on your rules, so no scanner reliably finds them. **Tools are weakest where the risk is highest.**\n\nThose need your own tests and human review.',
      callout: { kind: 'key-idea', text: 'None of SAST, DAST or SCA reliably finds broken access control.' },
    },
    {
      id: 'where-to-run-them',
      heading: 'Where to run them',
      explanation:
        'Before commit: secret scanning and linting, in a few seconds. On each pull request: static analysis, a dependency scan and your security tests. Every night: image rescans and a dynamic scan of the test site.\n\nBefore a big release: a threat model review, and a penetration test for high-risk features.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'sec-security-tools-q1',
      prompt: 'What do SAST, DAST and SCA each do?',
      options: [
        'They are three names for the same scanner',
        'SAST reads source code, DAST tests the running app from outside, SCA finds known bugs in dependencies',
        'SAST tests the running app, DAST reads code, SCA scans containers',
        'All three test access control',
      ],
      answer: 'SAST reads source code, DAST tests the running app from outside, SCA finds known bugs in dependencies',
      explanation: 'None of them reliably finds broken access control.',
      stepId: 'what-each-tool-finds',
    },
    {
      id: 'sec-security-tools-q2',
      prompt: 'Which finds broken access rules best?',
      options: ['SAST', 'DAST', 'SCA', 'Your own security tests'],
      answer: 'Your own security tests',
      explanation: 'Only you know who should be refused.',
      stepId: 'weakest-where-risk-is-highest',
    },
    {
      id: 'sec-security-tools-q3',
      prompt: 'Why can’t dependency scanning catch a brand-new malicious release?',
      options: [
        'It only knows bugs already reported',
        'It doesn’t read package.json',
        'It runs too late',
        'It only scans Java',
      ],
      answer: 'It only knows bugs already reported',
      explanation: 'That’s why waiting a few days before new releases helps.',
      stepId: 'what-each-tool-finds',
    },
    {
      id: 'sec-security-tools-q4',
      prompt: 'Where does secret scanning belong first?',
      options: ['Before each commit', 'Every night', 'Before a big release', 'After an incident'],
      answer: 'Before each commit',
      explanation: 'It takes seconds, and a secret caught there never reaches Git.',
      stepId: 'where-to-run-them',
    },
    {
      id: 'sec-security-tools-q5',
      prompt: 'Should every scanner finding block a pull request?',
      options: [
        'Yes, all of them',
        'Only serious new findings',
        'None of them',
        'Only DAST findings',
      ],
      answer: 'Only serious new findings',
      explanation: 'Block only on serious new findings, and track the rest.',
      stepId: 'where-to-run-them',
    },
  ],
}
