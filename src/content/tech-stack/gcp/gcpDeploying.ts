import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/GCP/GCP on a small budget masterclass.md,
 * Part 5 and the interview playbook, with Questions from its interview bank,
 * Q35–40 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const flow = cacheFlowVisual({
  wif: {
    title: 'GitHub Actions, no keys',
    nodes: [
      { id: 'gh', name: 'GitHub', sub: 'OIDC token', tone: 'violet' },
      { id: 'pool', name: 'WIF pool', sub: 'this repo', tone: 'orange' },
      { id: 'sa', name: 'Deploy SA', sub: 'narrow roles', tone: 'blue' },
      { id: 'run', name: 'Cloud Run', tone: 'green' },
    ],
    arrows: [
      { from: 'gh', to: 'pool', label: 'exchange the token' },
      { from: 'pool', to: 'sa', label: 'impersonate, short-lived' },
      { from: 'sa', to: 'run', label: 'push image, deploy' },
    ],
    caption: 'The GCP twin of the AWS OIDC role: the same pattern to explain in an interview.',
  },
})

const compare = compareVisual({
  'aws-twin': {
    title: 'Fargate against Cloud Run',
    sides: [{ name: 'Fargate', holds: 'FG', tone: 'orange' }, { name: 'Cloud Run', holds: 'CR', tone: 'blue' }],
    rows: [
      { id: 'image', label: 'Runs', values: ['Any container', 'Any container'] },
      { id: 'billing', label: 'Billing', values: ['vCPU and GB hours', 'Per request, like Lambda'] },
      { id: 'idle', label: 'Idle cost', values: ['Billed per hour', '$0: scales to zero'], win: 1 },
      { id: 'url', label: 'HTTPS URL', values: ['Needs an ALB', 'Included'], win: 1 },
    ],
    caption: '“Closest to ECS Express Mode or Fargate, but bills per request when idle, like Lambda.”',
  },
})

export const gcpDeploying: TechnicalTopic = {
  kind: 'technical',
  id: 'gcp-deploying',
  title: 'Deploying: Cloud Run, CI/CD and Terraform',
  summary: 'One command to a URL, revisions and traffic splits, keyless GitHub Actions, Terraform, and free monitoring.',
  steps: [
    {
      id: 'deploy',
      heading: 'From zero to a URL',
      explanation:
        'One command builds with Cloud Build (or buildpacks without a Dockerfile) and deploys. `--max-instances` is a **cost guard rail**: it caps how far a spike, or an attack, can scale you. Each deploy creates a new **revision**; roll back or split traffic with `gcloud run services update-traffic`.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `gcloud config set project orders-demo-dev
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com

gcloud run deploy orders-api --source . --region us-central1 \\
  --allow-unauthenticated --min-instances 0 --max-instances 3 \\
  --memory 512Mi --cpu 1 --cpu-boost \\
  --set-secrets SPRING_DATASOURCE_PASSWORD=db-password:latest`,
      },
    },
    {
      id: 'wif',
      heading: 'GitHub Actions without keys',
      explanation:
        'Create a Workload Identity Pool with a GitHub OIDC provider restricted to your repository. Let it impersonate a deploy service account holding only `roles/run.admin`, `roles/artifactregistry.writer` and `roles/iam.serviceAccountUser`. In the workflow, `google-github-actions/auth` swaps GitHub’s token for short-lived credentials.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'terraform',
      heading: 'Terraform',
      explanation:
        'The same Terraform skills transfer to AWS, which is why it appears in so many job ads. `terraform destroy`, or deleting the project, cleans up completely.\n\nCloud Run sends logs and metrics to Cloud Logging and Monitoring automatically; add an uptime check and a 5xx alert, and Error Reporting groups exceptions with no setup.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `resource "google_cloud_run_v2_service" "api" {
  name     = "orders-api"
  location = "us-central1"
  template {
    scaling {
      min_instance_count = 0
      max_instance_count = 3
    }
    containers {
      image = "us-central1-docker.pkg.dev/orders-demo-dev/apps/orders-api:\${var.sha}"
      resources { limits = { cpu = "1", memory = "512Mi" } }
    }
  }
}`,
      },
    },
    {
      id: 'aws-twin',
      heading: 'In the interview',
      explanation:
        'GCP questions usually test whether your cloud knowledge **transfers**. Map each service to its AWS twin, name the billing model, and explain one real difference: Cloud Run runs any container and scales to zero; projects are the unit of isolation.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'gcp-dep-max',
      prompt: 'Why set --max-instances on a budget Cloud Run service?',
      options: ['It caps how far a spike or attack can scale your bill', 'It speeds up cold starts', 'It is required', 'It enables HTTPS'],
      answer: 'It caps how far a spike or attack can scale your bill',
      explanation: 'A cost guard rail.',
      stepId: 'deploy',
    },
    {
      id: 'gcp-dep-revision',
      prompt: 'How do you roll back a Cloud Run deploy?',
      options: ['Shift traffic to the previous revision with update-traffic', 'Rebuild the old image', 'Delete the service', 'You can’t'],
      answer: 'Shift traffic to the previous revision with update-traffic',
      explanation: 'Each deploy creates a new revision, so you can also split traffic.',
      stepId: 'deploy',
    },
    {
      id: 'gcp-dep-secrets',
      prompt: 'How does the deploy command give Spring Boot its database password?',
      options: ['--set-secrets from Secret Manager', 'An env var in the Dockerfile', 'A file in the repo', 'A service-account key'],
      answer: '--set-secrets from Secret Manager',
      explanation: 'Secrets mount into Cloud Run as env vars or files.',
      stepId: 'deploy',
    },
    {
      id: 'gcp-dep-wif',
      prompt: 'What does google-github-actions/auth do with Workload Identity Federation?',
      options: ['Exchanges GitHub’s OIDC token for short-lived GCP credentials', 'Uploads a key file', 'Creates a service account', 'Disables billing'],
      answer: 'Exchanges GitHub’s OIDC token for short-lived GCP credentials',
      explanation: 'No service-account keys anywhere.',
      stepId: 'wif',
    },
    {
      id: 'gcp-dep-terraform',
      prompt: 'Why is Terraform worth learning on GCP?',
      options: ['The same skills transfer to AWS', 'It is GCP-only', 'It replaces gcloud', 'It is free hosting'],
      answer: 'The same skills transfer to AWS',
      explanation: 'terraform destroy cleans up completely.',
      stepId: 'terraform',
    },
    {
      id: 'gcp-dep-explain',
      prompt: 'How would you describe Cloud Run to an AWS interviewer?',
      options: ['Closest to ECS Express Mode or Fargate, but bills per request when idle, like Lambda', 'Exactly Lambda', 'A managed Kubernetes cluster', 'EC2 with autoscaling'],
      answer: 'Closest to ECS Express Mode or Fargate, but bills per request when idle, like Lambda',
      explanation: 'Compare, don’t recite.',
      stepId: 'aws-twin',
    },
  ],
}
