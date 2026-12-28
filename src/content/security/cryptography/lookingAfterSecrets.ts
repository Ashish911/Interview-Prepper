import type { TechnicalTopic } from '../../../catalogue/types'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 7 (looking after secrets) and its practice question
 * Q35 (ADR-0001). Nothing here may contradict it; new facts go back into the
 * masterclass.
 */

const stack = stackVisual({
  'where-secrets-live': {
    title: 'Where a secret can live, worst to best',
    layers: [
      { id: 'git', name: 'Code, or .env in Git', note: 'never: Git keeps it forever', tone: 'rose', size: 1 },
      { id: 'front', name: 'React or a mobile app', note: 'never: users can read it', tone: 'rose', size: 0.9 },
      { id: 'image', name: 'Docker layer or build arg', note: 'never: anyone with the image extracts it', tone: 'rose', size: 0.8 },
      { id: 'env', name: 'Env vars at deploy', note: 'acceptable; can leak via crash reports', tone: 'orange', size: 0.65 },
      { id: 'manager', name: 'A secrets manager', note: 'controlled, logged, rotated', tone: 'green', size: 0.5 },
      { id: 'none', name: 'No stored secret', note: 'best: an IAM role, or OIDC', tone: 'blue', size: 0.35, focus: true },
    ],
    caption: 'Climb as high as you can.',
  },
})

export const secLookingAfterSecrets: TechnicalTopic = {
  kind: 'technical',
  id: 'looking-after-secrets',
  title: 'Looking After Secrets',
  summary: 'Where secrets belong, and what to do first when one leaks.',
  steps: [
    {
      id: 'where-secrets-live',
      heading: 'Where secrets live',
      explanation:
        'Never in source code or a `.env` file in Git, in React or a mobile app, or in a Docker image layer. Environment variables set at deploy time are acceptable, but can leak through crash reports and debug pages.\n\nA secrets manager such as **AWS Secrets Manager, SSM Parameter Store or Vault** is good. **No stored secret at all** is best.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'rotate-first',
      heading: 'Leaked? Rotate first',
      explanation:
        'If a secret reaches Git, **rotate it first**. Cleaning the history comes second, because bots scan public repositories and may find a key within minutes.\n\nPrevent repeats with secret scanning before each commit, such as Gitleaks, and GitHub push protection.',
      callout: { kind: 'watch-out', text: 'Git keeps it forever, even after you delete the file.' },
    },
  ],
  questions: [
    {
      id: 'sec-looking-after-secrets-q1',
      prompt: 'Where should production secrets live?',
      options: [
        'In a .env file in Git',
        'In the Docker image',
        'In a secrets manager, read through an IAM role; better still, no stored secret, using roles and OIDC',
        'In the React bundle, minified',
      ],
      answer: 'In a secrets manager, read through an IAM role; better still, no stored secret, using roles and OIDC',
      explanation: 'Never in Git, images or front-end code.',
      stepId: 'where-secrets-live',
    },
    {
      id: 'sec-looking-after-secrets-q2',
      prompt: 'A key was committed to a public repository an hour ago. What do you do first?',
      options: [
        'Rewrite the Git history',
        'Rotate or revoke the key',
        'Make the repository private',
        'Delete the file in a new commit',
      ],
      answer: 'Rotate or revoke the key',
      explanation: 'Bots may find it within minutes. Cleaning the history comes second.',
      stepId: 'rotate-first',
    },
    {
      id: 'sec-looking-after-secrets-q3',
      prompt: 'Is passing a secret as a Docker build argument safe?',
      options: [
        'Yes',
        'Only for private registries',
        'Yes, if the image is small',
        'No: anyone with the image can extract it',
      ],
      answer: 'No: anyone with the image can extract it',
      explanation: 'Use BuildKit secrets for builds, and a secrets manager at runtime.',
      stepId: 'where-secrets-live',
    },
    {
      id: 'sec-looking-after-secrets-q4',
      prompt: 'Which tools stop a secret being committed again?',
      options: [
        'Secret scanning before each commit, such as Gitleaks, and GitHub push protection',
        'A longer .gitignore only',
        'Code formatting',
        'A slower CI pipeline',
      ],
      answer: 'Secret scanning before each commit, such as Gitleaks, and GitHub push protection',
      explanation: 'Catch it before it lands.',
      stepId: 'rotate-first',
    },
    {
      id: 'sec-looking-after-secrets-q5',
      prompt: 'What’s the risk with environment variables set at deploy time?',
      options: [
        'None at all',
        'They can leak through crash reports and debug pages',
        'They can’t be changed',
        'They’re public on GitHub',
      ],
      answer: 'They can leak through crash reports and debug pages',
      explanation: 'Acceptable, but a secrets manager or no stored secret is better.',
      stepId: 'where-secrets-live',
    },
  ],
}
