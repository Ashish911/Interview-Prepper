import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/CI:CD/System Design Masterclass 17 —
 * CI CD and deployments.md, sections "The pipeline" and "Continuous
 * integration" (ADR-0001). Nothing here may contradict it; new facts go back
 * into it.
 */

const pr: FlowNode = { id: 'pr', name: 'PR', sub: 'checks', tone: 'violet' }
const artefact: FlowNode = { id: 'artefact', name: 'Image', sub: 'signed', holds: 'sha:9f', tone: 'orange' }
const staging: FlowNode = { id: 'staging', name: 'Staging', holds: 'sha:9f', tone: 'blue' }
const canary: FlowNode = { id: 'canary', name: 'Canary', holds: 'sha:9f', tone: 'blue' }
const prod: FlowNode = { id: 'prod', name: 'Prod', holds: 'sha:9f', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  pipeline: {
    title: 'Build once, promote',
    nodes: [pr, artefact, staging, canary, prod],
    arrows: [
      { from: 'pr', to: 'artefact', label: 'merge: build once' },
      { from: 'artefact', to: 'staging', label: 'deploy digest' },
      { from: 'staging', to: 'canary', label: 'gate' },
      { from: 'canary', to: 'prod', label: 'healthy: roll out', tone: 'green' },
    ],
    caption: 'The same image digest moves from staging to production; only configuration differs.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  definitions: {
    title: 'Delivery vs deployment',
    sides: [{ name: 'Delivery', holds: 'ready', tone: 'blue' }, { name: 'Deployment', holds: 'auto', tone: 'green' }],
    rows: [
      { id: 'ci', label: 'CI underneath', values: ['Merge often, test all', 'Merge often, test all'] },
      { id: 'build', label: 'A passing build is', values: ['Releasable', 'Released'] },
      { id: 'who', label: 'Production push', values: ['A person decides', 'Automatic'] },
    ],
    caption: 'Both aim at small, frequent, low-risk releases.',
  },
})

const board = boardVisual({
  dora: {
    title: 'DORA metrics',
    items: [
      { id: 'freq', name: 'Deployment frequency', detail: 'Elite: on demand, many a day', mark: 'SPEED', tone: 'green', markTone: 'green' },
      { id: 'lead', name: 'Lead time for changes', mark: 'SPEED', tone: 'green', markTone: 'green' },
      { id: 'cfr', name: 'Change failure rate', mark: 'STABILITY', tone: 'blue', markTone: 'blue' },
      { id: 'restore', name: 'Time to restore', mark: 'STABILITY', tone: 'blue', markTone: 'blue' },
    ],
    caption: 'Small changes are easier to verify and undo, so speed and stability rise together.',
  },
  'fast-ci': {
    title: 'Fast, trusted CI',
    items: [
      { id: 'feedback', name: 'PR feedback', detail: 'Main always green', mark: '< 10 MIN', tone: 'green', markTone: 'green' },
      { id: 'trunk', name: 'Trunk-based', detail: 'Branches live hours to a day or two', tone: 'blue' },
      { id: 'checks', name: 'Required checks', detail: 'Build, tests, lint, types, scans, review', tone: 'violet' },
      { id: 'speed', name: 'Speed', detail: 'Cache, parallelise, affected-only', tone: 'orange' },
    ],
    caption: 'A broken build is the team’s top priority.',
  },
})

export const pipelineAndCi: TechnicalTopic = {
  kind: 'technical',
  id: 'pipeline-and-ci',
  title: 'The Pipeline and CI',
  summary: 'CI vs delivery vs deployment, build once and promote, DORA metrics, and fast, trusted continuous integration.',
  steps: [
    {
      id: 'definitions',
      heading: 'CI vs CD vs CD',
      explanation:
        'The goal is small, frequent, low-risk releases. **Continuous integration**: every change is merged to main often and automatically built and tested. **Continuous delivery**: every passing build is *releasable*; a person decides when. **Continuous deployment**: every passing build goes to production automatically.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'pipeline',
      heading: 'Build once, promote everywhere',
      explanation:
        'PR checks (build, unit tests, lint, SAST, dependency scan) → merge → **build the artefact once** (a container image, signed and tagged with the git SHA) → staging (integration, contract, E2E, smoke) → a gate → canary → full rollout, or automatic rollback on an SLO regression.\n\nThe **exact same image digest** moves to production. Rebuilding per environment means production runs something you never tested.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'dora',
      heading: 'DORA metrics',
      explanation:
        'Delivery performance in four numbers: **deployment frequency**, **lead time for changes**, **change failure rate**, and **time to restore service**. Elite teams deploy on demand, many times a day, with low failure rates, because small changes are easier to verify and undo.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'fast-ci',
      heading: 'Fast, trusted CI',
      explanation:
        'Aim for PR feedback in **under about 10 minutes**, keep main always green, and treat a broken build as the team’s top priority.\n\n**Trunk-based development**: short-lived branches merged into main within hours to a day or two; unfinished features hide behind flags. **Required checks** before merge: build, tests, lint, types, security scans, review. **Speed**: cache dependencies, run suites in parallel, run only affected modules in monorepos (Nx, Gradle build cache, Turborepo), push slow suites to after merge.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'supply-chain',
      heading: 'Reproducible and secure builds',
      explanation:
        '**Reproducible**: pinned versions and lockfiles, build containers. **Supply chain**: generate an SBOM, scan dependencies and images, sign artefacts (Sigstore cosign), and use **OIDC from CI to the cloud** instead of stored keys.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `permissions: { contents: read, id-token: write }
steps:
  - run: ./mvnw -B verify          # unit + Testcontainers integration tests
  - uses: aws-actions/configure-aws-credentials@v4
    if: github.ref == 'refs/heads/main'
    with: { role-to-assume: arn:aws:iam::123456789012:role/ci-deploy, aws-region: ap-southeast-2 }
  - run: ./scripts/build-and-push-image.sh \${{ github.sha }}
    if: github.ref == 'refs/heads/main'`,
      },
    },
  ],
  questions: [
    {
      id: 'ci-delivery',
      prompt: 'What separates continuous delivery from continuous deployment?',
      options: [
        'In delivery a person decides when to release; in deployment every passing build ships automatically',
        'Delivery has no tests',
        'Deployment has no CI',
        'They are the same',
      ],
      answer: 'In delivery a person decides when to release; in deployment every passing build ships automatically',
      explanation: 'In both, every passing build is releasable.',
      stepId: 'definitions',
    },
    {
      id: 'ci-build-once',
      prompt: 'Why build the artefact once and promote it?',
      options: [
        'Rebuilding per environment means production runs something you never tested',
        'Builds are expensive',
        'Staging can’t run images',
        'Signing only works once',
      ],
      answer: 'Rebuilding per environment means production runs something you never tested',
      explanation: 'Promote the same image digest; only configuration differs.',
      stepId: 'pipeline',
    },
    {
      id: 'ci-dora',
      prompt: 'Which is a DORA metric?',
      options: ['Change failure rate', 'Lines of code per day', 'Number of microservices', 'Test coverage'],
      answer: 'Change failure rate',
      explanation: 'Also deployment frequency, lead time for changes and time to restore.',
      stepId: 'dora',
    },
    {
      id: 'ci-feedback',
      prompt: 'Roughly how fast should PR feedback be?',
      options: ['Under about 10 minutes', 'Under an hour', 'Overnight', 'Within a week'],
      answer: 'Under about 10 minutes',
      explanation: 'CI only works if it’s fast and trusted.',
      stepId: 'fast-ci',
    },
    {
      id: 'ci-trunk',
      prompt: 'In trunk-based development, how is unfinished work merged safely?',
      options: ['Hidden behind feature flags', 'Kept on a long-running branch', 'Merged without tests', 'Committed straight to production'],
      answer: 'Hidden behind feature flags',
      explanation: 'Branches live hours to a day or two.',
      stepId: 'fast-ci',
    },
    {
      id: 'ci-oidc',
      prompt: 'How should CI get credentials for AWS?',
      options: ['OIDC federation to an IAM role', 'Stored access keys', 'A shared admin password', 'The developer’s laptop'],
      answer: 'OIDC federation to an IAM role',
      explanation: 'No long-lived keys stored in CI.',
      stepId: 'supply-chain',
    },
  ],
}
