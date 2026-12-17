import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Serverless/Serverless masterclass.md,
 * sections "Patterns and pitfalls" and "Interview playbook and self-check"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const fns = (holds: string): FlowNode => ({ id: 'fns', name: 'Functions', holds, tone: 'orange' })
const rds = (holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'rds', name: 'Postgres', sub: 'RDS', holds, tone })

const frames: Record<string, FlowFrame> = {
  'db-connections': {
    title: 'Connection flood',
    nodes: [fns('1,000'), rds('full', 'rose')],
    arrows: [
      { from: 'fns', to: 'rds', label: '1,000 connections', tone: 'rose' },
      { from: 'rds', to: 'fns', label: 'too many clients', tone: 'rose' },
    ],
    caption: 'A thousand concurrent functions each open a connection, and RDS runs out.',
  },
  'rds-proxy': {
    title: 'RDS Proxy',
    nodes: [fns('1,000'), { id: 'proxy', name: 'RDS Proxy', sub: 'pool', tone: 'blue' }, rds()],
    arrows: [
      { from: 'fns', to: 'proxy', label: '1,000 clients' },
      { from: 'proxy', to: 'rds', label: 'a few pooled connections', tone: 'green' },
    ],
    caption: 'The proxy shares a small pool of real connections among all the functions.',
  },
  'recursive-loop': {
    title: 'Recursive loop',
    nodes: [
      { id: 'bucket', name: 'S3 bucket', holds: 'uploads', tone: 'green' },
      { id: 'fn', name: 'Resize', sub: 'Lambda', tone: 'orange' },
    ],
    arrows: [
      { from: 'bucket', to: 'fn', label: 'object created' },
      { from: 'fn', to: 'bucket', label: 'write output, same bucket', tone: 'rose' },
      { from: 'bucket', to: 'fn', label: 'object created, again', tone: 'rose' },
    ],
    caption: 'The output triggers the function again, and the bill explodes. Use a separate bucket or prefix.',
  },
  'load-levelling': {
    title: 'Queue-based levelling',
    nodes: [
      { id: 'api', name: 'API', tone: 'blue' },
      { id: 'sqs', name: 'SQS', holds: 'backlog', tone: 'green' },
      { id: 'fn', name: 'Workers', sub: 'max concurrency', tone: 'orange' },
      rds(),
    ],
    arrows: [
      { from: 'api', to: 'sqs', label: 'enqueue' },
      { from: 'sqs', to: 'fn', label: 'batches' },
      { from: 'fn', to: 'rds', label: 'at a safe rate', tone: 'green' },
    ],
    caption: 'Batch size and maximum concurrency protect everything downstream.',
  },
}

const flow = cacheFlowVisual(frames)

export const serverlessPatternsAndPitfalls: TechnicalTopic = {
  kind: 'technical',
  id: 'serverless-patterns-and-pitfalls',
  title: 'Serverless Patterns and Pitfalls',
  summary: 'Connection floods, duplicates, retry storms and loops, and the patterns that work.',
  steps: [
    {
      id: 'still-distributed',
      heading: 'Still a distributed system',
      explanation:
        'Serverless removes **servers**, not **distributed-systems problems**. Most serverless incidents come from the same handful of mistakes.',
    },
    {
      id: 'db-connections',
      heading: 'Too many connections',
      explanation:
        '1,000 concurrent functions each open a Postgres connection, and RDS is exhausted.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rds-proxy',
      heading: 'Pool or avoid connections',
      explanation:
        'Put **RDS Proxy** in front, use a **Data API**, use **DynamoDB**, or cap the function with **reserved concurrency**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'duplicates',
      heading: 'Duplicate processing',
      explanation:
        'Asynchronous invocations and SQS deliver **at least once**, so a payment can be charged twice. A message whose visibility timeout runs out during a slow run, or a partial batch failure, gets processed again.\n\nUse **idempotency keys** stored by **conditional write** (Powertools for AWS Lambda has an idempotency utility), report partial batch failures, and set visibility well over the function timeout.',
      callout: { kind: 'watch-out', text: 'At-least-once delivery means a handler must be safe to run twice.' },
    },
    {
      id: 'retry-storms',
      heading: 'Retry storms and throttling',
      explanation:
        '**Retry storms**: a failing downstream API gets retried by Lambda, SQS and your SDK together. Set retry limits and backoff, use a DLQ or on-failure destination, and add circuit breakers.\n\n**Unexpected throttling**: a burst exceeds account concurrency, and unrelated functions start failing. Give critical functions reserved concurrency, raise quotas, and put a queue in front.',
    },
    {
      id: 'recursive-loop',
      heading: 'Recursive loops',
      explanation:
        'A function writes to the same S3 bucket that triggers it, and the bill explodes. Use **separate input and output prefixes or buckets**. Lambda’s recursive loop detection stops some loops.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'orchestration',
      heading: 'Don’t orchestrate in code',
      explanation:
        'One function calling another and waiting pays for both while idle. Use **Step Functions** for workflows, and **EventBridge or SNS** for fan-out.\n\nAlign timeouts too: API Gateway can time out before Lambda finishes, and the **SQS visibility timeout should be at least 6x the function timeout**.',
    },
    {
      id: 'load-levelling',
      heading: 'Patterns that work',
      explanation:
        '**API backend**: API Gateway or a function URL, then Lambda, then DynamoDB, with Cognito or JWT authorisers. **Queue-based load levelling**: API to SQS to Lambda workers, with batch size and maximum concurrency set. **Event-driven fan-out**: EventBridge rules route `OrderPlaced` to consumers that don’t know about each other.\n\n**File pipelines**: an S3 upload triggers a Lambda that writes to another bucket. **Workflows**: Step Functions, with retries, timeouts, compensation (sagas) and waits for human approval.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'serverless-playbook',
      heading: 'In a design round',
      explanation:
        'Cover why serverless fits this traffic shape, how it scales (concurrency maths, quotas, throttling), cold starts and their fixes, state and database connections, idempotency and failure paths (DLQs, retries), and when you’d move off it.\n\nA marketing email sends 50,000 users in a minute: raise quotas, give the function reserved concurrency, put SQS in front of writes, cache reads at the CDN, and use RDS Proxy or DynamoDB.',
      callout: { kind: 'watch-out', text: 'Traps: “infinitely scalable” Lambda, Java cold starts, direct RDS connections, synchronous chains.' },
    },
  ],
  questions: [
    {
      id: 'pit-connections',
      prompt: '1,000 concurrent functions exhaust your RDS connections. Which is a fix?',
      options: ['RDS Proxy', 'Provisioned concurrency', 'SnapStart', 'More memory per function'],
      answer: 'RDS Proxy',
      explanation: 'A Data API, DynamoDB, or reserved concurrency as a cap also work.',
      stepId: 'rds-proxy',
    },
    {
      id: 'pit-double-charge',
      prompt: 'An SQS-triggered Lambda sometimes charges a customer twice. Why?',
      options: [
        'SQS delivers at least once, so a timed-out or partially failed message is processed again',
        'SQS duplicates every message by design',
        'Lambda runs each message on two environments',
        'The payment API retries on its own',
      ],
      answer: 'SQS delivers at least once, so a timed-out or partially failed message is processed again',
      explanation: 'Make the handler idempotent with a key stored by conditional write, and report partial batch failures.',
      stepId: 'duplicates',
    },
    {
      id: 'pit-retry-storm',
      prompt: 'A failing downstream API gets retried by Lambda, SQS and your SDK at once. What do you add?',
      options: [
        'Retry limits with backoff, a DLQ or on-failure destination, and circuit breakers',
        'More retries',
        'Provisioned concurrency',
        'A larger payload limit',
      ],
      answer: 'Retry limits with backoff, a DLQ or on-failure destination, and circuit breakers',
      explanation: 'Layered retries multiply load on something that is already failing.',
      stepId: 'retry-storms',
    },
    {
      id: 'pit-throttle',
      prompt: 'A burst on one function makes unrelated functions start failing. Why?',
      options: [
        'They share the account’s concurrency, and the burst used it up',
        'Lambda restarts every function in the account',
        'IAM roles are shared',
        'The functions share one environment',
      ],
      answer: 'They share the account’s concurrency, and the burst used it up',
      explanation: 'Give critical functions reserved concurrency, raise quotas, and put a queue in front.',
      stepId: 'retry-storms',
    },
    {
      id: 'pit-loop',
      prompt: 'A function writes its output to the S3 bucket that triggers it. What’s the fix?',
      options: [
        'Separate input and output prefixes or buckets',
        'A longer timeout',
        'Provisioned concurrency',
        'A bigger memory size',
      ],
      answer: 'Separate input and output prefixes or buckets',
      explanation: 'Otherwise each output triggers the function again. Loop detection only stops some loops.',
      stepId: 'recursive-loop',
    },
    {
      id: 'pit-chain',
      prompt: 'One Lambda calls another and waits for it. What’s wrong, and what do you use instead?',
      options: [
        'You pay for both while one waits; use Step Functions, or EventBridge/SNS for fan-out',
        'Nothing, it’s the recommended pattern',
        'It’s too fast; add a delay',
        'It breaks IAM; use one big function',
      ],
      answer: 'You pay for both while one waits; use Step Functions, or EventBridge/SNS for fan-out',
      explanation: 'Orchestrating in code doubles the bill and the failure points.',
      stepId: 'orchestration',
    },
    {
      id: 'pit-visibility',
      prompt: 'How should an SQS queue’s visibility timeout relate to the Lambda timeout?',
      options: [
        'At least 6x the function timeout',
        'Shorter than the function timeout',
        'Exactly equal',
        'It doesn’t matter',
      ],
      answer: 'At least 6x the function timeout',
      explanation: 'Otherwise a message reappears while a slow run is still processing it.',
      stepId: 'orchestration',
    },
    {
      id: 'pit-fanout',
      prompt: 'An OrderPlaced event must reach several consumers that don’t know about each other. What fits?',
      options: ['EventBridge rules', 'One Lambda calling each consumer', 'A single SQS queue', 'A cron job'],
      answer: 'EventBridge rules',
      explanation: 'Event-driven fan-out routes one domain event to many independent consumers.',
      stepId: 'load-levelling',
    },
    {
      id: 'pit-trap',
      prompt: 'Which is an interview trap about serverless?',
      options: [
        'Calling Lambda “infinitely scalable”',
        'Mentioning reserved concurrency',
        'Using SQS for load levelling',
        'Planning for idempotency',
      ],
      answer: 'Calling Lambda “infinitely scalable”',
      explanation: 'It’s limited by quotas and by whatever sits downstream.',
      stepId: 'serverless-playbook',
    },
  ],
}
