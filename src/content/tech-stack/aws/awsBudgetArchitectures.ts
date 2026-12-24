import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/AWS/AWS on a small budget masterclass.md,
 * Part 3, with Questions from its interview bank, Q21–27 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const bars = barsVisual({
  shapes: {
    title: 'Three shapes, per month',
    bars: [
      { id: 'serverless', name: 'A: Serverless', value: 5, label: '$0–5', tone: 'green' },
      { id: 'server', name: 'C: One server', value: 15, label: '$5–15', tone: 'blue' },
      { id: 'containers', name: 'B: Containers', value: 45, label: '$25–45', tone: 'orange' },
    ],
    caption: 'Upper ends of the masterclass’s ranges. Serverless is cheapest at low traffic.',
  },
})

const flow = cacheFlowVisual({
  serverless: {
    title: 'A: Serverless',
    nodes: [
      { id: 'cf', name: 'CloudFront', sub: 'S3: React', tone: 'blue' },
      { id: 'api', name: 'HTTP API', tone: 'violet' },
      { id: 'lambda', name: 'Lambda', tone: 'orange' },
      { id: 'ddb', name: 'DynamoDB', tone: 'green' },
    ],
    arrows: [
      { from: 'cf', to: 'api', label: '/api calls' },
      { from: 'api', to: 'lambda', label: 'invoke' },
      { from: 'lambda', to: 'ddb', label: 'read, write' },
    ],
    caption: 'No idle cost and nothing to patch, but cold starts, a 15-minute limit and access-pattern-first modelling.',
  },
  containers: {
    title: 'B: Containers',
    nodes: [
      { id: 'alb', name: 'ALB', sub: '~$16', tone: 'orange' },
      { id: 'fargate', name: 'Fargate', sub: 'Spring Boot', tone: 'blue' },
      { id: 'rds', name: 'RDS', sub: '~$14', tone: 'violet' },
    ],
    arrows: [
      { from: 'alb', to: 'fargate', label: 'HTTPS' },
      { from: 'fargate', to: 'rds', label: 'JDBC' },
    ],
    caption: 'Spring Boot runs unchanged, close to production practice. The ALB and RDS bill every hour.',
  },
  server: {
    title: 'C: One server',
    nodes: [
      { id: 'caddy', name: 'Caddy', sub: 'auto HTTPS', tone: 'green' },
      { id: 'api', name: 'API', sub: 'container', tone: 'blue' },
      { id: 'pg', name: 'Postgres', sub: 'container', tone: 'violet' },
      { id: 's3', name: 'S3', sub: 'backups', tone: 'paper' },
    ],
    arrows: [
      { from: 'caddy', to: 'api', label: 'proxy' },
      { from: 'api', to: 'pg', label: 'on a volume' },
      { from: 'pg', to: 's3', label: 'nightly pg_dump', later: true },
    ],
    caption: 'Docker Compose on Lightsail or a t4g.small: cheapest always-on, but no HA and you patch it.',
  },
})

const board = boardVisual({
  choosing: {
    title: 'Choosing',
    items: [
      { id: 'demo', name: 'Cheapest long-lived demo', detail: 'A: serverless', holds: 'A', tone: 'green' },
      { id: 'interview', name: 'Production-style Spring', detail: 'B: switched off when not demoing', holds: 'B', tone: 'orange' },
      { id: 'side', name: 'Always-on side project', detail: 'C: if you don’t mind operations', holds: 'C', tone: 'blue' },
      { id: 'spiky', name: 'Spiky or unknown traffic', detail: 'A', holds: 'A', tone: 'green' },
    ],
    caption: 'A pure HTML/CSS site needs only S3 + CloudFront, or Amplify Hosting, plus Route 53.',
  },
})

export const awsBudgetArchitectures: TechnicalTopic = {
  kind: 'technical',
  id: 'aws-budget-architectures',
  title: 'Three Budget Architectures',
  summary: 'Serverless, containers and a single server for a React + API + database app, and how to choose.',
  steps: [
    {
      id: 'shapes',
      heading: 'Three shapes',
      explanation:
        'For a React front end, an API and a database, three shapes cover almost every budget. **Serverless** costs nearly nothing when idle; **containers** cost a steady amount but run Spring Boot unchanged; **one server** is cheapest always-on but makes you the operator.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'serverless',
      heading: 'A. Serverless',
      explanation:
        'React in S3 behind CloudFront; an HTTP API → Lambda → DynamoDB; Cognito if you need sign-in. Everything fits inside the always-free limits at portfolio traffic.\n\nSpring Boot is possible with SnapStart or Spring Cloud Function, but Node or lightweight Java fits Lambda better.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'containers',
      heading: 'B. Containers',
      explanation:
        'The same image you run locally, on Fargate through ECS Express Mode, with RDS PostgreSQL. To keep it cheap: run tasks in **public subnets** with public IPs instead of paying for a NAT gateway (security groups still restrict access), use ARM, one task, single-AZ RDS, and stop RDS when idle (it restarts itself after 7 days).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'server',
      heading: 'C. One server',
      explanation:
        'A Lightsail instance or EC2 t4g.small running Docker Compose: Caddy for automatic HTTPS, the API, Postgres on a volume, and a nightly `pg_dump` to S3. It mirrors your local Compose file, on one bill. Scaling means a bigger box.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'choosing',
      heading: 'Choosing',
      explanation:
        'Start serverless for spiky or low traffic; switch to containers for long-running processes, existing Spring Boot code, or steady load where per-request pricing gets expensive.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'aws-arch-cheapest',
      prompt: 'Which shape is cheapest for a portfolio demo that stays up for months?',
      options: ['Serverless: S3, CloudFront, Lambda, DynamoDB', 'Fargate with RDS', 'EKS', 'Three EC2 instances'],
      answer: 'Serverless: S3, CloudFront, Lambda, DynamoDB',
      explanation: 'About $0–5 a month, with no idle cost.',
      stepId: 'shapes',
    },
    {
      id: 'aws-arch-lambda-limit',
      prompt: 'What is a hard limit of the serverless shape?',
      options: ['15 minutes per Lambda invocation', 'No HTTPS', 'No databases', '100 requests a day'],
      answer: '15 minutes per Lambda invocation',
      explanation: 'Also cold starts and access-pattern-first DynamoDB modelling.',
      stepId: 'serverless',
    },
    {
      id: 'aws-arch-fixed',
      prompt: 'In the containers shape, what bills every hour even at zero traffic?',
      options: ['The ALB and RDS', 'Fargate requests', 'CloudFront', 'Nothing'],
      answer: 'The ALB and RDS',
      explanation: 'About $16 and $14 a month.',
      stepId: 'containers',
    },
    {
      id: 'aws-arch-public-subnet',
      prompt: 'How does the budget containers shape avoid a NAT gateway?',
      options: ['Tasks run in public subnets with public IPs; security groups restrict access', 'It uses a VPN', 'It disables networking', 'It can’t'],
      answer: 'Tasks run in public subnets with public IPs; security groups restrict access',
      explanation: 'That saves about $33 a month.',
      stepId: 'containers',
    },
    {
      id: 'aws-arch-rds-stop',
      prompt: 'You stop a dev RDS instance. What happens after 7 days?',
      options: ['It restarts itself', 'It is deleted', 'It stays stopped', 'It moves to Aurora'],
      answer: 'It restarts itself',
      explanation: 'Stop it again, or schedule it.',
      stepId: 'containers',
    },
    {
      id: 'aws-arch-one-server',
      prompt: 'What is the main weakness of the one-server shape?',
      options: ['No high availability, and you patch and back it up', 'It is the most expensive', 'It can’t run Docker', 'No HTTPS'],
      answer: 'No high availability, and you patch and back it up',
      explanation: 'It is the cheapest always-on option.',
      stepId: 'server',
    },
    {
      id: 'aws-arch-spiky',
      prompt: 'Which shape suits spiky or unknown traffic?',
      options: ['Serverless', 'One server', 'Containers with one task', 'A reserved instance'],
      answer: 'Serverless',
      explanation: 'It scales automatically and costs nothing when idle.',
      stepId: 'choosing',
    },
  ],
}
