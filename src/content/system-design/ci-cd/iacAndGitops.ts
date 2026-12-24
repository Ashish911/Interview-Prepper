import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/CI:CD/System Design Masterclass 17 —
 * CI CD and deployments.md, sections "Infrastructure as code and GitOps" and
 * "Interview playbook and cheat sheet" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const dev: FlowNode = { id: 'dev', name: 'Pull request', sub: 'bump image tag', tone: 'violet' }
const git = (holds: string): FlowNode => ({ id: 'git', name: 'Env repo', sub: 'desired state', holds, tone: 'orange' })
const argo: FlowNode = { id: 'argo', name: 'Argo CD', sub: 'in cluster', tone: 'blue' }
const cluster = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'cluster', name: 'Cluster', holds, tone })

const frames: Record<string, FlowFrame> = {
  gitops: {
    title: 'GitOps',
    nodes: [dev, git('v42'), argo, cluster('v42')],
    arrows: [
      { from: 'dev', to: 'git', label: 'merge' },
      { from: 'argo', to: 'git', label: 'watch desired state' },
      { from: 'argo', to: 'cluster', label: 'reconcile to v42', tone: 'green' },
    ],
    caption: 'Deploying is a pull request; the agent pulls the change in. No CI keys reach production.',
  },
  drift: {
    title: 'Drift correction',
    nodes: [dev, git('v42'), argo, cluster('edited', 'rose')],
    arrows: [
      { from: 'argo', to: 'cluster', label: 'differs from Git', tone: 'rose' },
      { from: 'argo', to: 'cluster', label: 'reconcile back', tone: 'green' },
    ],
    caption: 'A manual change in the cluster is spotted and reverted to what Git says.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'why-iac': {
    title: 'IaC tools',
    items: [
      { id: 'tf', name: 'Terraform / OpenTofu', detail: 'HCL, multi-cloud, remote state', tone: 'violet' },
      { id: 'cdk', name: 'AWS CDK', detail: 'Real languages → CloudFormation', tone: 'orange' },
      { id: 'cfn', name: 'CloudFormation / SAM', detail: 'Native AWS YAML', tone: 'orange' },
      { id: 'pulumi', name: 'Pulumi', detail: 'Real languages, multi-cloud', tone: 'blue' },
      { id: 'helm', name: 'Helm / Kustomize', detail: 'Kubernetes manifests', tone: 'green' },
    ],
    caption: 'Versioned, reviewed and deployed like app code: environments recreatable, drift gone.',
  },
  practices: {
    title: 'IaC practices',
    items: [
      { id: 'modules', name: 'Small modules', detail: 'One per concern', tone: 'blue' },
      { id: 'state', name: 'State per environment', tone: 'blue' },
      { id: 'plan', name: 'Plan in the PR', detail: 'Reviewed before apply', tone: 'green' },
      { id: 'policy', name: 'Policy checks in CI', detail: 'OPA, Checkov, tfsec', tone: 'violet' },
      { id: 'console', name: 'Console changes', detail: 'In production', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Every change goes through Git, so history explains every resource.',
  },
})

const stack = stackVisual({
  playbook: {
    title: '“How would you deploy?”',
    layers: [
      { id: 'compat', name: 'Compatibility', note: 'Expand/contract, compatible APIs', tone: 'violet' },
      { id: 'strategy', name: 'Strategy', note: 'Canary, automatic rollback', tone: 'blue' },
      { id: 'pipeline', name: 'Pipeline', note: 'Build once, test in layers', tone: 'green' },
    ],
    caption: 'Pipeline, strategy, compatibility: the three parts of the answer.',
  },
})

export const iacAndGitops: TechnicalTopic = {
  kind: 'technical',
  id: 'iac-and-gitops',
  title: 'Infrastructure as Code and GitOps',
  summary: 'Terraform, CDK and friends, IaC practices, GitOps with Argo CD or Flux, promotion, and the interview answer.',
  steps: [
    {
      id: 'why-iac',
      heading: 'Infrastructure as code',
      explanation:
        'Infrastructure should be versioned, reviewed and deployed like application code. Every environment can be recreated, every change is in Git history, and drift between environments disappears.\n\n**Terraform / OpenTofu**: declarative HCL, multi-cloud, remote state (S3 + locking), plan before apply. **AWS CDK**: real languages generating CloudFormation. **CloudFormation / SAM**: native AWS YAML; SAM for serverless. **Pulumi**: real languages, multi-cloud. **Helm / Kustomize**: Kubernetes manifests.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'practices',
      heading: 'IaC practices',
      explanation:
        'Small modules per concern, **separate state per environment**, the `plan` output reviewed in the pull request, policy checks (OPA, Checkov, tfsec) in CI, and **no manual console changes** in production.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'gitops',
      heading: 'GitOps',
      explanation:
        'The desired state of each environment lives in a Git repo. An in-cluster agent (**Argo CD** or **Flux**) continuously compares the cluster with Git and reconciles any difference. Deploying is a pull request that bumps an image tag; **rolling back is a revert**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'drift',
      heading: 'Drift correction and promotion',
      explanation:
        'You get an audit trail, drift correction, and no CI credentials reaching into production.\n\nKeep environments as similar as possible (same IaC, different sizes and config). Use ephemeral preview environments per PR where affordable. **Promote by changing the version** referenced in each environment’s config, not by rebuilding.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'playbook',
      heading: 'Interview playbook',
      explanation:
        'Asked “how would you deploy this?”, answer with the **pipeline** (build once, test in layers), the **strategy** (canary with automatic rollback), and the **compatibility rules** (expand and contract, backward-compatible APIs) that make it safe.',
      callout: { kind: 'key-idea', text: 'Pipeline, strategy, compatibility: the three parts of “how would you deploy this?”' },
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'iac-why',
      prompt: 'What does infrastructure as code give you?',
      options: [
        'Recreatable environments, changes in Git history, and no drift between environments',
        'Faster CPUs',
        'Free hosting',
        'No need for code review',
      ],
      answer: 'Recreatable environments, changes in Git history, and no drift between environments',
      explanation: 'Infrastructure is versioned, reviewed and deployed like application code.',
      stepId: 'why-iac',
    },
    {
      id: 'iac-review',
      prompt: 'What should reviewers look at in a Terraform pull request?',
      options: ['Nothing; apply first', 'Only the HCL formatting', 'The plan output', 'The state file contents'],
      answer: 'The plan output',
      explanation: 'It shows exactly what will change.',
      stepId: 'practices',
    },
    {
      id: 'iac-console',
      prompt: 'What is the rule about manual console changes in production?',
      options: ['Don’t make them', 'Only for urgent fixes, without telling anyone', 'Only on Fridays', 'Make them, then document'],
      answer: 'Don’t make them',
      explanation: 'They create drift that IaC can’t see.',
      stepId: 'practices',
    },
    {
      id: 'iac-gitops-deploy',
      prompt: 'In GitOps, how do you deploy and roll back?',
      options: ['Deploy with a PR bumping the image tag; roll back with a revert', 'SSH into nodes', 'Run kubectl by hand', 'CI pushes with admin keys'],
      answer: 'Deploy with a PR bumping the image tag; roll back with a revert',
      explanation: 'The in-cluster agent reconciles the cluster to Git.',
      stepId: 'gitops',
    },
    {
      id: 'iac-credentials',
      prompt: 'What security benefit does GitOps bring?',
      options: ['No CI credentials reach into production', 'Images are smaller', 'No need for TLS', 'No Git access needed'],
      answer: 'No CI credentials reach into production',
      explanation: 'The agent inside the cluster pulls the change in.',
      stepId: 'drift',
    },
    {
      id: 'iac-promote',
      prompt: 'How should a release move from staging to production?',
      options: [
        'Copy files by hand',
        'Edit the running cluster',
        'Rebuild the image for production',
        'Change the version referenced in production’s config',
      ],
      answer: 'Change the version referenced in production’s config',
      explanation: 'Promote, don’t rebuild.',
      stepId: 'drift',
    },
  ],
}
