import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Encryption and Secrets/System Design
 * Masterclass 15 — Encryption and secrets.md, section "Secrets management"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const task: FlowNode = { id: 'task', name: 'ECS task', sub: 'IAM role', tone: 'blue' }
const sm = (holds: string): FlowNode => ({ id: 'sm', name: 'Secrets Mgr', holds, tone: 'orange' })
const rotator: FlowNode = { id: 'rotator', name: 'Rotation', sub: 'Lambda', tone: 'paper' }
const db: FlowNode = { id: 'db', name: 'Database', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  runtime: {
    title: 'Fetch at runtime, rotate',
    nodes: [task, sm('pw v2'), rotator, db],
    arrows: [
      { from: 'task', to: 'sm', label: 'get secret (by role)' },
      { from: 'task', to: 'db', label: 'connect', tone: 'green' },
      { from: 'rotator', to: 'db', label: 'set new password', later: true },
      { from: 'rotator', to: 'sm', label: 'store v3', later: true },
    ],
    caption: 'No secret in code or image: fetched by IAM role, cached, refreshed when rotation runs.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  goal: {
    title: 'The goal',
    items: [
      { id: 'none', name: 'No long-lived secrets', detail: 'Where possible', mark: 'BEST', tone: 'green', markTone: 'green' },
      { id: 'central', name: 'Stored centrally', tone: 'blue' },
      { id: 'runtime', name: 'Fetched at runtime', tone: 'blue' },
      { id: 'scoped', name: 'Scoped tightly', tone: 'violet' },
      { id: 'rotated', name: 'Rotated automatically', tone: 'orange' },
    ],
    caption: 'A secret is any credential that grants access: DB passwords, API keys, signing keys.',
  },
  never: {
    title: 'Never do this',
    items: [
      { id: 'git', name: 'Commit to Git', detail: 'History keeps them forever', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'image', name: 'Bake into images, AMIs', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'ci', name: 'Plain env vars in CI logs', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'tf', name: 'Unprotected TF state', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
      { id: 'shared', name: 'One credential everywhere', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Even private repos: once committed, a secret is in the history for good.',
  },
  identity: {
    title: 'Identity, not secrets',
    items: [
      { id: 'ecs', name: 'ECS task roles', tone: 'green' },
      { id: 'eks', name: 'EKS pod identity, IRSA', tone: 'green' },
      { id: 'db', name: 'IAM database auth', tone: 'blue' },
      { id: 'gha', name: 'GitHub Actions OIDC', detail: 'Instead of stored access keys', tone: 'violet' },
    ],
    caption: 'The best secret is the one that doesn’t exist.',
  },
})

const timeline = timelineVisual({
  leak: {
    title: 'When a secret leaks',
    events: [
      { id: 'found', at: 0.04, label: 'leak found', tone: 'rose' },
      { id: 'revoke', at: 0.2, label: 'revoke + rotate', detail: 'immediately', tone: 'green' },
      { id: 'audit', at: 0.55, label: 'check logs', detail: 'for misuse', tone: 'orange' },
      { id: 'clean', at: 0.92, label: 'scrub history', tone: 'violet' },
    ],
    caption: 'Assume it’s already in use. Rotation first, clean-up second.',
  },
})

export const secretsManagement: TechnicalTopic = {
  kind: 'technical',
  id: 'secrets-management',
  title: 'Secrets Management',
  summary: 'Where secrets must never live, central stores, identity instead of secrets, rotation, and what to do on a leak.',
  steps: [
    {
      id: 'goal',
      heading: 'The goal',
      explanation:
        'A secret is any credential that grants access: database passwords, API keys, signing keys, OAuth client secrets. The goal is **no long-lived secrets at all** where possible; where unavoidable, secrets stored centrally, **fetched at runtime**, scoped tightly and **rotated automatically**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'never',
      heading: 'Never do this',
      explanation:
        'Hard-code secrets in source or commit them to Git (even private repos; **history keeps them forever**). Bake them into Docker images or AMIs. Put them in plain environment variables in CI logs, or in Terraform state without protection. Share one credential across environments or services.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'runtime',
      heading: 'Do this instead',
      explanation:
        '**Central store**: AWS Secrets Manager, SSM Parameter Store (SecureString), Vault, or Kubernetes Secrets with KMS encryption + External Secrets Operator. **Dynamic secrets**: short-lived DB credentials per service. **Automatic rotation**: Secrets Manager rotation Lambdas; apps fetch fresh values and reconnect. **Least privilege**: each service reads only its own secrets. **Detection**: secret scanning in CI and repos (GitHub secret scanning, gitleaks, trufflehog), pre-commit hooks.\n\nSpring Cloud AWS loads them as properties (`spring.config.import=aws-secretsmanager:...`); cache and refresh on rotation.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'identity',
      heading: 'Identity instead of secrets',
      explanation:
        'Better than a well-kept secret is none: **IAM roles** for ECS tasks, **EKS pod identity / IRSA**, **IAM database authentication**, and **GitHub Actions OIDC** to AWS instead of stored access keys.',
      callout: { kind: 'key-idea', text: 'The best secret is the one that doesn’t exist: use workload identity.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'leak',
      heading: 'When a secret leaks',
      explanation:
        '**Revoke and rotate immediately** (assume it’s already being used), check audit logs for misuse, then remove it from history. **Rotation first, clean-up second.**',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'sec-git',
      prompt: 'Why is committing a secret to a private Git repo still dangerous?',
      options: ['Git history keeps it forever', 'Private repos are public', 'Git encrypts it weakly', 'It isn’t dangerous'],
      answer: 'Git history keeps it forever',
      explanation: 'Deleting the file in a later commit doesn’t remove it.',
      stepId: 'never',
    },
    {
      id: 'sec-image',
      prompt: 'Where should a service’s database password come from?',
      options: ['Fetched at runtime from a central secret store', 'Baked into the Docker image', 'Hard-coded as a constant', 'Shared with every environment'],
      answer: 'Fetched at runtime from a central secret store',
      explanation: 'Scoped to that service and rotated automatically.',
      stepId: 'runtime',
    },
    {
      id: 'sec-ci',
      prompt: 'How should GitHub Actions get access to AWS?',
      options: ['OIDC federation to an IAM role', 'An access key stored as a repo secret', 'A root account key', 'The developer’s own credentials'],
      answer: 'OIDC federation to an IAM role',
      explanation: 'No long-lived keys to store or leak.',
      stepId: 'identity',
    },
    {
      id: 'sec-dynamic',
      prompt: 'What are dynamic secrets?',
      options: ['Short-lived credentials created per service, e.g. by Vault', 'Secrets that change format', 'Encrypted environment variables', 'Passwords users choose'],
      answer: 'Short-lived credentials created per service, e.g. by Vault',
      explanation: 'A leaked one expires quickly.',
      stepId: 'runtime',
    },
    {
      id: 'sec-leak-order',
      prompt: 'A developer committed an AWS key to GitHub. What comes first?',
      options: ['Revoke and rotate the key', 'Rewrite Git history', 'Make the repo private', 'Email the team'],
      answer: 'Revoke and rotate the key',
      explanation: 'Assume it’s already used. Check logs, then clean up history.',
      stepId: 'leak',
    },
    {
      id: 'sec-scan',
      prompt: 'Which practice catches secrets before they’re pushed?',
      options: ['Pre-commit hooks and secret scanning (gitleaks, trufflehog)', 'Code coverage', 'Load testing', 'HSTS'],
      answer: 'Pre-commit hooks and secret scanning (gitleaks, trufflehog)',
      explanation: 'GitHub secret scanning also watches repos.',
      stepId: 'runtime',
    },
  ],
}
