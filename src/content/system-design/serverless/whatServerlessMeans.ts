import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Serverless/Serverless masterclass.md,
 * sections "What serverless means" and "A typical serverless architecture"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const lambda = (holds?: string): FlowNode => ({ id: 'lambda', name: 'Lambda', sub: 'function', holds, tone: 'orange' })

const frames: Record<string, FlowFrame> = {
  sync: {
    title: 'Sync: API Gateway',
    nodes: [
      { id: 'client', name: 'Client', tone: 'violet' },
      { id: 'apigw', name: 'API Gateway', tone: 'blue' },
      lambda(),
      { id: 'ddb', name: 'DynamoDB', tone: 'green' },
    ],
    arrows: [
      { from: 'client', to: 'apigw', label: 'POST /orders' },
      { from: 'apigw', to: 'lambda', label: 'invoke and wait' },
      { from: 'lambda', to: 'ddb', label: 'put item' },
      { from: 'apigw', to: 'client', label: 'result or error' },
    ],
    caption: 'Errors go straight back to the caller, so the client is the one that retries.',
  },
  async: {
    title: 'Async: S3, EventBridge',
    nodes: [
      { id: 's3', name: 'S3', sub: 'upload', tone: 'green' },
      { id: 'queue', name: 'Lambda’s queue', tone: 'paper' },
      lambda(),
      { id: 'dlq', name: 'On failure', sub: 'destination / DLQ', tone: 'rose' },
    ],
    arrows: [
      { from: 's3', to: 'queue', label: 'object created' },
      { from: 'queue', to: 'lambda', label: 'invoke' },
      { from: 'queue', to: 'lambda', label: 'retry, twice', later: true },
      { from: 'queue', to: 'dlq', label: 'still failing', tone: 'rose', later: true },
    ],
    caption: 'Lambda queues the event, retries twice, then sends it to an on-failure destination or DLQ.',
  },
  polled: {
    title: 'Polled: SQS, Kinesis',
    nodes: [
      { id: 'sqs', name: 'SQS', tone: 'green' },
      { id: 'esm', name: 'Event source', sub: 'mapping', tone: 'paper' },
      lambda('batch'),
    ],
    arrows: [
      { from: 'esm', to: 'sqs', label: 'poll' },
      { from: 'esm', to: 'lambda', label: 'invoke with a batch' },
      { from: 'esm', to: 'lambda', label: 'retry until success or expiry', later: true },
    ],
    caption: 'Lambda reads the source in batches, and retries until the message succeeds or expires.',
  },
}

const flow = cacheFlowVisual(frames)

const stack = stackVisual({
  'what-it-means': {
    title: 'Who runs what',
    layers: [
      { id: 'hardware', name: 'Servers, hardware', note: 'Provider', tone: 'paper', dim: true },
      { id: 'os', name: 'OS, patching', note: 'Provider', tone: 'paper', dim: true },
      { id: 'scaling', name: 'Scaling, capacity', note: 'Provider: down to zero', tone: 'paper', dim: true },
      { id: 'logic', name: 'Business logic', note: 'You', tone: 'green', focus: true },
    ],
    caption: 'You write the logic; the provider runs, scales and patches the rest, and bills per use, not idle.',
  },
  'more-than-functions': {
    title: 'Mostly managed services',
    layers: [
      { id: 'data', name: 'DynamoDB, S3, Aurora SL', note: 'Data', tone: 'blue' },
      { id: 'messaging', name: 'SQS, SNS, EventBridge', note: 'Messaging', tone: 'orange' },
      { id: 'flow', name: 'Step Functions, Cognito', note: 'Workflow, identity', tone: 'violet' },
      { id: 'compute', name: 'Lambda; Fargate, Cloud Run', note: 'Compute: functions or containers', tone: 'green', focus: true },
      { id: 'front', name: 'API Gateway', note: 'The front door', tone: 'paper' },
    ],
    caption: 'Functions are only the compute part; a serverless system is managed services wired together.',
  },
})

const board = boardVisual({
  'four-properties': {
    title: 'Four properties',
    items: [
      { id: 'servers', name: 'No servers to manage', detail: 'No patching, sizing, capacity plans', holds: '1', tone: 'green' },
      { id: 'scaling', name: 'Automatic scaling', detail: 'Zero to thousands, no policy', holds: '2', tone: 'blue' },
      { id: 'pay', name: 'Pay for use', detail: 'Per request and ms; idle ≈ nothing', holds: '3', tone: 'orange' },
      { id: 'ha', name: 'Built-in availability', detail: 'Across several AZs by default', holds: '4', tone: 'violet' },
    ],
    caption: 'Serverless is a scaling model as much as a hosting model.',
  },
})

const compare = compareVisual({
  'the-trade': {
    title: 'The trade',
    sides: [{ name: 'You give up', holds: '−', tone: 'rose' }, { name: 'You get', holds: '+', tone: 'green' }],
    rows: [
      { id: 'control', label: 'Control', values: ['Runtime limits', 'Less operational work'] },
      { id: 'latency', label: 'Latency', values: ['Cold starts', 'Elastic scaling'] },
      { id: 'portability', label: 'Portability', values: ['Vendor-specific APIs', 'Managed everything'] },
    ],
    caption: 'Best for spiky or unpredictable traffic, event-driven work and small teams.',
  },
})

export const whatServerlessMeans: TechnicalTopic = {
  kind: 'technical',
  id: 'what-serverless-means',
  title: 'What Serverless Means',
  summary: 'The four properties, more than functions, and how the invocation type sets retries.',
  steps: [
    {
      id: 'what-it-means',
      heading: 'Just the business logic',
      explanation:
        '**Serverless** means you write the business logic and the cloud provider runs, scales and patches everything underneath. You pay per request or per unit of work, not for idle servers.\n\nIt’s a **scaling model** as much as a hosting model: capacity follows demand automatically, down to zero.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'four-properties',
      heading: 'Four properties',
      explanation:
        '1 **No servers to manage**: no OS patching, capacity planning or instance sizing. 2 **Automatic scaling**: from zero to thousands of concurrent executions, with no autoscaling policy. 3 **Pay for use**: per request and per millisecond of compute (Lambda), or per read and write (DynamoDB on-demand); idle costs close to nothing. 4 **Built-in availability**: it runs across several AZs by default.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'more-than-functions',
      heading: 'More than functions',
      explanation:
        '**Functions as a service** (FaaS) such as AWS Lambda are the compute part. A serverless system is mostly **managed services wired together**: API Gateway, DynamoDB, S3, SQS, SNS, EventBridge, Step Functions, Cognito and Aurora Serverless.\n\nContainers can be serverless too: **Fargate** and **Cloud Run** remove server management while keeping the container model.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'the-trade',
      heading: 'The trade',
      explanation:
        'You give up control (runtime limits, cold starts, vendor-specific APIs) in exchange for less operational work and elastic scaling.\n\nIt suits **spiky or unpredictable traffic**, **event-driven work** and **small teams** best.',
      callout: { kind: 'key-idea', text: 'Less control, less ops, elastic scale. Best for spiky, event-driven work.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'sync',
      heading: 'Sync invocations',
      explanation:
        'A serverless app is a set of small functions, each triggered by an event and each writing to a managed service. **How a function is invoked determines how it retries and how errors surface.**\n\n**Sync** invocations (API Gateway) return errors straight to the caller, so the client retries.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'async',
      heading: 'Async invocations',
      explanation:
        '**Async** invocations (S3, EventBridge) are queued by Lambda and **retried twice**, then sent to an **on-failure destination or DLQ**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'polled',
      heading: 'Polled sources',
      explanation:
        '**Polled** sources (SQS, Kinesis, DynamoDB Streams) are read in batches by Lambda’s **event source mapping**, which retries until the message succeeds or expires.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'sl-pay',
      prompt: 'How is Lambda billed?',
      options: [
        'Per request and per millisecond of compute; idle costs close to nothing',
        'Per instance-hour, whether busy or idle',
        'A flat monthly fee per function',
        'Per GB stored',
      ],
      answer: 'Per request and per millisecond of compute; idle costs close to nothing',
      explanation: 'Pay for use is one of serverless’s four defining properties.',
      stepId: 'four-properties',
    },
    {
      id: 'sl-more',
      prompt: 'What is a serverless system mostly made of?',
      options: [
        'Managed services wired together, with functions as the compute part',
        'One large Lambda function',
        'Containers on EC2',
        'A single managed database',
      ],
      answer: 'Managed services wired together, with functions as the compute part',
      explanation: 'API Gateway, DynamoDB, S3, SQS, EventBridge, Step Functions and more.',
      stepId: 'more-than-functions',
    },
    {
      id: 'sl-containers',
      prompt: 'Which are serverless container platforms?',
      options: ['Fargate and Cloud Run', 'EC2 and EKS on EC2', 'Lambda and Step Functions', 'S3 and DynamoDB'],
      answer: 'Fargate and Cloud Run',
      explanation: 'They remove server management while keeping the container model.',
      stepId: 'more-than-functions',
    },
    {
      id: 'sl-fit',
      prompt: 'Which workload does serverless suit best?',
      options: [
        'Spiky or unpredictable, event-driven traffic for a small team',
        'Steady, high utilisation around the clock',
        'Jobs that run for hours',
        'GPU training',
      ],
      answer: 'Spiky or unpredictable, event-driven traffic for a small team',
      explanation: 'You trade control for less ops and elastic scaling, which pays off most when traffic is uneven.',
      stepId: 'the-trade',
    },
    {
      id: 'sl-sync-errors',
      prompt: 'A Lambda behind API Gateway throws an error. Who retries?',
      options: ['The client: sync errors go straight back to the caller', 'Lambda, twice', 'The event source mapping', 'Nobody, ever'],
      answer: 'The client: sync errors go straight back to the caller',
      explanation: 'Only async and polled invocations are retried by Lambda itself.',
      stepId: 'sync',
    },
    {
      id: 'sl-async-retry',
      prompt: 'An S3-triggered Lambda keeps failing. What happens to the event?',
      options: [
        'Lambda retries it twice, then sends it to an on-failure destination or DLQ',
        'S3 retries the upload',
        'It’s retried until it expires',
        'The error goes back to the uploader',
      ],
      answer: 'Lambda retries it twice, then sends it to an on-failure destination or DLQ',
      explanation: 'S3 invokes asynchronously, so Lambda queues and retries the event itself.',
      stepId: 'async',
    },
    {
      id: 'sl-polled',
      prompt: 'How does an SQS-triggered Lambda receive and retry messages?',
      options: [
        'The event source mapping reads batches and retries until the message succeeds or expires',
        'SQS pushes one message at a time and never retries',
        'Lambda retries twice, then drops the message',
        'The producer must retry',
      ],
      answer: 'The event source mapping reads batches and retries until the message succeeds or expires',
      explanation: 'Polled sources include SQS, Kinesis and DynamoDB Streams.',
      stepId: 'polled',
    },
  ],
}
