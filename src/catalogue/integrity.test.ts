import { describe, expect, it } from 'vitest'
import { catalogue as realCatalogue } from '../content'
import { AI } from '../content/ai/design'
import { SYSTEM_DESIGN } from '../content/system-design/design'
import { TECH_STACK } from '../content/tech-stack/design'
import { checkCatalogue } from './integrity'
import type { BehaviouralTopic, Catalogue, Question, TechnicalTopic } from './types'

const q = (id: string, stepId = 's1'): Question => ({
  id,
  prompt: `Prompt ${id}?`,
  options: ['right', 'wrong'],
  answer: 'right',
  explanation: 'Because.',
  stepId,
})

const technical = (id: string, overrides: Partial<TechnicalTopic> = {}): TechnicalTopic => ({
  kind: 'technical',
  id,
  title: id,
  summary: 'Summary.',
  steps: [
    { id: 's1', heading: 'One', explanation: 'One.' },
    { id: 's2', heading: 'Two', explanation: 'Two.' },
  ],
  questions: [1, 2, 3, 4, 5].map((n) => q(`${id}-q${n}`)),
  ...overrides,
})

const behavioural = (id: string, overrides: Partial<BehaviouralTopic> = {}): BehaviouralTopic => ({
  kind: 'behavioural',
  id,
  title: id,
  summary: 'Summary.',
  steps: [{ id: 's1', heading: 'One', explanation: 'One.' }],
  storyIds: ['story-a'],
  ...overrides,
})

function catalogueWith(topics: TechnicalTopic[], behaviouralTopics: BehaviouralTopic[] = []): Catalogue {
  return {
    sections: [
      { kind: 'technical', id: 'tech', title: 'Tech', description: '', modules: [{ id: 'mod', title: 'Mod', summary: '', topics }] },
      { kind: 'behavioural', id: 'behavioural', title: 'Behavioural', description: '', topics: behaviouralTopics },
    ],
    stories: [{ id: 'story-a', title: 'A', pieces: { situation: [[1, 'S']], task: [[1, 'T']], action: [[1, 'A']], result: [[1, 'R']] } }],
  }
}

describe('Content integrity checks', () => {
  it('pass a well-formed catalogue', () => {
    expect(checkCatalogue(catalogueWith([technical('a')], [behavioural('b')]))).toEqual([])
  })

  it('catch a Question that links to a Step that doesn’t exist', () => {
    const topic = technical('a', { questions: [q('a-q1', 'nope'), ...technical('a').questions.slice(1)] })

    expect(checkCatalogue(catalogueWith([topic]))).toContain(
      'Question "a-q1" links to Step "nope", which is not in Topic "a"',
    )
  })

  it.each([
    ['4', 4],
    ['11', 11],
  ])('catch a technical Topic with %s Questions', (_, count) => {
    const topic = technical('a', { questions: Array.from({ length: count }, (_, n) => q(`a-q${n}`)) })

    expect(checkCatalogue(catalogueWith([topic]))).toContain(
      `Topic "a" has ${count} Questions; a technical Topic needs 5–10`,
    )
  })

  it('catch a Question whose answer is not one of its options', () => {
    const topic = technical('a', {
      questions: [{ ...q('a-q1'), answer: 'missing' }, ...technical('a').questions.slice(1)],
    })

    expect(checkCatalogue(catalogueWith([topic]))).toContain(
      'Question "a-q1" must have exactly one correct option among its options',
    )
  })

  it('catch a Question with its correct option listed twice', () => {
    const topic = technical('a', {
      questions: [{ ...q('a-q1'), options: ['right', 'right'] }, ...technical('a').questions.slice(1)],
    })

    expect(checkCatalogue(catalogueWith([topic]))).toContain(
      'Question "a-q1" must have exactly one correct option among its options',
    )
  })

  it('catch ids that must be unique but aren’t', () => {
    const a = technical('a')
    const twin = technical('a', { questions: a.questions })
    const repeatedStep = technical('c', {
      steps: [
        { id: 's1', heading: 'One', explanation: 'One.' },
        { id: 's1', heading: 'Again', explanation: 'Again.' },
      ],
    })

    const problems = checkCatalogue(catalogueWith([a, twin, repeatedStep]))

    expect(problems).toContain('Topic id "a" is used more than once')
    expect(problems).toContain('Question id "a-q1" is used more than once')
    expect(problems).toContain('Step id "s1" is used more than once in Topic "c"')
  })

  it('catch a Step showing a framed visual that has no frame for it', () => {
    const visual = Object.assign(() => null, { stepIds: ['s1'] })
    const topic = technical('a', {
      steps: [
        { id: 's1', heading: 'One', explanation: 'One.', illustration: { kind: 'visual', visual } },
        { id: 's2', heading: 'Two', explanation: 'Two.', illustration: { kind: 'visual', visual } },
      ],
    })

    expect(checkCatalogue(catalogueWith([topic]))).toEqual([
      'Step "s2" in Topic "a" shows a visual that has no frame for it',
    ])
  })

  it('catch a Topic with no Steps', () => {
    expect(checkCatalogue(catalogueWith([technical('a', { steps: [] })]))).toContain(
      'Topic "a" has no Steps',
    )
  })

  it('catch an id that clashes with the Question Bank route', () => {
    expect(checkCatalogue(catalogueWith([technical('question-bank')]))).toContain(
      'Topic id "question-bank" is reserved for Question Bank routes',
    )
  })

  it('catch a Behavioural Topic id that clashes with the Practice Room’s own pages', () => {
    expect(checkCatalogue(catalogueWith([technical('a')], [behavioural('stories')]))).toContain(
      'Topic id "stories" is reserved for the Practice Room\'s own pages',
    )
  })

  it('catch a room Topic without the room’s four Steps', () => {
    const room = { q: 'Why?', n: 'Why', sub: '', want: '', sig: [], tip: '', trap: '', pit: [], ask: [], ph: [], mw: [] }

    expect(checkCatalogue(catalogueWith([technical('a')], [behavioural('b', { room })]))).toContain(
      'Behavioural Topic "b" is taught in the Practice Room, which has four Steps; it has 1',
    )
  })

  it('catch a Behavioural Topic pointing to a Story that doesn’t exist', () => {
    const topic = behavioural('b', { storyIds: ['story-a', 'ghost'] })

    expect(checkCatalogue(catalogueWith([technical('a')], [topic]))).toContain(
      'Behavioural Topic "b" points to Story "ghost", which does not exist',
    )
  })

  it('catch a Behavioural Topic with Questions', () => {
    // Types forbid this; content loaded or cast at runtime still gets checked.
    const topic = { ...behavioural('b'), questions: [q('b-q1')] } as BehaviouralTopic

    expect(checkCatalogue(catalogueWith([technical('a')], [topic]))).toContain(
      'Behavioural Topic "b" has Questions; Behavioural Topics have none',
    )
  })
})

/** A real technical Section's Modules, and a Module's Topic titles in order. */
function realModules(sectionId: string) {
  const section = realCatalogue.sections.find((s) => s.id === sectionId)
  const modules = section?.kind === 'technical' ? section.modules : []
  const topicsOf = (moduleId: string) => modules.find((m) => m.id === moduleId)?.topics.map((t) => t.title)
  return { modules, topicsOf }
}

describe('The real catalogue', () => {
  it('passes every integrity check', () => {
    expect(checkCatalogue(realCatalogue)).toEqual([])
  })

  // Security's come from its own Steps until docs/Design draws it (pictured()).
  it('gives every Module a scene', () => {
    const modules = realCatalogue.sections.flatMap((s) => (s.kind === 'technical' ? s.modules : []))
    expect(modules.filter((m) => !m.scene).map((m) => m.id)).toEqual([])
  })

  // designed() skips what it can't place, so a renamed Topic or Step would quietly lose its card, Try it or code walk.
  it('places everything docs/Design adds on a Module, Topic and Step that exist', () => {
    const modules = realCatalogue.sections.flatMap((s) => (s.kind === 'technical' ? s.modules : []))
    const lost: string[] = []
    for (const [moduleId, design] of Object.entries({ ...SYSTEM_DESIGN, ...TECH_STACK, ...AI })) {
      const module = modules.find((m) => m.id === moduleId)
      if (!module) {
        lost.push(moduleId)
        continue
      }
      for (const [topicId, d] of Object.entries(design.topics)) {
        const topic = module.topics.find((t) => t.id === topicId)
        if (!topic) {
          lost.push(`${moduleId}/${topicId}`)
          continue
        }
        const steps = new Set(topic.steps.map((s) => s.id))
        for (const stepId of [d.card, ...Object.keys(d.tryIt ?? {}), ...Object.keys(d.code ?? {})])
          if (!steps.has(stepId)) lost.push(`${moduleId}/${topicId}/${stepId}`)
      }
    }
    expect(lost).toEqual([])
  })

  it('has the v1 Topics where the spec puts them', () => {
    const where = realCatalogue.sections.flatMap((section) =>
      section.kind === 'technical'
        ? section.modules.flatMap((m) => m.topics.map((t) => `${section.title} → ${m.title} → ${t.title}`))
        : section.topics.map((t) => `${section.title} → ${t.title}`),
    )

    expect(where).toContain('System Design → Caching → Eviction Policies')
    expect(where).toContain('Tech Stack → JavaScript → Event Loop')
  })

  it('has a System Design Module per masterclass, each with its Topics in study order', () => {
    const { modules, topicsOf } = realModules('system-design')

    expect(modules.map((m) => m.title)).toEqual([
      'Scaling',
      'Load Balancing',
      'Databases',
      'Caching',
      'CDN',
      'CAP Theorem',
      'Monolith vs Microservices',
      'Service Discovery',
      'API Communication',
      'Message Queues',
      'Events and Pub/Sub',
      'Batch and Stream Processing',
      'Real-Time Updates',
      'Serverless',
      'Failover and Redundancy',
      'Rate Limiting',
      'Timeouts and Retries',
      'Observability',
      'Authentication',
      'Authorization',
      'Encryption and Secrets',
      'Testing',
      'CI/CD and Deployments',
      'Design Interviews',
    ])
    expect(topicsOf('scaling')).toEqual([
      'Scaling Fundamentals',
      'Stateless Services',
      'Scaling the Database',
      'Caching and Async Work',
      'Autoscaling and Capacity Planning',
    ])
    expect(topicsOf('load-balancing')).toEqual([
      'What a Load Balancer Does',
      'Layer 4 vs Layer 7',
      'Load Balancing Algorithms',
      'Health Checks and Deploys',
    ])
    expect(topicsOf('cdn')).toEqual([
      'How a CDN Works',
      'Cache Keys and Headers',
      'Invalidation and Versioned Assets',
      'Security and Edge Compute',
    ])
    expect(topicsOf('cap-theorem')).toEqual([
      'The CAP Theorem',
      'CP and AP in Real Systems',
      'PACELC and the Consistency Spectrum',
      'Designing with CAP',
    ])
    expect(topicsOf('databases')).toEqual([
      'The Database Scaling Ladder',
      'Indexes, Queries and Connection Pools',
      'Caching and Read Replicas',
      'Partitioning and Sharding',
      'Consistency and Choosing a Store',
      'Transactions Across Services',
    ])
    expect(topicsOf('api-communication')).toEqual(['REST', 'RPC and gRPC', 'GraphQL', 'Choosing and Running APIs'])
    expect(topicsOf('message-queues')).toEqual([
      'How Message Queues Work',
      'Delivery Guarantees and Ordering',
      'Failures, DLQs and Choosing a Queue',
    ])
    expect(topicsOf('events-pub-sub')).toEqual([
      'Events and Pub/Sub',
      'Event-Driven Patterns',
      'Event Design and Hard Problems',
    ])
    expect(topicsOf('real-time')).toEqual(['Polling, SSE and WebSockets', 'Scaling Connections', 'Fan-Out and Reliability'])
    expect(topicsOf('failover')).toEqual([
      'Availability and Nines',
      'Redundancy and Failover Mechanics',
      'Multi-AZ and Multi-Region',
      'Failover Pitfalls and Testing',
    ])
    expect(topicsOf('rate-limiting')).toEqual([
      'Rate Limiting Algorithms',
      'Where and How to Rate Limit',
      'Designing a Rate Limiter',
    ])
    expect(topicsOf('timeouts-and-retries')).toEqual([
      'Timeouts',
      'Retries and Idempotency',
      'Circuit Breakers, Bulkheads and Fallbacks',
    ])
    expect(topicsOf('observability')).toEqual([
      'Observability and Logs',
      'Metrics',
      'Distributed Tracing',
      'SLOs, Alerting and the Pipeline',
    ])
    expect(topicsOf('monolith-vs-microservices')).toEqual([
      'The Architecture Spectrum',
      'Microservices: Benefits and Costs',
      'Drawing Service Boundaries',
      'Migrating with the Strangler Fig',
    ])
    expect(topicsOf('service-discovery')).toEqual([
      'How Service Discovery Works',
      'Registries and Health Checks',
      'Load Balancing and Service Mesh',
      'Discovery Failure Modes',
    ])
    expect(topicsOf('batch-and-stream')).toEqual([
      'Batch Processing',
      'Stream Processing',
      'Architectures, Guarantees and Tools',
    ])
    expect(topicsOf('authentication')).toEqual([
      'Identity, Passwords and MFA',
      'Sessions vs Tokens',
      'OAuth 2.0, OIDC and SSO',
      'Service-to-Service Authentication',
    ])
    expect(topicsOf('authorization')).toEqual([
      'Authorization Models',
      'Enforcement Architecture',
      'Multi-Tenancy and Access Bugs',
    ])
    expect(topicsOf('encryption-and-secrets')).toEqual([
      'Crypto Basics and TLS',
      'Encryption at Rest and KMS',
      'Secrets Management',
      'Hashing, Signing and Key Rotation',
    ])
    expect(topicsOf('testing')).toEqual([
      'Test Strategy',
      'Unit and Integration Tests',
      'Contract and End-to-End Tests',
      'Load, Chaos and Production Testing',
    ])
    expect(topicsOf('ci-cd')).toEqual([
      'The Pipeline and CI',
      'Deployment Strategies',
      'Feature Flags, Migrations and Rollback',
      'Infrastructure as Code and GitOps',
    ])
    expect(topicsOf('design-interviews')).toEqual([
      'URL Shortener',
      'Rate Limiter',
      'Pastebin',
      'URL Shortener Launch Day',
      'Social News Feed',
      'Chat Messaging',
      'Notifications',
      'Ticket Flash Sale',
      'Search Autocomplete',
      'Unique IDs',
      'Video Streaming',
      'Ride Sharing',
      'Web Crawler',
      'Payments',
      'Metrics Pipeline',
      'Sharding',
      'Collaborative Docs',
      'Game Leaderboard',
      'Multi-Region',
      'Job Scheduler',
      'File Sync',
      'Holiday Checkout',
      'Package Tracking',
      'Famous Outages',
      'Hotel Booking',
      'Live Stream Chat',
      'Serving an AI App',
      'Order Matching',
      'Design Review',
      'New Year’s Countdown',
    ])
    expect(topicsOf('serverless')).toEqual([
      'What Serverless Means',
      'How Lambda Scales',
      'Serverless vs Containers vs VMs',
      'Serverless Patterns and Pitfalls',
    ])
  })

  it('has a Tech Stack Module per masterclass, each with its Topics in study order', () => {
    const { modules, topicsOf } = realModules('tech-stack')

    expect(modules.map((m) => m.title)).toEqual([
      'JavaScript',
      'Node.js',
      'React',
      'Java',
      'Spring Boot',
      'Docker',
      'Kubernetes',
      'AWS',
      'GCP',
    ])
    expect(topicsOf('javascript')).toEqual([
      'Values, Types and Coercion',
      'Scope, Hoisting and Closures',
      'this, Prototypes and Classes',
      'Functions, Arrays and Objects',
      'Event Loop',
      'Promises and async/await',
      'Modules, Tooling and Runtimes',
      'Modern JavaScript',
      'Errors, Memory and Performance',
      'The TypeScript Bridge',
      'The Browser',
      'JavaScript Coding Challenges',
    ])
    expect(topicsOf('nodejs')).toEqual([
      'Node’s Architecture and Event Loop',
      'Core Modules',
      'Streams and Backpressure',
      'Building HTTP APIs',
      'Data, Configuration and Security',
      'Errors, Logging and Graceful Shutdown',
      'Scaling Node',
      'Testing and the Built-in Toolchain',
      'Running Node in Production',
      'Authentication, Real-Time and Messaging',
      'Node.js Coding Challenges',
    ])
    expect(topicsOf('react')).toEqual([
      'Components, JSX and Props',
      'State and Rendering',
      'Events, Forms and Actions',
      'Hooks in Depth',
      'Effects and Stale Closures',
      'State Architecture and Data Fetching',
      'Performance',
      'Rendering Strategies and Server Components',
      'Testing, Accessibility and TypeScript',
      'Routing, Error Boundaries, Patterns and Internals',
      'React Build Challenges',
    ])
    expect(topicsOf('java')).toEqual([
      'How Java Runs',
      'Modelling with Objects',
      'Enums, Equality, Immutability and Patterns',
      'Strings and Wrappers',
      'Collections and HashMap',
      'Generics',
      'Handling Failure',
      'Functional Java',
      'Threads, Locks and the Memory Model',
      'Executors, Async and Virtual Threads',
      'JVM Memory, Class Loading and Reflection',
      'Garbage Collection, the JIT and Diagnosis',
      'The Modern Platform',
    ])
    expect(topicsOf('spring-boot')).toEqual([
      'The Spring Container',
      'Proxies and AOP',
      'What Spring Boot Adds',
      'Building the Web Layer',
      'Persistence with JPA',
      'Transactions, Locking and the Database in Production',
      'Securing the Service',
      'Testing the Service',
      'Running in Production: Observability',
      'Async, Caching and Performance',
      'From One Service to Many',
      'Messaging, Sagas and the Outbox',
      'Shipping It',
    ])
    expect(topicsOf('docker')).toEqual([
      'Images, Layers and Containers',
      'Writing Dockerfiles',
      'Running Containers',
      'Storage: Volumes and Bind Mounts',
      'Networking',
      'Docker Compose for Local Stacks',
      'Security and Image Hygiene',
      'Registries, CI and the Path to Production',
    ])
    expect(topicsOf('kubernetes')).toEqual([
      'Architecture and the Reconcile Loop',
      'Pods, Deployments and ReplicaSets',
      'Services, Ingress and the Gateway API',
      'ConfigMaps, Secrets and Namespaces',
      'Health, Resources and Scheduling',
      'Scaling Pods and Nodes',
      'State, Storage and Other Workloads',
      'Security: RBAC, Identities and Policies',
      'Deploying, Operating and Debugging',
    ])
    expect(topicsOf('aws')).toEqual([
      'Setting Up an AWS Account Safely',
      'The AWS Services That Matter',
      'Three Budget Architectures',
      'Cost Traps',
      'Infrastructure as Code and CI/CD on a Budget',
    ])
    expect(topicsOf('gcp')).toEqual([
      'Setting Up Google Cloud Safely',
      'The Google Cloud Services That Matter',
      'Three Budget Architectures on Google Cloud',
      'Google Cloud Cost Traps',
      'Deploying: Cloud Run, CI/CD and Terraform',
    ])
  })

  it('has the design’s AI Modules and the masterclass’s interview Module, each with its Topics in study order', () => {
    const { modules, topicsOf } = realModules('ai')

    expect(modules.map((m) => m.title)).toEqual([
      'Tokens and Context',
      'How a Model Writes',
      'Embeddings and Search',
      'Answers From Your Documents',
      'Tools and Agents',
      'Evals',
      'Keeping It Safe',
      'Running It for Real',
      'The AI Interview',
    ])
    expect(topicsOf('tokens-and-context')).toEqual(['Tokens', 'The Context Window'])
    expect(topicsOf('answers-from-your-documents')).toEqual(['The Pipeline', 'Getting It Right'])
    expect(topicsOf('running-it-for-real')).toEqual(['Fast Enough', 'When It Gets Busy'])
    expect(topicsOf('the-ai-interview')).toEqual(['Designing an AI Feature', 'Coding With an Assistant', 'Interviewed by an AI'])
  })

  it('has a Security Module per part of the Security masterclass, each with its Topics in study order', () => {
    const { modules, topicsOf } = realModules('security')

    expect(modules.map((m) => m.title)).toEqual([
      'The Security Mindset',
      'Injection',
      'Browser Security',
      'Authentication',
      'Access Control',
      'Cryptography and Secrets',
      'Server-Side and API Attacks',
      'Supply Chain and CI/CD',
      'Cloud and Containers',
      'AI Security',
      'Privacy and Australian Rules',
      'Detect and Respond',
      'Security in Delivery',
      'Real Breaches',
      'The Security Interview',
    ])
    expect(topicsOf('mindset')).toEqual(['Trust Boundaries', 'Five Principles', 'Threat Modelling', 'The Risk Map'])
    expect(topicsOf('access-control')).toEqual([
      'Reading Someone Else’s Data',
      'Reaching Functions You Shouldn’t',
      'Mass Assignment',
      'Keeping Tenants Apart',
      'Testing Access',
    ])
    expect(topicsOf('the-security-interview')).toEqual([
      'A Shape for Any Answer',
      '“How Would You Secure This API?”',
      'Talking About Security',
    ])
  })

  it('has the Caching Masterclass’s Topics in the Caching Module, in study order', () => {
    expect(realModules('system-design').topicsOf('caching')).toEqual([
      'Caching Fundamentals',
      'Caching Strategies',
      'Eviction Policies',
      'Invalidation and Consistency',
      'Cache Failure Modes',
      'Redis Fundamentals',
      'Redis Persistence and Scaling',
      'Caching in Spring Boot',
      'HTTP, CDN and Frontend Caching',
      'Caching in System Design',
    ])
  })
})
