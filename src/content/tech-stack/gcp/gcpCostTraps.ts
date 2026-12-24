import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/GCP/GCP on a small budget masterclass.md,
 * Part 4, with Questions from its interview bank, Q27–34 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  traps: {
    title: 'Stepping off the cheap path',
    items: [
      { id: 'sql', name: 'Cloud SQL left running', detail: 'Hourly; HA and big disks multiply it', tone: 'violet' },
      { id: 'min', name: 'Min instances above 0', detail: 'Idle instances are billed', tone: 'orange' },
      { id: 'instance', name: 'Instance-based billing', detail: 'CPU for the whole lifetime, not requests', tone: 'rose' },
      { id: 'lb', name: 'An LB for one service', detail: '~$18/month minimum', tone: 'blue' },
      { id: 'vm', name: 'VMs off the free path', detail: 'Bigger than e2-micro, or other regions', tone: 'paper' },
    ],
    caption: 'Cloud Run makes the cheap path the default; most surprise bills come from stepping off it.',
  },
  'more-traps': {
    title: 'And the rest',
    items: [
      { id: 'disks', name: 'Disks and snapshots', detail: 'Billed after the VM is deleted', tone: 'violet' },
      { id: 'egress', name: 'Egress', detail: 'Per GB; Australia is a pricier destination', tone: 'orange' },
      { id: 'logging', name: 'Logging', detail: '$0.50/GiB beyond 50 GiB per project', tone: 'blue' },
      { id: 'registry', name: 'Artifact Registry', detail: 'Old images: add cleanup policies', tone: 'green' },
      { id: 'bigquery', name: 'BigQuery', detail: 'Billed by bytes scanned: partition, cap', tone: 'rose' },
    ],
    caption: 'Delete GKE clusters after practice; use kind locally.',
  },
  '40-dollars': {
    title: 'A $40 “serverless” app',
    items: [
      { id: 'min', name: 'Min instances above 0', holds: '1', tone: 'orange' },
      { id: 'instance', name: 'Instance-based billing', holds: '2', tone: 'rose' },
      { id: 'lb', name: 'A load balancer in front', holds: '3', tone: 'blue' },
      { id: 'sql', name: 'A Cloud SQL instance', holds: '4', tone: 'violet' },
    ],
    caption: 'Cloud Run itself is rarely the cost. Weekly: Billing → Reports by project and service.',
  },
})

export const gcpCostTraps: TechnicalTopic = {
  kind: 'technical',
  id: 'gcp-cost-traps',
  title: 'Google Cloud Cost Traps',
  summary: 'What runs or reserves capacity all the time, egress and logs, a weekly check, and the $40 serverless app.',
  steps: [
    {
      id: 'traps',
      heading: 'The traps',
      explanation:
        'GCP’s traps rhyme with AWS’s: anything that runs or reserves capacity all the time, data leaving the network, and logs. Keep min instances at 0 unless cold starts truly matter, and use **start-up CPU boost** instead. Keep **request-based** billing for HTTP APIs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stop-sql',
      heading: 'Stopping Cloud SQL',
      explanation: 'Set the activation policy to NEVER to stop a dev instance, and back to ALWAYS when you demo.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `gcloud sql instances patch orders-db --activation-policy=NEVER    # stop
gcloud sql instances patch orders-db --activation-policy=ALWAYS   # start`,
      },
    },
    {
      id: 'more-traps',
      heading: 'Disks, egress, logs and queries',
      explanation:
        'Persistent disks and snapshots keep billing after a VM is deleted. Logging is free to 50 GiB per project; exclusion filters for health checks and debug logs keep you under it. BigQuery bills by bytes scanned: partition tables, select only needed columns, and set a maximum bytes billed.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: '40-dollars',
      heading: '“Why does my serverless app cost $40?”',
      explanation:
        'Usually min instances above zero, instance-based billing, a load balancer in front, or the Cloud SQL instance it talks to. Each week, check Billing → Reports by project and service, list Cloud SQL and Compute Engine instances, and delete finished projects.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'gcp-trap-min',
      prompt: 'How do you soften Cloud Run cold starts without paying for min instances?',
      options: ['Start-up CPU boost', 'Instance-based billing', 'A load balancer', 'A bigger region'],
      answer: 'Start-up CPU boost',
      explanation: 'Keep min instances at 0 unless cold starts truly matter.',
      stepId: 'traps',
    },
    {
      id: 'gcp-trap-instance-billing',
      prompt: 'Which billing mode should an HTTP API on Cloud Run use?',
      options: ['Request-based', 'Instance-based', 'Committed use', 'Per deploy'],
      answer: 'Request-based',
      explanation: 'Instance-based bills CPU for the instance’s whole lifetime.',
      stepId: 'traps',
    },
    {
      id: 'gcp-trap-stop-sql',
      prompt: 'How do you stop a Cloud SQL instance?',
      options: ['gcloud sql instances patch NAME --activation-policy=NEVER', 'Delete the project', 'Scale it to zero', 'You can’t'],
      answer: 'gcloud sql instances patch NAME --activation-policy=NEVER',
      explanation: 'Set it back to ALWAYS to start it.',
      stepId: 'stop-sql',
    },
    {
      id: 'gcp-trap-disks',
      prompt: 'You deleted a VM but are still billed. What’s the likely cause?',
      options: ['Its persistent disk or snapshots remain', 'The VM is still running', 'Logging', 'Cloud Run'],
      answer: 'Its persistent disk or snapshots remain',
      explanation: 'Delete disks with the VM and set snapshot retention.',
      stepId: 'more-traps',
    },
    {
      id: 'gcp-trap-bigquery',
      prompt: 'How do you keep BigQuery costs down?',
      options: ['Partition tables, select only needed columns, and cap bytes billed', 'Use SELECT *', 'Run queries at night', 'Use more slots'],
      answer: 'Partition tables, select only needed columns, and cap bytes billed',
      explanation: 'Queries are billed by bytes scanned.',
      stepId: 'more-traps',
    },
    {
      id: 'gcp-trap-40',
      prompt: 'A “serverless” Cloud Run app costs $40 a month. What is rarely the cause?',
      options: ['Cloud Run’s own request billing', 'Min instances above zero', 'A load balancer in front', 'A Cloud SQL instance'],
      answer: 'Cloud Run’s own request billing',
      explanation: 'The costs come from what runs around it.',
      stepId: '40-dollars',
    },
  ],
}
