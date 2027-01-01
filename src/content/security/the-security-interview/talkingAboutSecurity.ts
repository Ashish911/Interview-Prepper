import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, the interview playbook (an issue you've handled, common
 * mistakes, and good questions to ask them) and the hands-on practice plan's
 * legal places to practise (ADR-0001). Nothing here may contradict it; new
 * facts go back into the masterclass.
 */

const board = boardVisual({
  'a-real-issue-only': {
    title: 'Where to find a true story',
    items: [
      { id: 'perm', name: 'A permission bug', detail: 'that you found in testing', tone: 'rose', holds: '1' },
      { id: 'secret', name: 'A committed secret', tone: 'orange', holds: '2' },
      { id: 'dep', name: 'A dependency upgrade', detail: 'that you had to make', tone: 'violet', holds: '3' },
      { id: 'deploy', name: 'A deployment you locked down', tone: 'blue', holds: '4' },
      { id: 'own', name: 'Your own project', detail: 'if you have nothing yet: say so, then describe it', tone: 'green', holds: '5' },
    ],
    caption: 'Use only something that really happened.',
  },
  'common-mistakes': {
    title: 'Common mistakes',
    items: [
      { id: 'tools', name: 'Listing tools', detail: 'without saying what risk they reduce', tone: 'rose' },
      { id: 'https', name: '“We use HTTPS and JWT”', detail: 'as a complete answer', tone: 'rose' },
      { id: 'mixup', name: 'Mixing up terms', detail: 'authentication and authorisation; hashing and encryption', tone: 'rose' },
      { id: 'hundred', name: '“100% secure”', detail: 'nothing is', tone: 'rose' },
      { id: 'react', name: 'A check in React', detail: 'as the fix', tone: 'rose' },
    ],
    caption: 'Say what risk each control reduces, and what backs it up.',
  },
  'practise-legally': {
    title: 'Legal places to practise',
    items: [
      { id: 'portswigger', name: 'PortSwigger Academy', detail: 'free browser labs for injection to SSRF', tone: 'blue' },
      { id: 'juice', name: 'OWASP Juice Shop', detail: 'an unsafe Node shop you run in Docker', tone: 'orange' },
      { id: 'webgoat', name: 'OWASP WebGoat', detail: 'the same idea in Java and Spring', tone: 'violet' },
      { id: 'flaws', name: 'flaws.cloud', detail: 'AWS mistakes, one level at a time', tone: 'green' },
    ],
    caption: 'Only test systems you own or have written permission to test.',
  },
})

export const secTalkingAboutSecurity: TechnicalTopic = {
  kind: 'technical',
  id: 'talking-about-security',
  title: 'Talking About Security',
  summary: 'A true story, the mistakes to avoid, and questions to ask them.',
  steps: [
    {
      id: 'a-real-issue-only',
      heading: '“Tell me about a security issue you’ve handled”',
      explanation:
        '**Use only something that really happened.** Look for a permission bug you found in testing, a secret that was committed, a dependency you had to upgrade, or a deployment you locked down.\n\nIf you have nothing yet, say so, and describe what you did on your own project. That is honest, and it still shows how you think.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'practise-legally',
      heading: 'Make one, legally',
      explanation:
        'You remember an attack you’ve carried out yourself. PortSwigger’s Web Security Academy, OWASP Juice Shop, OWASP WebGoat and flaws.cloud are built for practice.\n\nRun the unsafe apps on your own machine only, never on a public address. Trying these attacks on someone else’s site can be a crime, even if you mean well.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'common-mistakes',
      heading: 'Common mistakes',
      explanation:
        'Listing tools without saying what risk they reduce. “We use HTTPS and JWT” as a complete answer. Mixing up authentication and authorisation, or hashing and encryption. Claiming something is “100% secure”. Suggesting a check in React as the fix.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'questions-to-ask',
      heading: 'Good questions to ask them',
      explanation:
        'How do security findings reach developers, and who decides what gets fixed first? Do you do threat modelling for new features? What happens when someone accidentally commits a secret?',
    },
  ],
  questions: [
    {
      id: 'sec-talking-about-security-q1',
      prompt: '“Tell me about a security issue you’ve handled.” You haven’t handled one at work. What do you say?',
      options: [
        'Invent a plausible one',
        'Say so, and describe what you did on your own project',
        'Change the subject',
        'Describe a famous breach as if you were there',
      ],
      answer: 'Say so, and describe what you did on your own project',
      explanation: 'Use only something that really happened. It’s honest, and still shows how you think.',
      stepId: 'a-real-issue-only',
    },
    {
      id: 'sec-talking-about-security-q2',
      prompt: 'Which is a common mistake in a security interview?',
      options: [
        'Naming the second layer',
        'Saying how you’d know it worked',
        'Claiming something is “100% secure”',
        'Giving a concrete example',
      ],
      answer: 'Claiming something is “100% secure”',
      explanation: 'Also: listing tools without the risk, and mixing up terms.',
      stepId: 'common-mistakes',
    },
    {
      id: 'sec-talking-about-security-q3',
      prompt: 'Where can you practise these attacks legally?',
      options: [
        'On any public website',
        'On your employer’s production site',
        'On labs built for it, such as PortSwigger’s Academy, Juice Shop, WebGoat and flaws.cloud',
        'On a friend’s site without asking',
      ],
      answer: 'On labs built for it, such as PortSwigger’s Academy, Juice Shop, WebGoat and flaws.cloud',
      explanation: 'Only test systems you own or have written permission to test.',
      stepId: 'practise-legally',
    },
    {
      id: 'sec-talking-about-security-q4',
      prompt: 'Which is a good question to ask the interviewer?',
      options: [
        'Do you ever get hacked?',
        'What happens when someone accidentally commits a secret?',
        'Is security someone else’s job here?',
        'Can I skip code review?',
      ],
      answer: 'What happens when someone accidentally commits a secret?',
      explanation: 'Also: how findings reach developers, and whether they threat model new features.',
      stepId: 'questions-to-ask',
    },
    {
      id: 'sec-talking-about-security-q5',
      prompt: 'You run OWASP Juice Shop to practise. Where should it run?',
      options: ['On a public cloud address', 'On your own machine only', 'On your employer’s network', 'Anywhere'],
      answer: 'On your own machine only',
      explanation: 'It’s deliberately unsafe. Never put it on a public address.',
      stepId: 'practise-legally',
    },
  ],
}
