import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 9, sections 9.1–9.4, with Questions from its
 * interview bank, Q121–126, Q133–134 (ADR-0001). Nothing here may contradict
 * them; new facts go back into them.
 */

const board = boardVisual({
  'when-to-split': {
    title: 'When to split',
    items: [
      { id: 'scale', name: 'Independent scaling', detail: 'Parts with very different load', mark: 'SPLIT', markTone: 'green', tone: 'green' },
      { id: 'teams', name: 'Teams blocking teams', mark: 'SPLIT', markTone: 'green', tone: 'blue' },
      { id: 'new', name: 'New product, small team', detail: 'A well-modularised monolith first', mark: 'WAIT', markTone: 'orange', tone: 'orange' },
      { id: 'distributed', name: 'Distributed monolith', detail: 'Deployed together, long sync chains', mark: 'WORST', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Spring Modulith can verify module boundaries, which keeps a later split cheap.',
  },
  gateway: {
    title: 'The API gateway',
    items: [
      { id: 'route', name: 'Routes', detail: 'One entry point for every client', tone: 'blue' },
      { id: 'tokens', name: 'Validates tokens', detail: 'Once, at the edge', tone: 'violet' },
      { id: 'limits', name: 'Rate limits, CORS, TLS', tone: 'green' },
      { id: 'bff', name: 'Backend for frontend', detail: 'Combines calls for one client', tone: 'orange' },
      { id: 'logic', name: 'Business logic', detail: 'Keep it out', mark: 'NO', markTone: 'rose', tone: 'paper', dim: true },
    ],
    caption: 'On Kubernetes or AWS, discovery is built in: the app simply calls http://inventory.',
  },
})

const flow = cacheFlowVisual({
  strangler: {
    title: 'The strangler fig',
    nodes: [
      { id: 'clients', name: 'Clients', tone: 'blue' },
      { id: 'gateway', name: 'Gateway', tone: 'violet' },
      { id: 'new', name: 'New service', sub: 'one context', tone: 'green' },
      { id: 'monolith', name: 'Monolith', sub: 'the rest', tone: 'paper' },
    ],
    arrows: [
      { from: 'clients', to: 'gateway', label: 'all traffic' },
      { from: 'gateway', to: 'new', label: 'routes for the extracted part', tone: 'green' },
      { from: 'gateway', to: 'monolith', label: 'everything else' },
    ],
    caption: 'Extract one bounded context at a time. An anti-corruption layer stops the old model’s quirks leaking in.',
  },
})

const timeline = timelineVisual({
  breaker: {
    title: 'A circuit breaker',
    ends: ['healthy', 'recovered'],
    events: [
      { id: 'closed', at: 0.04, label: 'closed', detail: 'calls pass', tone: 'green' },
      { id: 'failing', at: 0.26, label: 'failures rise', tone: 'orange' },
      { id: 'open', at: 0.42, label: 'open', detail: 'fail fast, fallback', tone: 'rose' },
      { id: 'half', at: 0.72, label: 'half-open', detail: 'a few trial calls', tone: 'violet' },
      { id: 'closed-again', at: 0.94, label: 'closed', detail: 'trials succeed', tone: 'green' },
    ],
    ranges: [{ id: 'wait', from: 0.42, to: 0.72, label: 'dependency rests', tone: 'rose' }],
    caption: 'It watches failure and slow-call rates over a sliding window, and gives a struggling dependency time to recover.',
  },
})

export const springMicroservices: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-microservices',
  title: 'From One Service to Many',
  summary: 'Monolith or microservices, the strangler fig, discovery and gateways, shared config, and resilience.',
  steps: [
    {
      id: 'when-to-split',
      heading: 'Monolith or microservices',
      explanation:
        'Services bring independent deployment and scaling, failure isolation and team ownership. They also bring slow, failing network calls, eventual consistency, tracing and far more to operate. Split when there is a **real driver**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'strangler',
      heading: 'The strangler fig',
      explanation:
        'Put a gateway in front, choose one bounded context with clear ownership and few dependencies, build it as a service, route its traffic there, migrate its data (often with change data capture), and repeat. CI/CD, observability and tests around the extracted code come first.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'gateway',
      heading: 'Discovery and the edge',
      explanation:
        'Services find each other by **name**. Eureka did it the old Spring Cloud way; today a Kubernetes `Service` DNS name or ECS Service Connect does it for you.\n\nAn **API gateway** (Spring Cloud Gateway, AWS API Gateway, Kong) is the single entry point for clients.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'config',
      heading: 'Configuration across services',
      explanation:
        '**Spring Cloud Config Server** serves versioned config from Git, with `@RefreshScope` reloads. On AWS, Parameter Store and Secrets Manager through Spring Cloud AWS; on Kubernetes, ConfigMaps and Secrets.\n\nThe principles stay the same: the **same image everywhere**, config validated at startup, secrets in a secret manager, and feature flags for changes that shouldn’t need a deploy.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `spring:
  config:
    import: aws-parameterstore:/orders/,aws-secretsmanager:/orders/db`,
      },
    },
    {
      id: 'timeouts',
      heading: 'Timeouts and cascading failure',
      explanation:
        'Something is always failing. Without **timeouts**, threads waiting on a slow dependency pile up until the caller fails too: one slow service causes a **cascading failure**.\n\n**Bulkheads** give each dependency its own share of threads or connections; **fallbacks** keep the core flow working when recommendations fail.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@CircuitBreaker(name = "inventory", fallbackMethod = "availabilityUnknown")
@Retry(name = "inventory")
public Stock checkStock(String sku) { return inventory.check(sku); }

private Stock availabilityUnknown(String sku, Throwable cause) {
    return Stock.unknown(sku);   // degrade, don't fail
}`,
      },
    },
    {
      id: 'breaker',
      heading: 'Circuit breakers',
      explanation:
        'A breaker **closed** passes calls. Past a failure threshold it **opens**: calls fail fast or fall back. After a wait it goes **half-open** and lets trial calls through. **Resilience4j** is the standard library; Spring Framework 7 also adds `@Retryable` and `@ConcurrencyLimit`.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'retries',
      heading: 'Retries done safely',
      explanation:
        'Retry only operations safe to repeat, with **exponential backoff** and **jitter**, and make writes idempotent with keys. Keep attempts few, and retry in **one layer only**: three layers each retrying three times turn one failure into 27 calls.',
      callout: { kind: 'watch-out', text: 'A retried request may already have succeeded; only its response was lost.' },
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `resilience4j.retry.instances.inventory:
  max-attempts: 3
  wait-duration: 200ms
  enable-exponential-backoff: true
  enable-randomized-wait: true      # jitter`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-ms-start',
      prompt: 'A small team is starting a new product with an unclear domain. What should they build first?',
      options: ['A well-modularised monolith', 'Ten microservices', 'A distributed monolith', 'Serverless functions only'],
      answer: 'A well-modularised monolith',
      explanation: 'Split later, when there is a real driver.',
      stepId: 'when-to-split',
    },
    {
      id: 'spring-ms-distributed',
      prompt: 'What is a distributed monolith?',
      options: ['Services that must deploy together and call each other in long synchronous chains', 'A monolith on many servers', 'A modular monolith', 'Any microservice system'],
      answer: 'Services that must deploy together and call each other in long synchronous chains',
      explanation: 'It has the costs of both styles and the benefits of neither.',
      stepId: 'when-to-split',
    },
    {
      id: 'spring-ms-strangler',
      prompt: 'How does the strangler fig pattern break up a monolith?',
      options: ['Route one extracted bounded context at a time through a gateway', 'Rewrite everything at once', 'Copy the database to every service', 'Split by technical layer'],
      answer: 'Route one extracted bounded context at a time through a gateway',
      explanation: 'Repeat until the monolith is gone, or small.',
      stepId: 'strangler',
    },
    {
      id: 'spring-ms-gateway-logic',
      prompt: 'What should not live in an API gateway?',
      options: ['Business logic', 'Token validation', 'Rate limits', 'Routing'],
      answer: 'Business logic',
      explanation: 'Keep the gateway to edge concerns.',
      stepId: 'gateway',
    },
    {
      id: 'spring-ms-same-image',
      prompt: 'Which principle should cross-service configuration follow?',
      options: ['The same image runs in every environment; config differs', 'One image per environment', 'Secrets baked into images', 'Config in code'],
      answer: 'The same image runs in every environment; config differs',
      explanation: 'Validate config at startup and keep secrets in a secret manager.',
      stepId: 'config',
    },
    {
      id: 'spring-ms-cascade',
      prompt: 'How does one slow service take down its callers?',
      options: ['Without timeouts, waiting threads pile up until callers fail too', 'It sends them errors', 'It locks their database', 'It can’t'],
      answer: 'Without timeouts, waiting threads pile up until callers fail too',
      explanation: 'That’s a cascading failure.',
      stepId: 'timeouts',
    },
    {
      id: 'spring-ms-half-open',
      prompt: 'What does a half-open circuit breaker do?',
      options: ['Lets a few trial calls through to test recovery', 'Blocks every call', 'Passes every call', 'Retries forever'],
      answer: 'Lets a few trial calls through to test recovery',
      explanation: 'It closes on success and reopens on failure.',
      stepId: 'breaker',
    },
    {
      id: 'spring-ms-27',
      prompt: 'Three layers each retry three times. How many calls can one failure become?',
      options: ['27', '9', '3', '6'],
      answer: '27',
      explanation: 'Retry in one layer only.',
      stepId: 'retries',
    },
  ],
}
