import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/GCP/GCP on a small budget masterclass.md,
 * its opening and Part 1, with Questions from its interview bank, Q1–6
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'aws-map': {
    title: 'AWS → Google Cloud',
    sides: [{ name: 'AWS', holds: 'AWS', tone: 'orange' }, { name: 'Google Cloud', holds: 'GCP', tone: 'blue' }],
    rows: [
      { id: 'account', label: 'Unit of isolation', values: ['Account', 'Project'] },
      { id: 'containers', label: 'Serverless containers', values: ['Fargate, ECS Express', 'Cloud Run'] },
      { id: 'sql', label: 'Managed Postgres', values: ['RDS', 'Cloud SQL'] },
      { id: 'nosql', label: 'Document store', values: ['DynamoDB', 'Firestore'] },
      { id: 'queues', label: 'Messaging', values: ['SQS, SNS', 'Pub/Sub, Cloud Tasks'] },
    ],
    caption: 'Delete a project and everything in it goes: the unit of billing, IAM and cleanup.',
  },
})

const board = boardVisual({
  'free-tier': {
    title: 'Always free, each month',
    items: [
      { id: 'run', name: 'Cloud Run', detail: '2M requests, 180,000 vCPU-seconds', tone: 'blue' },
      { id: 'firestore', name: 'Firestore', detail: '1 GiB; 50,000 reads a day', tone: 'green' },
      { id: 'vm', name: 'One e2-micro VM', detail: 'In us-west1, us-central1 or us-east1', tone: 'violet' },
      { id: 'build', name: 'Cloud Build', detail: '2,500 build-minutes', tone: 'orange' },
      { id: 'logging', name: 'Cloud Logging', detail: '50 GiB per project', tone: 'paper' },
    ],
    caption: 'Plus a US$300 trial credit for 90 days. When the trial ends, resources stop unless you upgrade.',
  },
  checklist: {
    title: 'Setup checklist',
    items: [
      { id: 'account', name: 'Secure the Google account', detail: '2-step verification or a passkey', tone: 'rose' },
      { id: 'project', name: 'A project per app', detail: 'Label resources for billing reports', tone: 'blue' },
      { id: 'budget', name: 'A budget with alerts', detail: 'Budgets don’t stop spending', tone: 'orange' },
      { id: 'keys', name: 'No service-account keys', detail: 'ADC locally; attached accounts; WIF for CI', tone: 'violet' },
      { id: 'roles', name: 'Narrow predefined roles', detail: 'roles/run.developer, not Owner', tone: 'green' },
    ],
    caption: 'Enable only the APIs you use, and lower quotas to cap what a leaked credential could create.',
  },
})

export const gcpSetup: TechnicalTopic = {
  kind: 'technical',
  id: 'gcp-setup',
  title: 'Setting Up Google Cloud Safely',
  summary: 'GCP for an AWS person, the free trial and free tier, projects, budgets, no keys, quotas and cleanup.',
  steps: [
    {
      id: 'aws-map',
      heading: 'GCP for an AWS person',
      explanation:
        'Google Cloud is often the cheapest place to run a container on a hobby budget, because **Cloud Run** scales to zero and has a generous free allowance. The concept to learn first is the **project**: the unit of billing, IAM and cleanup. Permissions are granted on projects or resources and inherited down.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'free-tier',
      heading: 'Free trial and free tier',
      explanation:
        'New customers get **US$300 for 90 days** and aren’t billed during the trial. The **free tier** has no end date. The Compute Engine and Cloud Storage free tiers apply only in three US regions; Sydney and Melbourne cost more.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'checklist',
      heading: 'The setup checklist',
      explanation:
        'One project per app keeps billing, permissions and cleanup separate. Budgets only alert: for a hard cap, connect the budget to Pub/Sub and a small function that **disables billing** on the project (it shuts everything down, so only on learning projects).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cleanup',
      heading: 'Cleaning up',
      explanation:
        'Deleting a project removes everything in it, and is recoverable for about 30 days. List your projects and check which still have billing enabled.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `gcloud projects list
gcloud billing projects describe orders-demo-dev   # billing enabled?
gcloud projects delete orders-demo-dev            # recoverable ~30 days
gcloud auth application-default login             # local creds, no keys`,
      },
    },
  ],
  questions: [
    {
      id: 'gcp-setup-project',
      prompt: 'What is the Google Cloud equivalent of an AWS account, as the unit of isolation?',
      options: ['An organisation', 'A service account', 'A region', 'A project'],
      answer: 'A project',
      explanation: 'It is the unit of billing, IAM and cleanup.',
      stepId: 'aws-map',
    },
    {
      id: 'gcp-setup-cloud-run',
      prompt: 'Which GCP service is closest to Fargate or ECS Express Mode?',
      options: ['Cloud Run', 'App Engine Flex', 'GKE Standard', 'Compute Engine'],
      answer: 'Cloud Run',
      explanation: 'It scales to zero, with an HTTPS URL and no load balancer needed.',
      stepId: 'aws-map',
    },
    {
      id: 'gcp-setup-trial',
      prompt: 'What happens when the GCP free trial ends and you haven’t upgraded?',
      options: ['Nothing', 'Credits renew', 'Resources stop', 'You are billed automatically'],
      answer: 'Resources stop',
      explanation: 'You aren’t billed during the trial.',
      stepId: 'free-tier',
    },
    {
      id: 'gcp-setup-free-vm',
      prompt: 'Where is the free e2-micro VM available?',
      options: ['Nowhere now', 'us-west1, us-central1 or us-east1 only', 'Any region', 'Sydney only'],
      answer: 'us-west1, us-central1 or us-east1 only',
      explanation: 'One VM and 30 GB of standard disk.',
      stepId: 'free-tier',
    },
    {
      id: 'gcp-setup-hard-cap',
      prompt: 'How do you enforce a hard spending cap on a learning project?',
      options: ['Budget → Pub/Sub → a function that disables billing on the project', 'Budgets stop spending by themselves', 'Lower the credit card limit', 'You can’t'],
      answer: 'Budget → Pub/Sub → a function that disables billing on the project',
      explanation: 'It shuts everything down, so only on learning projects.',
      stepId: 'checklist',
    },
    {
      id: 'gcp-setup-keys',
      prompt: 'How should GitHub Actions authenticate to GCP?',
      options: ['A service-account key in secrets', 'Workload Identity Federation: no service-account keys', 'Your personal password', 'An API key'],
      answer: 'Workload Identity Federation: no service-account keys',
      explanation: 'Many organisations block key creation by policy.',
      stepId: 'checklist',
    },
    {
      id: 'gcp-setup-delete',
      prompt: 'What does deleting a project do?',
      options: ['Nothing until billing closes', 'Deletes only VMs', 'Removes everything in it, recoverable for about 30 days', 'Deletes the whole organisation'],
      answer: 'Removes everything in it, recoverable for about 30 days',
      explanation: 'The simplest complete cleanup.',
      stepId: 'cleanup',
    },
  ],
}
