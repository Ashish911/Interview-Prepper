import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Serverless/Serverless masterclass.md,
 * section "Serverless vs containers vs VMs" and self-check question 4
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const frames: Record<string, FlowFrame> = {
  'cost-crossover': {
    title: 'Move the hot path',
    nodes: [
      { id: 'client', name: 'Traffic', tone: 'violet' },
      { id: 'lambda', name: 'Lambda', sub: 'spiky paths', holds: '$0 idle', tone: 'orange' },
      { id: 'fargate', name: 'Fargate', sub: 'steady paths', holds: 'busy', tone: 'blue' },
    ],
    arrows: [
      { from: 'client', to: 'lambda', label: 'occasional jobs, webhooks' },
      { from: 'client', to: 'fargate', label: 'steady, predictable API', tone: 'green' },
    ],
    caption: 'Start on Lambda, then move the hot, steady paths to containers once their traffic is predictable.',
  },
}

const flow = cacheFlowVisual(frames)

export const serverlessVsContainers: TechnicalTopic = {
  kind: 'technical',
  id: 'serverless-vs-containers',
  title: 'Serverless vs Containers vs VMs',
  summary: 'Choosing by traffic shape and runtime needs, the cost crossover, and when to move off Lambda.',
  steps: [
    {
      id: 'no-winner',
      heading: 'No outright winner',
      explanation:
        'No option wins outright. Choose by **traffic shape**, **runtime needs** and **how much operational work** your team can take on.',
    },
    {
      id: 'lambda-column',
      heading: 'Lambda (FaaS)',
      explanation:
        'You manage **code and configuration**. It **scales to zero**, in **seconds, per request**, with a **15-minute** limit. Cold starts happen, mitigated by SnapStart or provisioned concurrency. Priced **per request plus GB-seconds**.\n\nBest for spiky, event-driven or low traffic, glue code and scheduled jobs.',
    },
    {
      id: 'containers-column',
      heading: 'Serverless containers',
      explanation:
        'With **Fargate** or **Cloud Run** you manage a container image plus CPU and memory settings. Cloud Run scales to zero; ECS on Fargate usually keeps a minimum task count. Scaling takes **tens of seconds per task**, duration is unlimited, and cold starts happen on scale-out only. Priced per vCPU and GB per second while running.\n\nBest for containerised APIs with steady traffic, and long-running work.',
    },
    {
      id: 'vms-column',
      heading: 'Containers on EC2, or VMs',
      explanation:
        'ECS or EKS on EC2, or plain VMs: you manage **instances, OS, patching and cluster capacity**. No scaling to zero, and **minutes per instance** to scale, but no cold starts once running. Priced per instance-hour, with Savings Plans or Spot.\n\nBest for high steady utilisation, special hardware (GPU), and full control.',
    },
    {
      id: 'cost-crossover',
      heading: 'The cost crossover',
      explanation:
        'Serverless costs almost nothing at low or spiky load, because you pay nothing while idle. At **high, steady utilisation**, a function billed per millisecond around the clock costs more than a reserved container or instance doing the same work.\n\nA common path: start on Lambda, then move the hot, steady paths to Fargate or ECS. Run the numbers with the AWS Pricing Calculator.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'lock-in',
      heading: 'Lock-in, honestly',
      explanation:
        'Lock-in is real but often overstated. Keep business logic in **plain Java or TypeScript classes**, behind a **thin handler adapter**, so you can move it to a container later.',
      callout: { kind: 'key-idea', text: 'Thin handler, plain classes: the logic can move to a container later.' },
    },
    {
      id: 'when-to-move',
      heading: 'When to move off Lambda',
      explanation:
        'When it runs at **high, steady utilisation** (containers or reserved instances become cheaper), when jobs exceed **15 minutes**, when it needs **GPUs** or special hardware, when it needs **long-lived connections or in-memory state**, or when cold starts can’t be engineered away within the latency budget.',
    },
  ],
  questions: [
    {
      id: 'svc-choose-by',
      prompt: 'What should decide between Lambda, serverless containers and VMs?',
      options: [
        'Traffic shape, runtime needs and how much operational work the team can take on',
        'Which is newest',
        'Lambda always wins on cost',
        'VMs always win on latency',
      ],
      answer: 'Traffic shape, runtime needs and how much operational work the team can take on',
      explanation: 'No option wins outright.',
      stepId: 'no-winner',
    },
    {
      id: 'svc-zero',
      prompt: 'Which of these can scale to zero?',
      options: ['Lambda and Cloud Run', 'ECS on EC2 and plain VMs', 'ECS on Fargate with a minimum task count', 'EKS on EC2'],
      answer: 'Lambda and Cloud Run',
      explanation: 'ECS on Fargate usually keeps a minimum task count, and VMs never scale to zero.',
      stepId: 'containers-column',
    },
    {
      id: 'svc-scale-speed',
      prompt: 'Roughly how fast does each option scale?',
      options: [
        'Lambda in seconds, serverless containers in tens of seconds, VMs in minutes',
        'All three in seconds',
        'VMs fastest, Lambda slowest',
        'All three in minutes',
      ],
      answer: 'Lambda in seconds, serverless containers in tens of seconds, VMs in minutes',
      explanation: 'Lambda scales per request; containers per task; VMs per instance.',
      stepId: 'vms-column',
    },
    {
      id: 'svc-steady',
      prompt: 'A function runs at high, steady utilisation all day. What usually happens to cost?',
      options: [
        'It costs more than a reserved container or instance doing the same work',
        'It stays the cheapest option',
        'It drops to zero',
        'It’s the same as any other option',
      ],
      answer: 'It costs more than a reserved container or instance doing the same work',
      explanation: 'Per-millisecond billing around the clock overtakes a reserved, always-on box.',
      stepId: 'cost-crossover',
    },
    {
      id: 'svc-path',
      prompt: 'What’s the common migration path?',
      options: [
        'Start on Lambda, then move hot, steady paths to Fargate or ECS',
        'Start on VMs, then move everything to Lambda',
        'Pick one platform forever',
        'Run every path on both',
      ],
      answer: 'Start on Lambda, then move hot, steady paths to Fargate or ECS',
      explanation: 'Do it once their traffic is predictable, and run the numbers first.',
      stepId: 'cost-crossover',
    },
    {
      id: 'svc-lockin',
      prompt: 'How do you limit Lambda lock-in?',
      options: [
        'Keep business logic in plain classes behind a thin handler adapter',
        'Avoid managed services entirely',
        'Write everything in the handler',
        'Use only container images',
      ],
      answer: 'Keep business logic in plain classes behind a thin handler adapter',
      explanation: 'The logic can then move to a container later.',
      stepId: 'lock-in',
    },
    {
      id: 'svc-move',
      prompt: 'Which is NOT a reason to move a workload off Lambda?',
      options: [
        'Its traffic is spiky and unpredictable',
        'Its jobs run longer than 15 minutes',
        'It needs GPUs',
        'It needs long-lived connections or in-memory state',
      ],
      answer: 'Its traffic is spiky and unpredictable',
      explanation: 'Spiky, unpredictable traffic is exactly what Lambda suits.',
      stepId: 'when-to-move',
    },
  ],
}
