import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Serverless/Serverless masterclass.md,
 * section "How Lambda scales" and self-check question 1 (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const apigw: FlowNode = { id: 'apigw', name: 'API Gateway', tone: 'blue' }
const env = (n: number, holds?: string, tone: FlowNode['tone'] = 'orange'): FlowNode => ({
  id: `env${n}`,
  name: `Env ${n}`,
  holds,
  tone,
})

const frames: Record<string, FlowFrame> = {
  environments: {
    title: 'One request per environment',
    nodes: [apigw, env(1, 'req A'), env(2, 'req B'), env(3, 'req C')],
    arrows: [
      { from: 'apigw', to: 'env1', label: 'request A' },
      { from: 'apigw', to: 'env2', label: 'request B' },
      { from: 'apigw', to: 'env3', label: 'request C' },
    ],
    caption: 'Each environment handles one request at a time, so concurrency equals environments in use.',
  },
  'scaling-rate': {
    title: 'Over the limit',
    nodes: [
      { id: 'clients', name: 'Spike', sub: '10,000 at once', tone: 'violet' },
      { id: 'fn', name: 'Function', sub: '+1,000 envs / 10 s', holds: 'scaling', tone: 'orange' },
    ],
    arrows: [
      { from: 'clients', to: 'fn', label: 'within capacity' },
      { from: 'fn', to: 'clients', label: '429 for the rest', tone: 'rose' },
    ],
    caption: 'A spike to 10,000 concurrent takes about 100 seconds to absorb. Requests over the limit are throttled.',
  },
  reserved: {
    title: 'Reserved concurrency',
    nodes: [
      { id: 'sqs', name: 'SQS', holds: 'backlog', tone: 'green' },
      { id: 'fn', name: 'Function', sub: 'reserved: 50', holds: 'max 50', tone: 'orange' },
      { id: 'rds', name: 'Postgres', tone: 'green' },
    ],
    arrows: [
      { from: 'sqs', to: 'fn', label: 'messages' },
      { from: 'fn', to: 'rds', label: 'at most 50 at once', tone: 'green' },
    ],
    caption: 'Reserved concurrency guarantees the function a slice of the pool and caps it, protecting the database.',
  },
  'cold-starts': {
    title: 'Cold start',
    nodes: [apigw, env(4, 'init…', 'muted')],
    arrows: [
      { from: 'apigw', to: 'env4', label: 'first request' },
      { from: 'env4', to: 'env4', label: 'download, runtime, init' },
      { from: 'env4', to: 'apigw', label: 'reply, seconds later', tone: 'rose' },
    ],
    caption: 'A new environment must load code, start the runtime and run init before its first request.',
  },
  'account-quota': {
    title: 'One pool per account',
    nodes: [
      { id: 'pool', name: 'Account', sub: '1,000/Region', holds: 'full', tone: 'rose' },
      { id: 'runaway', name: 'Runaway fn', holds: '990', tone: 'orange' },
      { id: 'checkout', name: 'Checkout', holds: 'blocked', tone: 'rose' },
    ],
    arrows: [
      { from: 'runaway', to: 'pool', label: 'takes almost all' },
      { from: 'checkout', to: 'pool', label: 'needs 20: throttled', tone: 'rose' },
    ],
    caption: 'Every function shares the account’s concurrency, so one runaway function can starve the rest.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'hard-limits': {
    title: 'Limits that shape designs',
    items: [
      { id: 'timeout', name: 'Timeout', detail: 'Long jobs → Step Functions, Fargate', mark: '15 MIN', tone: 'rose', markTone: 'rose' },
      { id: 'memory', name: 'Memory', detail: '1,769 MB = 1 vCPU; more is often cheaper', mark: '128MB–10GB', tone: 'blue', markTone: 'blue' },
      { id: 'payload', name: 'Payload', detail: '1 MB async; big data by S3 reference', mark: '6 MB SYNC', tone: 'orange', markTone: 'orange' },
      { id: 'package', name: 'Package', detail: 'Or a 10 GB image; fat JARs push it', mark: '250 MB', tone: 'violet', markTone: 'violet' },
    ],
    caption: 'CPU scales with memory, so a bigger setting can make a function both faster and cheaper.',
  },
  'cold-start-fixes': {
    title: 'Cutting cold starts',
    items: [
      { id: 'snapstart', name: 'SnapStart', detail: 'Restore an initialised snapshot', mark: 'FIRST', tone: 'green', markTone: 'green' },
      { id: 'framework', name: 'Lighter framework', detail: 'Micronaut, Quarkus, GraalVM native', tone: 'blue' },
      { id: 'init', name: 'Init outside the handler', detail: 'Reused by warm invocations', tone: 'blue' },
      { id: 'provisioned', name: 'Provisioned concurrency', detail: 'For strict latency targets', mark: 'PAID', tone: 'orange', markTone: 'orange' },
      { id: 'runtime', name: 'Fast runtime', detail: 'Node.js and Python start fast', tone: 'violet' },
    ],
    caption: 'SnapStart covers Java 11+, Python 3.12+, .NET 8+ and, from July 2026, container images.',
  },
})

export const howLambdaScales: TechnicalTopic = {
  kind: 'technical',
  id: 'how-lambda-scales',
  title: 'How Lambda Scales',
  summary: 'Concurrency maths, the quotas that shape designs, reserved and provisioned concurrency, and cold starts.',
  steps: [
    {
      id: 'environments',
      heading: 'Environments, not servers',
      explanation:
        'Lambda scales by creating more **execution environments**. Each environment handles **one request at a time**, so concurrency equals the number of environments in use.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'concurrency-maths',
      heading: 'Concurrency maths',
      explanation:
        'Little’s law applies directly: **concurrency = requests per second × average duration**.\n\n5,000 requests per second at 200 ms needs **1,000 concurrent executions**. That’s the whole default account quota in a Region.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `concurrency = requests per second × average duration (s)

5,000 req/s × 0.2 s = 1,000 concurrent executions
                    = the whole default quota in a Region`,
      },
    },
    {
      id: 'account-quota',
      heading: 'One pool per account',
      explanation:
        'Account concurrency is **1,000 per Region by default**, and can be raised to tens of thousands. New accounts start lower.\n\nEvery function shares that pool, so **one runaway function can starve every other function**.',
      callout: { kind: 'watch-out', text: 'Lambda isn’t infinitely scalable: quotas and whatever sits downstream limit it.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scaling-rate',
      heading: 'The scaling rate',
      explanation:
        'Each function can add **1,000 execution environments every 10 seconds**. A sudden spike to 10,000 concurrent executions takes about **100 seconds** to absorb.\n\nRequests over the limit are **throttled** (HTTP 429).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hard-limits',
      heading: 'Limits that shape designs',
      explanation:
        '**Timeout: 15 minutes**, so long jobs belong in Step Functions, Fargate or AWS Batch. **Memory: 128 MB to 10,240 MB**; CPU scales with memory, and **1,769 MB equals one vCPU**, so more memory often makes a function faster and cheaper.\n\n**Payload: 6 MB** each way for synchronous calls, 1 MB for asynchronous; pass large data by S3 reference. **Package: 250 MB** unzipped, or a 10 GB container image; fat Spring Boot JARs push this.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'reserved',
      heading: 'Reserved and provisioned',
      explanation:
        '**Reserved concurrency** guarantees a function a slice of the pool **and caps it**. Use it to protect a database from a flood of functions.\n\n**Provisioned concurrency** keeps N environments initialised and warm, so there are no cold starts. You pay for them even when they’re idle.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'cold-starts',
      heading: 'Cold starts',
      explanation:
        'A new environment must download the code, start the runtime and run your init code before it handles its first request. For **Java with Spring**, that can take **several seconds**.\n\nThe symptom: a Spring Boot API on Lambda with p50 of 80 ms but p99 of 6 seconds.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'init-outside',
      heading: 'Initialise outside the handler',
      explanation:
        'Create SDK clients and connections in the handler’s **outer scope**. Lambda runs that code once per environment, during init, and every later invocation reuses it.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public class OrderHandler implements RequestHandler<Order, String> {

  // Outer scope: built once per environment, during init
  private static final S3Client S3_CLIENT = S3Client.builder().build();

  @Override
  public String handleRequest(Order order, Context context) {
    // Inside: runs on every invocation, reusing S3_CLIENT
    S3_CLIENT.putObject(receiptRequest(order), receiptBody(order));
    return "Success";
  }
}`,
      },
    },
    {
      id: 'cold-start-fixes',
      heading: 'Cutting cold starts',
      explanation:
        '**SnapStart** snapshots the initialised environment and restores from it. It supports Java 11+, Python 3.12+ and .NET 8+, and as of July 2026 container images too, with no extra charge for Java.\n\nOr use a **lighter framework** (Micronaut, Quarkus, Spring Cloud Function, GraalVM native images), **provisioned concurrency** for strict latency targets, or a fast-starting runtime: Node.js and Python start fast.',
      callout: { kind: 'key-idea', text: 'SnapStart, a slimmer framework, init outside the handler, provisioned concurrency.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'lam-concurrency',
      prompt: '5,000 requests per second at 200 ms average. How many concurrent executions?',
      options: ['5,000', '200', '1,000', '25,000'],
      answer: '1,000',
      explanation: '5,000 × 0.2 = 1,000: the whole default account quota in a Region.',
      stepId: 'concurrency-maths',
    },
    {
      id: 'lam-quota',
      prompt: 'What is Lambda’s default account concurrency per Region?',
      options: ['1,000', 'Unlimited', '100', '10,000'],
      answer: '1,000',
      explanation: 'It can be raised to tens of thousands, and every function shares it.',
      stepId: 'account-quota',
    },
    {
      id: 'lam-rate',
      prompt: 'Traffic spikes to need 10,000 concurrent executions on one function. Roughly how long until Lambda absorbs it?',
      options: ['Instantly', 'About 100 seconds', 'About 10 minutes', 'About 10 seconds'],
      answer: 'About 100 seconds',
      explanation: 'Each function adds 1,000 environments every 10 seconds; requests over the limit get 429s.',
      stepId: 'scaling-rate',
    },
    {
      id: 'lam-memory',
      prompt: 'Why can giving a Lambda more memory make it faster and cheaper?',
      options: [
        'CPU scales with memory: 1,769 MB equals one vCPU, so it finishes sooner',
        'Memory is free above 1 GB',
        'Billing ignores memory',
        'More memory disables cold starts',
      ],
      answer: 'CPU scales with memory: 1,769 MB equals one vCPU, so it finishes sooner',
      explanation: 'Shorter duration can outweigh the higher per-millisecond price.',
      stepId: 'hard-limits',
    },
    {
      id: 'lam-timeout',
      prompt: 'A job takes 40 minutes. Where should it run?',
      options: ['Step Functions, Fargate or AWS Batch', 'Lambda@Edge', 'A Lambda with a longer timeout', 'A Lambda with more memory'],
      answer: 'Step Functions, Fargate or AWS Batch',
      explanation: 'Lambda’s timeout is 15 minutes.',
      stepId: 'hard-limits',
    },
    {
      id: 'lam-reserved',
      prompt: 'How do you stop a flood of function executions overwhelming your database?',
      options: ['Reserved concurrency, which caps the function', 'Provisioned concurrency', 'SnapStart', 'A bigger memory setting'],
      answer: 'Reserved concurrency, which caps the function',
      explanation: 'It guarantees the function a slice of the pool and limits it to that slice.',
      stepId: 'reserved',
    },
    {
      id: 'lam-provisioned',
      prompt: 'Which control removes cold starts but costs money even while idle?',
      options: ['Provisioned concurrency', 'Account quota increase', 'SnapStart', 'Reserved concurrency'],
      answer: 'Provisioned concurrency',
      explanation: 'It keeps N environments initialised and warm.',
      stepId: 'reserved',
    },
    {
      id: 'lam-p99',
      prompt: 'A Spring Boot API on Lambda has p50 of 80 ms but p99 of 6 seconds. What’s happening?',
      options: [
        'Cold starts: JVM startup plus Spring context initialisation on new environments',
        'The payload is over 6 MB',
        'API Gateway is throttling',
        'The database is slow on every request',
      ],
      answer: 'Cold starts: JVM startup plus Spring context initialisation on new environments',
      explanation: 'Most requests hit warm environments; the tail is new ones initialising.',
      stepId: 'cold-starts',
    },
    {
      id: 'lam-init',
      prompt: 'Where should a Lambda create its SDK clients?',
      options: [
        'In the API Gateway mapping template',
        'Inside the handler, fresh on every invocation',
        'In a separate Lambda',
        'In the outer scope, so they’re built once per environment and reused',
      ],
      answer: 'In the outer scope, so they’re built once per environment and reused',
      explanation: 'Lambda runs that code during init, and later invocations reuse it.',
      stepId: 'init-outside',
    },
    {
      id: 'lam-snapstart',
      prompt: 'What does SnapStart do?',
      options: [
        'Compiles Java to a native image',
        'Keeps N environments warm, billed while idle',
        'Snapshots the initialised environment and restores from it',
        'Raises the account concurrency quota',
      ],
      answer: 'Snapshots the initialised environment and restores from it',
      explanation: 'Keeping environments warm is provisioned concurrency; native images come from GraalVM.',
      stepId: 'cold-start-fixes',
    },
  ],
}
