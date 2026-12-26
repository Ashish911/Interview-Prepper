import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/GCP/GCP on a small budget masterclass.md,
 * Part 2, with Questions from its interview bank, Q7–18 (ADR-0001). Prices are
 * the masterclass’s approximate Tier 1 list prices for December 2026. Nothing
 * here may contradict them; new facts go back into them.
 */

const bars = barsVisual({
  'always-on': {
    title: 'Things that run all the time',
    bars: [
      { id: 'run0', name: 'Cloud Run, min 0', value: 0.3, label: '~$0', tone: 'green' },
      { id: 'sql', name: 'Cloud SQL', value: 9, label: '~$8–10', tone: 'violet' },
      { id: 'lb', name: 'External LB', value: 18, label: '~$18', tone: 'orange' },
      { id: 'run1', name: 'Cloud Run, min 1', value: 20, label: '$10–30', tone: 'rose' },
      { id: 'memorystore', name: 'Memorystore', value: 30, label: '$10s', tone: 'paper' },
    ],
    caption: 'Approximate Tier 1 prices per month. Cloud Run is cheap; the costs come from what runs around it.',
  },
})

const board = boardVisual({
  compute: {
    title: 'Compute',
    items: [
      { id: 'run', name: 'Cloud Run services', detail: 'Request-based; scales to zero; 1,000 req/instance', tone: 'blue' },
      { id: 'jobs', name: 'Cloud Run jobs', detail: 'Cents; cron via Cloud Scheduler', tone: 'green' },
      { id: 'functions', name: 'Cloud Run functions', detail: 'Small event handlers; usually $0', tone: 'violet' },
      { id: 'vm', name: 'e2-micro', detail: 'Free in 3 US regions; 1 GB RAM', tone: 'orange' },
      { id: 'gke', name: 'GKE Autopilot', detail: 'Tens of dollars: only with credits', tone: 'paper' },
    ],
    caption: 'A JVM on Cloud Run has cold starts of a few seconds after idle.',
  },
  data: {
    title: 'Data and glue',
    items: [
      { id: 'firestore', name: 'Firestore', detail: '$0 inside the daily quota; offline sync', tone: 'green' },
      { id: 'sql', name: 'Cloud SQL', detail: 'No free tier; stop when idle; HA doubles it', tone: 'violet' },
      { id: 'neon', name: 'Neon, Supabase', detail: 'Scale-to-zero Postgres outside GCP', tone: 'blue' },
      { id: 'hosting', name: 'Firebase Hosting', detail: 'Easiest SPA hosting with a CDN', tone: 'orange' },
      { id: 'secrets', name: 'Secret Manager', detail: 'Mount into Cloud Run as env or files', tone: 'paper' },
    ],
    caption: 'Firebase Hosting rewrites give Cloud Run a custom domain without a load balancer.',
  },
})

export const gcpServicesAndCosts: TechnicalTopic = {
  kind: 'technical',
  id: 'gcp-services-and-costs',
  title: 'The Google Cloud Services That Matter',
  summary: 'Cloud Run and friends, data options, hosting and glue, and the always-on pieces that cost money.',
  steps: [
    {
      id: 'compute',
      heading: 'Cloud Run at the centre',
      explanation:
        'Cloud Run takes your Docker image, gives it an HTTPS URL, scales it to zero, and has a free tier that covers a portfolio app. With **request-based** billing you pay only while handling requests. Minimum instances remove cold starts, but idle instances are billed.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'always-on',
      heading: 'The expensive pieces',
      explanation:
        'The expensive pieces run all the time: **Cloud SQL**, **load balancers**, VMs outside the free regions, and **minimum instances**. An external Application Load Balancer is needed only for Cloud CDN, Cloud Armor or multi-region.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'data',
      heading: 'Data, hosting and glue',
      explanation:
        '**Firestore** is free inside its daily quota and pairs well with React. **Cloud SQL** has no free tier. **Neon** or **Supabase** give scale-to-zero Postgres from outside GCP. Cloud Logging’s 50 GiB per project is free, and exclusion filters drop noisy logs.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'gcp-svc-request-billing',
      prompt: 'With request-based billing, when does a Cloud Run service cost money?',
      options: ['Only while handling requests, beyond the free tier', 'Per image stored', 'Per deploy', 'Every hour it exists'],
      answer: 'Only while handling requests, beyond the free tier',
      explanation: 'It scales to zero when idle.',
      stepId: 'compute',
    },
    {
      id: 'gcp-svc-concurrency',
      prompt: 'How many concurrent requests can one Cloud Run instance handle, at most?',
      options: ['1', '10', 'Unlimited', 'Up to 1,000'],
      answer: 'Up to 1,000',
      explanation: 'So one instance can absorb a lot of traffic before another starts.',
      stepId: 'compute',
    },
    {
      id: 'gcp-svc-min-instances',
      prompt: 'What does setting min instances to 1 trade?',
      options: ['Faster builds', 'More memory', 'Removes cold starts, but the idle instance is billed', 'Nothing: it is free'],
      answer: 'Removes cold starts, but the idle instance is billed',
      explanation: 'Roughly $10–30 a month depending on size.',
      stepId: 'always-on',
    },
    {
      id: 'gcp-svc-lb',
      prompt: 'When do you need an external Application Load Balancer in front of Cloud Run?',
      options: ['Never', 'For Cloud CDN, Cloud Armor or multi-region', 'Always, for HTTPS', 'For a custom domain'],
      answer: 'For Cloud CDN, Cloud Armor or multi-region',
      explanation: 'Cloud Run already includes an HTTPS URL.',
      stepId: 'always-on',
    },
    {
      id: 'gcp-svc-sql-free',
      prompt: 'Does Cloud SQL have a free tier?',
      options: ['No', 'Only for MySQL', 'Yes, one small instance', 'Yes, during weekdays'],
      answer: 'No',
      explanation: 'Stop it when idle, or use Firestore or Neon.',
      stepId: 'data',
    },
    {
      id: 'gcp-svc-domain',
      prompt: 'How do you give Cloud Run a custom domain without a load balancer?',
      options: ['A NAT gateway', 'Cloud CDN', 'Domain mapping or Firebase Hosting rewrites', 'You can’t'],
      answer: 'Domain mapping or Firebase Hosting rewrites',
      explanation: 'Domain mapping is offered only in some regions; rewrites work everywhere.',
      stepId: 'data',
    },
  ],
}
