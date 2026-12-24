import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/AWS/AWS on a small budget masterclass.md,
 * Part 4, with Questions from its interview bank, Q28–35 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  traps: {
    title: 'The usual traps',
    items: [
      { id: 'nat', name: 'NAT gateways', detail: '~$33 each; tutorials make one per AZ', tone: 'rose' },
      { id: 'ipv4', name: 'Public IPv4', detail: '~$3.60 each, idle Elastic IPs included', tone: 'orange' },
      { id: 'lb', name: 'Load balancers', detail: '~$16+ each at zero traffic', tone: 'violet' },
      { id: 'rds', name: 'Idle RDS, Aurora', detail: 'Hourly; Multi-AZ doubles it', tone: 'blue' },
      { id: 'logs', name: 'CloudWatch Logs', detail: '$0.50/GB: debug logs ingest GBs a day', tone: 'paper' },
    ],
    caption: 'S3 and DynamoDB gateway endpoints are free, and let private resources skip the NAT gateway.',
  },
  'more-traps': {
    title: 'And a few more',
    items: [
      { id: 'egress', name: 'Data transfer out', detail: 'Cross-AZ is charged both ways', tone: 'orange' },
      { id: 'leftovers', name: 'Forgotten leftovers', detail: 'Volumes, snapshots, AMIs, ECR images', tone: 'violet' },
      { id: 'eks', name: 'EKS', detail: '~$73/month per control plane', tone: 'rose' },
      { id: 'vpc-lambda', name: 'Lambda in a VPC', detail: 'Needs a NAT gateway for the internet', tone: 'blue' },
      { id: 'loop', name: 'Recursive triggers', detail: 'Writing to the bucket that triggers you', tone: 'paper' },
    ],
    caption: 'Learn Kubernetes locally with kind; use ECS on a personal budget.',
  },
  weekly: {
    title: 'Weekly five-minute check',
    items: [
      { id: 'bills', name: 'Billing → Bills', detail: 'By service and region', holds: '1', tone: 'blue' },
      { id: 'tags', name: 'Cost Explorer by project', holds: '2', tone: 'violet' },
      { id: 'ec2', name: 'EC2 in every region', detail: 'Instances, volumes, IPs, LBs, NATs', holds: '3', tone: 'orange' },
      { id: 'rds', name: 'RDS', detail: 'Anything running you don’t use?', holds: '4', tone: 'green' },
    ],
    caption: 'Once something runs 24×7: Graviton, Compute Savings Plans and Spot cut the steady bill.',
  },
})

const bars = barsVisual({
  'dev-account': {
    title: 'A $400 dev account',
    bars: [
      { id: 'nat', name: '3 NAT gateways', value: 99, label: '~$99', tone: 'rose' },
      { id: 'eks', name: 'EKS plane', value: 73, label: '~$73', tone: 'orange' },
      { id: 'lbs', name: '3 ALBs', value: 48, label: '~$48', tone: 'violet' },
      { id: 'rds', name: 'Multi-AZ RDS', value: 28, label: '~$28', tone: 'blue' },
      { id: 'logs', name: 'Log ingest', value: 50, label: 'varies', tone: 'paper' },
    ],
    caption: 'Illustrative, from the masterclass’s unit prices. Per-hour idle resources first, then discounts.',
  },
})

export const awsCostTraps: TechnicalTopic = {
  kind: 'technical',
  id: 'aws-cost-traps',
  title: 'Cost Traps',
  summary: 'The resources behind surprise bills, a weekly check, finding a $400 dev bill, and savings at steady load.',
  steps: [
    {
      id: 'traps',
      heading: 'The usual traps',
      explanation:
        'Most surprise bills come from a short list of resources that charge by the hour or the gigabyte whether or not anyone uses your app. A tutorial VPC often has one NAT gateway per AZ.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'more-traps',
      heading: 'More traps',
      explanation:
        'Internet egress beyond free allowances is per GB, and cross-AZ traffic is charged **both ways**. Keep Lambda out of a VPC unless it must reach private resources. Separate input and output buckets or prefixes so a Lambda never triggers itself.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'dev-account',
      heading: '“$400 a month with almost no traffic”',
      explanation:
        'Look for **per-hour** resources first: NAT gateways (often three), Multi-AZ databases, several load balancers, an EKS control plane, and log ingestion. Fix the architecture before negotiating discounts.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'weekly',
      heading: 'A weekly check',
      explanation:
        'While learning, check the Bills page by service and region each week, then Cost Explorer by tag, then every region you’ve touched.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'aws-trap-nat',
      prompt: 'How do private resources reach S3 without paying for a NAT gateway?',
      options: ['A free S3 gateway VPC endpoint', 'A second NAT gateway', 'An internet gateway in a private subnet', 'They can’t'],
      answer: 'A free S3 gateway VPC endpoint',
      explanation: 'DynamoDB has a free gateway endpoint too.',
      stepId: 'traps',
    },
    {
      id: 'aws-trap-logs',
      prompt: 'Why can CloudWatch Logs become expensive?',
      options: ['$0.50 per GB ingested, and debug logging can ingest gigabytes a day', 'It charges per query only', 'Logs never expire', 'It isn’t expensive'],
      answer: '$0.50 per GB ingested, and debug logging can ingest gigabytes a day',
      explanation: 'Log at INFO in prod and set 7–30 day retention.',
      stepId: 'traps',
    },
    {
      id: 'aws-trap-cross-az',
      prompt: 'How is cross-AZ data transfer charged?',
      options: ['Both ways', 'Free', 'Inbound only', 'Only above 1 TB'],
      answer: 'Both ways',
      explanation: 'Keep chatty dev services in one AZ.',
      stepId: 'more-traps',
    },
    {
      id: 'aws-trap-eks',
      prompt: 'Why avoid EKS on a personal budget?',
      options: ['The control plane costs about $73 a month before any nodes', 'It doesn’t run Docker images', 'It needs a support plan', 'It is free'],
      answer: 'The control plane costs about $73 a month before any nodes',
      explanation: 'Use ECS, or learn Kubernetes locally with kind.',
      stepId: 'more-traps',
    },
    {
      id: 'aws-trap-recursion',
      prompt: 'A Lambda writes output to the bucket that triggers it. What happens?',
      options: ['It loops forever, billing each time', 'AWS ignores the write', 'It runs once', 'It errors on deploy'],
      answer: 'It loops forever, billing each time',
      explanation: 'Use separate prefixes or buckets.',
      stepId: 'more-traps',
    },
    {
      id: 'aws-trap-first',
      prompt: 'A dev account costs $400 a month with almost no traffic. Where do you look first?',
      options: ['Per-hour resources: NAT gateways, load balancers, Multi-AZ DBs, EKS', 'Savings Plans', 'Lambda invocations', 'S3 requests'],
      answer: 'Per-hour resources: NAT gateways, load balancers, Multi-AZ DBs, EKS',
      explanation: 'Fix the architecture before discounts.',
      stepId: 'dev-account',
    },
    {
      id: 'aws-trap-savings',
      prompt: 'When do Savings Plans and Graviton start to matter?',
      options: ['Once something runs 24×7', 'From day one', 'Never for small accounts', 'Only for Lambda'],
      answer: 'Once something runs 24×7',
      explanation: 'Until then, removing idle resources saves more.',
      stepId: 'weekly',
    },
  ],
}
