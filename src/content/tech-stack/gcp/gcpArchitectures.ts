import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/GCP/GCP on a small budget masterclass.md,
 * Part 3, with Questions from its interview bank, Q19–26 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  serverless: {
    title: 'A: about $0 a month',
    nodes: [
      { id: 'hosting', name: 'Firebase', sub: 'Hosting', tone: 'orange' },
      { id: 'run', name: 'Cloud Run', sub: 'min 0', tone: 'blue' },
      { id: 'firestore', name: 'Firestore', tone: 'green' },
    ],
    arrows: [
      { from: 'hosting', to: 'run', label: 'rewrite /api/**: one domain' },
      { from: 'run', to: 'firestore', label: 'read, write' },
    ],
    caption: 'Your normal Docker image, unlike Lambda. One domain for front end and API means no CORS.',
  },
  relational: {
    title: 'B: about $10–20',
    nodes: [
      { id: 'hosting', name: 'Firebase', sub: 'Hosting', tone: 'orange' },
      { id: 'run', name: 'Cloud Run', sub: 'Spring Boot', tone: 'blue' },
      { id: 'sql', name: 'Cloud SQL', sub: 'Postgres', tone: 'violet' },
    ],
    arrows: [
      { from: 'hosting', to: 'run', label: '/api/**' },
      { from: 'run', to: 'sql', label: 'connector or Unix socket' },
    ],
    caption: 'Spring Boot and JPA unchanged. Cloud SQL bills every hour: stop it when you’re not demoing.',
  },
  vm: {
    title: 'C: the free VM',
    nodes: [
      { id: 'caddy', name: 'Caddy', sub: 'HTTPS', tone: 'green' },
      { id: 'api', name: 'API', sub: 'light', tone: 'blue' },
      { id: 'pg', name: 'Postgres', sub: 'container', tone: 'violet' },
      { id: 'gcs', name: 'Storage', sub: 'backups', tone: 'paper' },
    ],
    arrows: [
      { from: 'caddy', to: 'api', label: 'proxy' },
      { from: 'api', to: 'pg', label: 'Compose network' },
      { from: 'pg', to: 'gcs', label: 'backups', later: true },
    ],
    caption: 'An always-free e2-micro in a US region: shared vCPU, 1 GB RAM, 1 GB free egress a month.',
  },
})

const board = boardVisual({
  choosing: {
    title: 'Choosing',
    items: [
      { id: 'demo', name: 'Cheapest demo online', detail: 'A: Cloud Run + Firestore', holds: 'A', tone: 'green' },
      { id: 'spring', name: 'Spring + Postgres, prod-style', detail: 'B, with Cloud SQL stopped when idle', holds: 'B', tone: 'violet' },
      { id: 'box', name: 'A free always-on Linux box', detail: 'C', holds: 'C', tone: 'blue' },
      { id: 'k8s', name: 'Learning Kubernetes', detail: 'GKE Autopilot during the trial only', holds: 'K', tone: 'orange' },
    ],
    caption: 'Add Cloud SQL only when you truly need relational data.',
  },
})

export const gcpArchitectures: TechnicalTopic = {
  kind: 'technical',
  id: 'gcp-architectures',
  title: 'Three Budget Architectures on Google Cloud',
  summary: 'Cloud Run with Firestore, Cloud Run with Cloud SQL, the free e2-micro VM, and how to choose.',
  steps: [
    {
      id: 'serverless',
      heading: 'A. Serverless containers',
      explanation:
        'React on Firebase Hosting, with a rewrite sending `/api/**` to a Cloud Run container at min instances 0; Firestore for data; Firebase Authentication for sign-in.\n\nThe catch is **cold starts** after idle: seconds for Spring Boot. Use CDS and AOT, GraalVM native, or Node for snappier starts.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'relational',
      heading: 'B. Relational',
      explanation:
        'The same front end and Cloud Run service, with the smallest Cloud SQL for PostgreSQL. The public IP with the IAM-authenticated, TLS Cloud SQL connector is fine for a portfolio: skip Serverless VPC connectors and private IP setups you don’t need.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'vm',
      heading: 'C. The free VM',
      explanation:
        'Genuinely free compute that stays on: a real Linux server to learn on, running Docker Compose. It sits in the US, so latency from Melbourne is higher, and you patch it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'choosing',
      heading: 'Choosing',
      explanation:
        'On Google Cloud the cheapest shape is unusually capable: a normal Docker image on Cloud Run, scaling to zero, with Firestore.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'gcp-arch-rewrite',
      prompt: 'Why rewrite /api/** from Firebase Hosting to Cloud Run?',
      options: ['Front end and API share one domain, avoiding CORS', 'It is faster', 'Cloud Run requires it', 'It adds caching to the API'],
      answer: 'Front end and API share one domain, avoiding CORS',
      explanation: 'It also gives a custom domain without a load balancer.',
      stepId: 'serverless',
    },
    {
      id: 'gcp-arch-cold',
      prompt: 'What is the main weakness of Cloud Run at min instances 0 for Spring Boot?',
      options: ['Cold starts of seconds after idle', 'No HTTPS', 'No custom images', 'High idle cost'],
      answer: 'Cold starts of seconds after idle',
      explanation: 'CDS and AOT, GraalVM native or Node start faster.',
      stepId: 'serverless',
    },
    {
      id: 'gcp-arch-lambda',
      prompt: 'How does Cloud Run differ from Lambda for your code?',
      options: ['It runs your normal Docker image', 'It only runs Node', 'It has a 15-minute limit', 'It needs a load balancer'],
      answer: 'It runs your normal Docker image',
      explanation: 'Yet it can still bill per request and scale to zero.',
      stepId: 'serverless',
    },
    {
      id: 'gcp-arch-connector',
      prompt: 'Is a Serverless VPC connector needed to reach Cloud SQL from Cloud Run on a portfolio budget?',
      options: ['No: the IAM-authenticated, TLS Cloud SQL connector over public IP is fine', 'Yes, always', 'Only for MySQL', 'Only in Australia'],
      answer: 'No: the IAM-authenticated, TLS Cloud SQL connector over public IP is fine',
      explanation: 'Skip private networking you don’t need.',
      stepId: 'relational',
    },
    {
      id: 'gcp-arch-vm-weakness',
      prompt: 'What is a limitation of the free e2-micro VM for an Australian user?',
      options: ['It must be in a US region, so latency from Melbourne is higher', 'It has no disk', 'It can’t run Docker', 'It costs $30 a month'],
      answer: 'It must be in a US region, so latency from Melbourne is higher',
      explanation: 'Also shared vCPU, 1 GB RAM and 1 GB of free egress.',
      stepId: 'vm',
    },
    {
      id: 'gcp-arch-k8s',
      prompt: 'When should you learn Kubernetes on GKE on a budget?',
      options: ['During the free trial, then delete the cluster', 'Always on, from day one', 'Never', 'Only on the free VM'],
      answer: 'During the free trial, then delete the cluster',
      explanation: 'Or use kind locally.',
      stepId: 'choosing',
    },
  ],
}
