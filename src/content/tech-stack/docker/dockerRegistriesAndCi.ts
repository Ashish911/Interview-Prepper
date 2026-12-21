import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 8 and
 * the interview playbook, with Questions from its interview bank, Q55–60
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  'build-once': {
    title: 'Build once, deploy everywhere',
    nodes: [
      { id: 'ci', name: 'CI', sub: 'build + scan', tone: 'blue' },
      { id: 'registry', name: 'Registry', holds: ':a1b2c3', tone: 'violet' },
      { id: 'test', name: 'Test env', tone: 'green' },
      { id: 'prod', name: 'Production', tone: 'orange' },
    ],
    arrows: [
      { from: 'ci', to: 'registry', label: 'push, tagged with the SHA' },
      { from: 'registry', to: 'test', label: 'same image' },
      { from: 'registry', to: 'prod', label: 'same image, new config' },
    ],
    caption: 'Rebuilding per environment breaks the guarantee that what you tested is what you ship.',
  },
})

const board = boardVisual({
  registries: {
    title: 'Registries',
    items: [
      { id: 'hub', name: 'Docker Hub', detail: 'Public; pulls rate-limited: mirror for CI', tone: 'blue' },
      { id: 'ecr', name: 'Amazon ECR', detail: 'IAM auth, scan on push, lifecycle rules', tone: 'orange' },
      { id: 'gar', name: 'Artifact Registry', detail: 'Google’s; replaces Container Registry', tone: 'green' },
      { id: 'ghcr', name: 'ghcr.io', detail: 'Handy with GitHub Actions', tone: 'violet' },
    ],
    caption: 'Turn on tag immutability so a tag can’t be overwritten.',
  },
  tagging: {
    title: 'Tagging strategy',
    items: [
      { id: 'sha', name: 'Git SHA on every build', detail: 'Immutable, traceable to a commit', mark: 'ALWAYS', markTone: 'green', tone: 'green' },
      { id: 'semver', name: 'Semver on releases', detail: '1.4.2', tone: 'blue' },
      { id: 'latest', name: 'Deploying latest', detail: 'You can’t tell what runs; rollbacks are guesswork', mark: 'AVOID', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'An immutable SHA tag makes rollback a matter of pointing at the previous one.',
  },
  'where-next': {
    title: 'Where containers run',
    items: [
      { id: 'vm', name: 'A VM with Compose', detail: 'Side projects, demos', tone: 'paper' },
      { id: 'cloudrun', name: 'Cloud Run, ECS Express', detail: 'Stateless HTTP on a budget', tone: 'green' },
      { id: 'fargate', name: 'ECS on Fargate', detail: 'Containers on AWS without Kubernetes', tone: 'orange' },
      { id: 'k8s', name: 'EKS, GKE, AKS', detail: 'Many services, platform teams', tone: 'violet' },
    ],
    caption: 'The Kubernetes Module picks up from here; the AWS and GCP Modules show the cheapest way to run an image.',
  },
})

export const dockerRegistriesAndCi: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-registries-and-ci',
  title: 'Registries, CI and the Path to Production',
  summary: 'Build once and promote, registries, a GitHub Actions pipeline with OIDC, tagging, and where to run.',
  steps: [
    {
      id: 'build-once',
      heading: 'Build once',
      explanation:
        'CI builds the image **once**, tags it with the commit SHA, scans it, and pushes it to a registry. Every environment deploys that same image with different configuration.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'registries',
      heading: 'Registries',
      explanation:
        'Docker Hub’s anonymous and free-tier pulls are **rate-limited**, so mirror base images for CI. ECR and Artifact Registry are private, IAM-authenticated, and scan images for vulnerabilities.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pipeline',
      heading: 'A GitHub Actions pipeline',
      explanation:
        '`id-token: write` lets the workflow assume a cloud role through **OIDC**: no long-lived keys stored as secrets. Buildx pushes the SHA-tagged image and shares its cache with later runs. Check action versions when you set this up; they move faster than any doc.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `name: build
on: { push: { branches: [main] } }
permissions: { id-token: write, contents: read }   # OIDC: no stored keys
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with: { role-to-assume: arn:aws:iam::123456789012:role/ci, aws-region: ap-southeast-2 }
      - uses: aws-actions/amazon-ecr-login@v2
      - uses: docker/setup-buildx-action@v3
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: 123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/orders-api:\${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max`,
      },
    },
    {
      id: 'tagging',
      heading: 'Tagging',
      explanation:
        'Tag every build with the git SHA, add a semantic version on releases, and never deploy `latest`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'where-next',
      heading: 'Where containers run next',
      explanation:
        'From a single VM with Compose, through serverless containers (Cloud Run, ECS Express Mode) and ECS on Fargate, to Kubernetes for many services and platform teams.\n\nTo debug a container that keeps dying: `docker ps -a` for the exit code, `logs`, `inspect` for OOMKilled, then `exec` or `debug`, then reproduce with the same tag.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'docker-ci-rebuild',
      prompt: 'Why not rebuild the image separately for each environment?',
      options: ['It breaks the guarantee that what you tested is what you ship', 'Builds are expensive', 'Registries forbid it', 'Tags would clash'],
      answer: 'It breaks the guarantee that what you tested is what you ship',
      explanation: 'Build once; vary only configuration.',
      stepId: 'build-once',
    },
    {
      id: 'docker-ci-hub',
      prompt: 'CI builds fail intermittently pulling base images from Docker Hub. Why, and what helps?',
      options: ['Anonymous pulls are rate-limited; mirror base images', 'Docker Hub is down; retry', 'The tag is wrong', 'Images are too big'],
      answer: 'Anonymous pulls are rate-limited; mirror base images',
      explanation: 'Or authenticate, or pull through your own registry.',
      stepId: 'registries',
    },
    {
      id: 'docker-ci-oidc',
      prompt: 'What does id-token: write give a GitHub Actions workflow?',
      options: ['OIDC to assume a cloud role without long-lived keys', 'Write access to the repo', 'A Docker Hub token', 'Permission to push tags'],
      answer: 'OIDC to assume a cloud role without long-lived keys',
      explanation: 'No access keys stored as secrets.',
      stepId: 'pipeline',
    },
    {
      id: 'docker-ci-sha',
      prompt: 'What should every CI image be tagged with?',
      options: ['The git commit SHA', 'latest', 'The build date only', 'The branch name only'],
      answer: 'The git commit SHA',
      explanation: 'Immutable and traceable to a commit.',
      stepId: 'tagging',
    },
    {
      id: 'docker-ci-latest',
      prompt: 'Why avoid deploying latest?',
      options: ['You can’t tell what’s running, and rollbacks are guesswork', 'It is slower to pull', 'It is always unscanned', 'Kubernetes rejects it'],
      answer: 'You can’t tell what’s running, and rollbacks are guesswork',
      explanation: 'latest moves with every push.',
      stepId: 'tagging',
    },
    {
      id: 'docker-ci-cloudrun',
      prompt: 'Which suits a stateless HTTP service on a tight budget?',
      options: ['Cloud Run or ECS Express Mode', 'A Kubernetes cluster', 'EKS with three node groups', 'Bare metal'],
      answer: 'Cloud Run or ECS Express Mode',
      explanation: 'You manage almost nothing; Cloud Run scales to zero.',
      stepId: 'where-next',
    },
  ],
}
