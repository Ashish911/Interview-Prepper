import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 9 (harden the pipeline, and check that what you deploy
 * is what you built) and its practice questions Q44 and Q45 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'pipeline-rules': {
    title: 'Pipeline rules',
    items: [
      { id: 'oidc', name: 'OIDC, not stored keys', detail: 'trust one repository and branch, not repo:my-org/*', tone: 'blue', holds: 'ID' },
      { id: 'prt', name: 'Avoid pull_request_target', detail: 'with fork code, it runs strangers’ code with your secrets', tone: 'rose', holds: 'PR' },
      { id: 'env', name: 'No event text in run:', detail: 'a PR title there is command injection; use env:', tone: 'orange', holds: '$' },
      { id: 'main', name: 'Protect main', detail: 'reviews and passing checks; no force pushes', tone: 'violet', holds: 'M' },
      { id: 'mfa', name: 'Two-factor everywhere', detail: 'GitHub, npm and AWS', tone: 'green', holds: '2F' },
    ],
    caption: 'The pipeline holds the keys to production.',
  },
  'deploy-what-you-built': {
    title: 'What you deploy is what you built',
    items: [
      { id: 'sign', name: 'Sign images', detail: 'with Cosign, for example', tone: 'blue', holds: 'SIG' },
      { id: 'digest', name: 'Deploy by digest', detail: 'image@sha256:..., not a tag that can be moved', tone: 'green', holds: '#' },
      { id: 'prov', name: 'Provenance', detail: 'says which workflow built a file: helps, isn’t proof', tone: 'orange', holds: '?' },
    ],
    caption: 'The TanStack versions came from the project’s own trusted publishing setup.',
  },
})

export const secHardeningThePipeline: TechnicalTopic = {
  kind: 'technical',
  id: 'hardening-the-pipeline',
  title: 'Hardening the Pipeline',
  summary: 'Read-only by default, pinned by SHA, OIDC to the cloud, signed by digest.',
  steps: [
    {
      id: 'a-hardened-workflow',
      heading: 'A hardened workflow',
      explanation:
        'Permissions are read-only unless a job asks for more. Actions are pinned by **full commit SHA**, because a tag can be moved to different code. Installs skip scripts, and only the deploy job, on `main`, may log in to AWS.\n\nThe `production` environment can require a person to approve.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `permissions:
  contents: read                      # read-only unless a job asks for more

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@FULL_COMMIT_SHA    # a tag can be moved, a SHA can't
        with:
          persist-credentials: false
      - run: npm ci --ignore-scripts
      - run: npm test

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production           # can require a person to approve
    permissions:
      contents: read
      id-token: write                 # only this job may log in to AWS
    steps:
      - uses: aws-actions/configure-aws-credentials@FULL_COMMIT_SHA
        with:
          role-to-assume: arn:aws:iam::111122223333:role/shop-deploy
          aws-region: ap-southeast-2`,
      },
    },
    {
      id: 'pipeline-rules',
      heading: 'Rules around it',
      explanation:
        'Use **OIDC**, not stored AWS keys, and in the AWS trust policy name the exact repository and branch or environment. Avoid `pull_request_target` with code from forks.\n\nDon’t paste event text into scripts: a pull request title inside `run:` is command injection, so pass it through `env:` first.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'deploy-what-you-built',
      heading: 'Deploy what you built',
      explanation:
        'Sign container images and deploy by **digest**, not by a tag that can be moved.\n\nProvenance records say which workflow built a file. They help, but they aren’t proof of safety: the TanStack versions came from the project’s own trusted publishing setup.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-hardening-the-pipeline-q1',
      prompt: 'Why pin a GitHub Action to a commit SHA?',
      options: [
        'It’s faster to download',
        'A tag can be moved to different code; a full commit SHA can’t',
        'GitHub requires it',
        'SHAs are shorter',
      ],
      answer: 'A tag can be moved to different code; a full commit SHA can’t',
      explanation: 'You always run what you reviewed.',
      stepId: 'a-hardened-workflow',
    },
    {
      id: 'sec-hardening-the-pipeline-q2',
      prompt: 'How should GitHub Actions log in to AWS?',
      options: [
        'An access key in a repository secret',
        'The root account’s keys',
        'With OIDC, a role limited to one repository and branch or environment',
        'A key in the workflow file',
      ],
      answer: 'With OIDC, a role limited to one repository and branch or environment',
      explanation: 'AWS trusts a short-lived token from GitHub, so there’s no stored key to steal.',
      stepId: 'pipeline-rules',
    },
    {
      id: 'sec-hardening-the-pipeline-q3',
      prompt: 'A workflow runs `echo "${{ github.event.pull_request.title }}"` in `run:`. What’s wrong?',
      options: [
        'Nothing',
        'The title is command injection; pass it through env: first',
        'echo is slow',
        'Titles can’t contain quotes',
      ],
      answer: 'The title is command injection; pass it through env: first',
      explanation: 'Whoever opens the pull request writes the title.',
      stepId: 'pipeline-rules',
    },
    {
      id: 'sec-hardening-the-pipeline-q4',
      prompt: 'Why deploy `image@sha256:...` rather than `image:latest`?',
      options: [
        'Digests are smaller',
        'A tag can be moved to a swapped image; a digest can’t',
        'Kubernetes requires digests',
        'Tags are deprecated',
      ],
      answer: 'A tag can be moved to a swapped image; a digest can’t',
      explanation: 'Sign images too, with Cosign for example.',
      stepId: 'deploy-what-you-built',
    },
    {
      id: 'sec-hardening-the-pipeline-q5',
      prompt: 'An AWS trust policy for GitHub OIDC allows `repo:my-org/*`. What’s the risk?',
      options: [
        'None',
        'Any repository in the organisation can assume the deploy role',
        'Only forks can deploy',
        'Deploys get slower',
      ],
      answer: 'Any repository in the organisation can assume the deploy role',
      explanation: 'Name the exact repository and branch or environment.',
      stepId: 'pipeline-rules',
    },
    {
      id: 'sec-hardening-the-pipeline-q6',
      prompt: 'A package has provenance from a trusted workflow. Is it safe?',
      options: [
        'Yes, provenance proves it',
        'Provenance helps, but it isn’t proof of safety',
        'Only if it’s signed by npm',
        'Yes, if it has many downloads',
      ],
      answer: 'Provenance helps, but it isn’t proof of safety',
      explanation: 'The TanStack versions came from the project’s own trusted publishing setup.',
      stepId: 'deploy-what-you-built',
    },
  ],
}
