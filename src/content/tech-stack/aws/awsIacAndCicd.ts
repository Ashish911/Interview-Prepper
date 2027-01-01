import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/AWS/AWS on a small budget masterclass.md,
 * Part 5 and the interview playbook, with Questions from its interview bank,
 * Q36–40 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const board = boardVisual({
  tools: {
    title: 'Choosing an IaC tool',
    items: [
      { id: 'cdk', name: 'AWS CDK', detail: 'TypeScript, Java, Python; high-level constructs', tone: 'orange' },
      { id: 'terraform', name: 'Terraform, OpenTofu', detail: 'HCL; multi-cloud; most common in job ads', tone: 'violet' },
      { id: 'sam', name: 'AWS SAM', detail: 'Serverless apps with local testing', tone: 'green' },
      { id: 'cfn', name: 'CloudFormation', detail: 'What CDK and SAM generate; rarely hand-written', tone: 'paper' },
    ],
    caption: 'On a small budget, the biggest saving is environments that exist only while you need them.',
  },
  monitoring: {
    title: 'Monitoring for pennies',
    items: [
      { id: '5xx', name: 'An alarm on 5xx errors', tone: 'rose' },
      { id: 'lambda', name: 'An alarm on Lambda errors', detail: 'Or ECS task restarts', tone: 'orange' },
      { id: 'sns', name: 'Email through SNS', tone: 'blue' },
      { id: 'traces', name: 'X-Ray or OpenTelemetry', detail: 'Only when you need traces', tone: 'paper' },
    ],
    caption: 'CloudWatch’s always-free allowance covers a handful of metrics, alarms and a few GB of logs.',
  },
})

const flow = cacheFlowVisual({
  pipeline: {
    title: 'CI/CD on push to main',
    nodes: [
      { id: 'gh', name: 'GitHub', sub: 'Actions', tone: 'violet' },
      { id: 'role', name: 'IAM role', sub: 'via OIDC', tone: 'orange' },
      { id: 'ecr', name: 'ECR', sub: 'image', tone: 'blue' },
      { id: 'deploy', name: 'Deploy', sub: 'cdk / ECS', tone: 'green' },
    ],
    arrows: [
      { from: 'gh', to: 'role', label: 'assume: this repo, this branch' },
      { from: 'gh', to: 'ecr', label: 'test, build, push' },
      { from: 'gh', to: 'deploy', label: 'cdk deploy or update service' },
    ],
    caption: 'No access keys stored in GitHub. Front end: build, s3 sync --delete, then invalidate index.html.',
  },
})

export const awsIacAndCicd: TechnicalTopic = {
  kind: 'technical',
  id: 'aws-iac-and-cicd',
  title: 'Infrastructure as Code and CI/CD on a Budget',
  summary: 'CDK, Terraform and SAM, a serverless API in CDK, keyless CI/CD with OIDC, and cheap monitoring.',
  steps: [
    {
      id: 'tools',
      heading: 'Choosing an IaC tool',
      explanation:
        'Define every resource in code, so you can create a whole environment for a demo and **delete it completely** afterwards.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'cdk',
      heading: 'A serverless API in CDK',
      explanation:
        'A table, a function and an HTTP API in a few lines. `grantReadWriteData` generates least-privilege IAM for you. `cdk deploy` creates it; `cdk destroy` removes it.\n\n`RemovalPolicy.DESTROY` is fine for demos, never for real data. Check the latest Lambda runtime identifiers in the CDK docs.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `const table = new dynamodb.TableV2(this, 'Orders', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  billing: dynamodb.Billing.onDemand(),
  removalPolicy: RemovalPolicy.DESTROY,   // demos only
});
const fn = new nodejs.NodejsFunction(this, 'Api', {
  entry: 'src/handler.ts', runtime: lambda.Runtime.NODEJS_24_X,
  architecture: lambda.Architecture.ARM_64,
  environment: { TABLE: table.tableName },
});
table.grantReadWriteData(fn);             // least-privilege IAM
new apigwv2.HttpApi(this, 'Http', {
  defaultIntegration: new integrations.HttpLambdaIntegration('Int', fn),
});`,
      },
    },
    {
      id: 'pipeline',
      heading: 'CI/CD with GitHub Actions',
      explanation:
        'An IAM OIDC provider for GitHub and a deploy role that trusts **only your repository and branch**. On push: test, build, push to ECR, then deploy. Preview environments per pull request are cheap with serverless, and destroyed on merge.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'monitoring',
      heading: 'Monitoring and the interview angle',
      explanation:
        'Two alarms and an email are enough to start. In interviews, cost awareness stands out: name each piece’s **billing model** and what it costs at **zero traffic**. To reduce a bill: idle per-hour resources first, then right-sizing, Graviton, Savings Plans, storage lifecycle and log retention.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'aws-iac-why',
      prompt: 'What is the biggest budget benefit of infrastructure as code?',
      options: ['Environments exist only while needed, and are deleted completely afterwards', 'Free support', 'Faster Lambdas', 'Lower per-hour prices'],
      answer: 'Environments exist only while needed, and are deleted completely afterwards',
      explanation: 'cdk destroy removes everything cdk deploy created.',
      stepId: 'tools',
    },
    {
      id: 'aws-iac-terraform',
      prompt: 'Which IaC tool also works for GCP and appears most in job ads?',
      options: ['CloudFormation', 'Terraform / OpenTofu', 'AWS SAM', 'AWS CDK'],
      answer: 'Terraform / OpenTofu',
      explanation: 'CDK suits teams already writing TypeScript or Java.',
      stepId: 'tools',
    },
    {
      id: 'aws-iac-grant',
      prompt: 'What does table.grantReadWriteData(fn) do in CDK?',
      options: ['Copies data into the function', 'Generates a least-privilege IAM policy for the function', 'Nothing at deploy time', 'Makes the table public'],
      answer: 'Generates a least-privilege IAM policy for the function',
      explanation: 'The grant* methods write IAM for you.',
      stepId: 'cdk',
    },
    {
      id: 'aws-iac-destroy',
      prompt: 'When is RemovalPolicy.DESTROY on a table acceptable?',
      options: ['For demos, never for real data', 'Only in production', 'Always', 'Never'],
      answer: 'For demos, never for real data',
      explanation: 'It deletes the table, and its data, with the stack.',
      stepId: 'cdk',
    },
    {
      id: 'aws-iac-oidc',
      prompt: 'What should the GitHub deploy role trust?',
      options: ['Any GitHub repository', 'An access key in secrets', 'Everyone in your organisation', 'Only your repository and branch, through OIDC'],
      answer: 'Only your repository and branch, through OIDC',
      explanation: 'No access keys stored in GitHub.',
      stepId: 'pipeline',
    },
    {
      id: 'aws-iac-zero-traffic',
      prompt: 'What makes an AWS design answer stand out in interviews?',
      options: ['Avoiding managed services', 'Always choosing Kubernetes', 'Using the most services', 'Naming each piece’s billing model and its cost at zero traffic'],
      answer: 'Naming each piece’s billing model and its cost at zero traffic',
      explanation: 'Few developers show cost awareness.',
      stepId: 'monitoring',
    },
  ],
}
