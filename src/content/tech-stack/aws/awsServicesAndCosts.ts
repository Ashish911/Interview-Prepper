import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/AWS/AWS on a small budget masterclass.md,
 * Part 2, with Questions from its interview bank, Q8–20 (ADR-0001). Prices are
 * the masterclass’s approximate us-east-1 figures for December 2026. Nothing
 * here may contradict them; new facts go back into them.
 */

const bars = barsVisual({
  compute: {
    title: 'Compute, per month',
    bars: [
      { id: 'lambda', name: 'Lambda', value: 0.3, label: '~$0', tone: 'green' },
      { id: 'lightsail', name: 'Lightsail', value: 5, label: 'from $5', tone: 'blue' },
      { id: 'ec2', name: 'EC2 t4g.micro', value: 6, label: '~$6', tone: 'violet' },
      { id: 'fargate', name: 'Fargate 0.25', value: 9, label: '~$9', tone: 'orange' },
      { id: 'express', name: 'ECS Express', value: 25, label: '~$25', tone: 'rose' },
    ],
    caption: 'Approximate us-east-1, Dec 2026. ECS Express includes its ALB; Fargate alone usually needs one too.',
  },
  fixed: {
    title: 'Hourly, even at zero traffic',
    bars: [
      { id: 'nat', name: 'NAT gateway', value: 33, label: '~$33', tone: 'rose' },
      { id: 'alb', name: 'ALB', value: 16, label: '~$16+', tone: 'orange' },
      { id: 'rds', name: 'RDS t4g.micro', value: 14, label: '~$14', tone: 'violet' },
      { id: 'ipv4', name: 'Public IPv4', value: 3.6, label: '~$3.60', tone: 'blue' },
      { id: 'zone', name: 'Route 53 zone', value: 0.5, label: '$0.50', tone: 'paper' },
    ],
    caption: 'Per month each. The NAT gateway is the most common surprise bill.',
  },
})

const board = boardVisual({
  data: {
    title: 'Data services',
    items: [
      { id: 'dynamo', name: 'DynamoDB on-demand', detail: '~$0 at portfolio traffic; 25 GB free', mark: 'NO IDLE', markTone: 'green', tone: 'green' },
      { id: 'rds', name: 'RDS PostgreSQL', detail: '~$12 + storage; Multi-AZ doubles it', tone: 'blue' },
      { id: 'aurora', name: 'Aurora Serverless v2', detail: 'Can scale to 0 ACU and pause', tone: 'violet' },
      { id: 's3', name: 'S3 Standard', detail: '$0.023 per GB-month', tone: 'orange' },
      { id: 'cache', name: 'ElastiCache Serverless', detail: 'A minimum monthly charge: skip at first', tone: 'paper' },
    ],
    caption: 'Learn DynamoDB single-table design; it has no idle cost.',
  },
  glue: {
    title: 'Edge and glue',
    items: [
      { id: 'cloudfront', name: 'CloudFront', detail: '1 TB and 10M requests a month free', tone: 'green' },
      { id: 'apigw', name: 'API Gateway HTTP API', detail: '$1.00 per million requests', tone: 'blue' },
      { id: 'cognito', name: 'Cognito', detail: '10,000 MAU free on Lite and Essentials', tone: 'violet' },
      { id: 'queues', name: 'SQS, SNS, EventBridge', detail: '1M requests a month free', tone: 'orange' },
      { id: 'params', name: 'Parameter Store', detail: 'Standard free; Secrets Manager $0.40', tone: 'paper' },
    ],
    caption: 'CloudWatch Logs costs $0.50 per GB ingested: set retention.',
  },
})

export const awsServicesAndCosts: TechnicalTopic = {
  kind: 'technical',
  id: 'aws-services-and-costs',
  title: 'The AWS Services That Matter',
  summary: 'Compute, data, networking and glue services for a full-stack app, how each bills, and what it costs.',
  steps: [
    {
      id: 'compute',
      heading: 'Compute',
      explanation:
        'About fifteen services cover a full-stack app. **Lambda** is usually free inside 1M requests and 400,000 GB-seconds a month; Java needs SnapStart for cold starts. **Fargate** runs a container 24×7 for about $9 (ARM ~20% cheaper). **ECS Express Mode** is AWS’s recommended replacement for App Runner. **EC2** is the cheapest always-on server, but you patch it.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'data',
      heading: 'Data',
      explanation:
        '**DynamoDB** on-demand has no idle cost. **RDS PostgreSQL** bills by the hour, and Multi-AZ doubles it; keep dev single-AZ. **Aurora Serverless v2** can scale to zero and pause when idle, at the price of cold-resume latency. Cache in-process or in DynamoDB before paying for ElastiCache.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'fixed',
      heading: 'Networking costs that don’t sleep',
      explanation:
        'A **NAT gateway** costs about $33 a month to exist, plus $0.045 per GB. An **ALB** costs about $16 at zero traffic. Every **public IPv4 address** costs about $3.60 a month, including those on EC2, ALB nodes and NAT gateways.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'glue',
      heading: 'Edge and glue',
      explanation:
        'Put **CloudFront** in front of S3 and APIs: its egress is cheaper than direct. **HTTP APIs** are cheaper and simpler than REST APIs for most uses. Use **Parameter Store** SecureString instead of Secrets Manager on a budget.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'aws-svc-lambda-free',
      prompt: 'Roughly what does Lambda cost at portfolio traffic?',
      options: ['Usually $0, inside the always-free allowance', 'About $9 a month', 'About $33 a month', 'It has a minimum charge'],
      answer: 'Usually $0, inside the always-free allowance',
      explanation: '1M requests and 400,000 GB-seconds a month are free.',
      stepId: 'compute',
    },
    {
      id: 'aws-svc-app-runner',
      prompt: 'What does AWS recommend in place of App Runner?',
      options: ['ECS Express Mode', 'Elastic Beanstalk', 'Lightsail', 'EKS'],
      answer: 'ECS Express Mode',
      explanation: 'It creates the service, HTTPS load balancer and auto scaling.',
      stepId: 'compute',
    },
    {
      id: 'aws-svc-graviton',
      prompt: 'How much cheaper are ARM (Graviton) Fargate tasks, roughly?',
      options: ['About 20%', 'About 50%', 'They cost more', 'Free'],
      answer: 'About 20%',
      explanation: 'An easy saving for containers that run on ARM.',
      stepId: 'compute',
    },
    {
      id: 'aws-svc-multi-az',
      prompt: 'What does Multi-AZ do to an RDS bill?',
      options: ['Roughly doubles it', 'Nothing', 'Halves it', 'Adds $1'],
      answer: 'Roughly doubles it',
      explanation: 'Keep dev databases single-AZ.',
      stepId: 'data',
    },
    {
      id: 'aws-svc-idle-db',
      prompt: 'Which database has no idle cost at all?',
      options: ['DynamoDB on-demand', 'RDS PostgreSQL', 'ElastiCache Serverless', 'Aurora provisioned'],
      answer: 'DynamoDB on-demand',
      explanation: 'It bills per request and storage, with 25 GB free.',
      stepId: 'data',
    },
    {
      id: 'aws-svc-nat',
      prompt: 'What does a NAT gateway cost just to exist?',
      options: ['About $33 a month, plus per-GB processing', 'Nothing', 'About $3 a month', 'Only per GB'],
      answer: 'About $33 a month, plus per-GB processing',
      explanation: 'The most common surprise bill.',
      stepId: 'fixed',
    },
    {
      id: 'aws-svc-ipv4',
      prompt: 'Why can an idle Elastic IP cost money?',
      options: ['Every public IPv4 address bills by the hour', 'It doesn’t', 'Only in Sydney', 'Only when attached'],
      answer: 'Every public IPv4 address bills by the hour',
      explanation: 'About $3.60 a month each.',
      stepId: 'fixed',
    },
    {
      id: 'aws-svc-http-api',
      prompt: 'Which API Gateway flavour suits most budget APIs?',
      options: ['HTTP API', 'REST API', 'WebSocket API', 'None: use an ALB'],
      answer: 'HTTP API',
      explanation: 'Cheaper and simpler, at $1.00 per million requests.',
      stepId: 'glue',
    },
  ],
}
