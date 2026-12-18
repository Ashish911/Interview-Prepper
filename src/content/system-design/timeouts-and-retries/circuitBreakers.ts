import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Retries & Timeouts/System Design
 * Masterclass 8 — Timeouts and retries.md, sections "Circuit breakers,
 * bulkheads and fallbacks", "Implementation in Spring Boot and Node" and
 * "Interview playbook and cheat sheet" (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const caller: FlowNode = { id: 'caller', name: 'Checkout', tone: 'blue' }
const breaker = (holds: string, tone: FlowNode['tone']): FlowNode => ({ id: 'breaker', name: 'Breaker', holds, tone })
const dep = (holds?: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'dep', name: 'Payments', holds, tone })

const frames: Record<string, FlowFrame> = {
  closed: {
    title: 'Closed',
    nodes: [caller, breaker('closed', 'green'), dep()],
    arrows: [
      { from: 'caller', to: 'breaker', label: 'call' },
      { from: 'breaker', to: 'dep', label: 'flows, failures counted' },
    ],
    caption: 'Calls flow normally while the breaker counts failures and slow calls over a sliding window.',
  },
  open: {
    title: 'Open',
    nodes: [caller, breaker('open', 'rose'), dep('failing', 'rose')],
    arrows: [
      { from: 'caller', to: 'breaker', label: 'call' },
      { from: 'breaker', to: 'caller', label: 'fail fast → fallback', tone: 'rose' },
    ],
    caption: 'Past the threshold, every call fails immediately, protecting threads and giving the dependency room.',
  },
  'half-open': {
    title: 'Half-open',
    nodes: [caller, breaker('half', 'orange'), dep('back?', 'paper')],
    arrows: [
      { from: 'breaker', to: 'dep', label: 'a few trial calls' },
      { from: 'dep', to: 'breaker', label: 'succeed → close', tone: 'green' },
    ],
    caption: 'After the wait, trial calls decide: success closes the breaker; a failed trial reopens it.',
  },
  bulkhead: {
    title: 'Bulkheads',
    nodes: [caller, { id: 'pay', name: 'Payments pool', holds: '20 free', tone: 'green' }, { id: 'rec', name: 'Recs pool', holds: '0 of 10', tone: 'rose' }],
    arrows: [
      { from: 'caller', to: 'pay', label: 'checkout keeps working', tone: 'green' },
      { from: 'caller', to: 'rec', label: 'hung: only its 10 slots', tone: 'rose' },
    ],
    caption: 'Each dependency gets its own limited pool, so one that hangs can’t exhaust everything.',
  },
  'one-sentence': {
    title: 'Every synchronous arrow',
    nodes: [
      { id: 'caller', name: 'Caller', tone: 'violet' },
      { id: 'breaker', name: 'Breaker', sub: '+ fallback', holds: 'closed', tone: 'green' },
      { id: 'dep', name: 'Dependency', tone: 'blue' },
    ],
    arrows: [
      { from: 'caller', to: 'breaker', label: 'idempotency key' },
      { from: 'breaker', to: 'dep', label: '2 s timeout' },
      { from: 'breaker', to: 'dep', label: '≤ 2 retries + jitter', later: true, tone: 'orange' },
    ],
    caption: '“2-second timeout, 2 jittered retries on transient errors, idempotency key, breaker with fallback.”',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  fallbacks: {
    title: 'Fallbacks',
    items: [
      { id: 'cached', name: 'Cached or stale data', detail: 'Last known prices', tone: 'blue' },
      { id: 'default', name: 'A default', detail: '“Delivery in 3–5 days”', tone: 'blue' },
      { id: 'degraded', name: 'Degrade a feature', detail: 'Hide reviews', tone: 'violet' },
      { id: 'queue', name: 'Accept and queue', detail: 'Take the order, charge later', tone: 'green' },
      { id: 'fast', name: 'Fail fast', detail: 'A clear error beats a 30 s hang', tone: 'orange' },
    ],
    caption: 'Decide what the user gets when a call fails or the breaker is open.',
  },
})

const stack = stackVisual({
  stacking: {
    title: 'Resilience4j order',
    layers: [
      { id: 'bulkhead', name: 'Bulkhead', note: 'Innermost, then the call', tone: 'paper' },
      { id: 'time', name: 'Time limiter', tone: 'blue' },
      { id: 'rate', name: 'Rate limiter', tone: 'blue' },
      { id: 'breaker', name: 'Circuit breaker', note: 'Open: retries fail instantly', tone: 'orange', focus: true },
      { id: 'retry', name: 'Retry', note: 'Outermost', tone: 'green' },
    ],
    caption: 'A fallback wraps the whole stack. Mesh retries plus app retries is amplification: pick one.',
  },
})

export const circuitBreakers: TechnicalTopic = {
  kind: 'technical',
  id: 'circuit-breakers-and-bulkheads',
  title: 'Circuit Breakers, Bulkheads and Fallbacks',
  summary: 'The three breaker states, bulkheads, fallbacks, how the patterns stack, and wiring them up.',
  steps: [
    {
      id: 'closed',
      heading: 'Closed',
      explanation:
        'Retries handle brief blips. When a dependency is properly down, a **circuit breaker** stops calling it.\n\n**Closed**: calls flow normally while the breaker counts failures and slow calls over a sliding window.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'open',
      heading: 'Open',
      explanation:
        'Once the failure rate passes a threshold (say **50% of the last 100 calls**), the breaker **opens**: every call fails immediately without touching the dependency. That protects your threads and gives the dependency room to recover.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'half-open',
      heading: 'Half-open',
      explanation:
        'After a wait (say 30 s), the breaker lets **a few trial calls** through. If they succeed, it closes; if a trial fails, it opens again.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'bulkhead',
      heading: 'Bulkheads',
      explanation:
        'Named after ship compartments that stop one leak sinking the ship. Give each dependency its own limited pool: a thread pool or semaphore of 20 for payments, 10 for recommendations. If recommendations hangs, it exhausts only its own 10 slots.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fallbacks',
      heading: 'Fallbacks',
      explanation:
        'Decide what the user gets when a call fails or the breaker is open: **cached or stale data** (last known prices), a **default** (“estimated delivery 3–5 days”), a **degraded feature** (hide reviews), **accept and queue** (take the order, charge asynchronously), or **fail fast** with a clear error, still better than a 30-second hang.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stacking',
      heading: 'How they stack',
      explanation:
        'Resilience4j’s default order, outermost first: **Retry → Circuit breaker → Rate limiter → Time limiter → Bulkhead**, then the call. A **fallback** wraps the whole stack.\n\nBecause Retry sits outside the breaker, an open breaker makes every retry fail instantly instead of reaching the dependency. A service mesh (Istio, Linkerd, Envoy) can do timeouts and retries at the network level, but then don’t also retry in the app.',
      callout: { kind: 'watch-out', text: 'Mesh retries plus app retries is amplification. Pick one.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'spring',
      heading: 'In Spring Boot',
      explanation:
        'Use a proven library, not a hand-rolled loop: Resilience4j in Java; `p-retry` plus `opossum` or Cockatiel in Node. Also set client timeouts directly (`RestClient`/`WebClient`, HikariCP, `statement_timeout`), and don’t wrap AWS SDKs in another retry loop.\n\nTest with fault injection (Toxiproxy, WireMock delays, AWS FIS) before production does it for you.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Retry(name = "payments")
@CircuitBreaker(name = "payments", fallbackMethod = "queuePayment")
@Bulkhead(name = "payments")
public PaymentResult charge(PaymentRequest req) { return paymentsClient.charge(req); }

private PaymentResult queuePayment(PaymentRequest req, Throwable t) {
    paymentQueue.enqueue(req);                   // accept now, charge asynchronously
    return PaymentResult.pending();
}`,
      },
    },
    {
      id: 'one-sentence',
      heading: 'The one sentence',
      explanation:
        'Whenever you draw a synchronous call, add: “**2-second timeout, up to 2 retries with exponential backoff and jitter on transient errors only, an idempotency key so retries are safe, and a circuit breaker with a fallback.**” That sentence alone signals production experience.',
      callout: { kind: 'key-idea', text: 'Timeout, bounded retries with jitter, idempotency key, breaker with fallback.' },
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'cb-open',
      prompt: 'What does an open circuit breaker do?',
      options: [
        'Fails every call immediately without touching the dependency',
        'Retries every call twice',
        'Lets every call through',
        'Queues calls until the dependency recovers',
      ],
      answer: 'Fails every call immediately without touching the dependency',
      explanation: 'That protects your threads and gives the dependency room to recover.',
      stepId: 'open',
    },
    {
      id: 'cb-trip',
      prompt: 'When does a closed breaker open?',
      options: [
        'When the failure (or slow-call) rate over a sliding window passes a threshold',
        'After any single failure',
        'Every 30 seconds',
        'When CPU passes 80%',
      ],
      answer: 'When the failure (or slow-call) rate over a sliding window passes a threshold',
      explanation: 'For example 50% of the last 100 calls.',
      stepId: 'open',
    },
    {
      id: 'cb-half-open',
      prompt: 'In the half-open state, one trial call fails. What happens?',
      options: ['The breaker opens again', 'The breaker closes', 'It stays half-open forever', 'All calls are retried'],
      answer: 'The breaker opens again',
      explanation: 'Only successful trials close it.',
      stepId: 'half-open',
    },
    {
      id: 'cb-bulkhead',
      prompt: 'Recommendations hangs. How do bulkheads keep checkout working?',
      options: [
        'Recommendations can only exhaust its own small pool of slots',
        'They restart recommendations',
        'They retry recommendations faster',
        'They cache checkout pages',
      ],
      answer: 'Recommendations can only exhaust its own small pool of slots',
      explanation: 'Each dependency gets its own limited thread pool or semaphore.',
      stepId: 'bulkhead',
    },
    {
      id: 'cb-fallback',
      prompt: 'The payments breaker is open. Which fallback keeps taking orders?',
      options: ['Accept and queue: take the order, charge asynchronously', 'A 30-second retry loop', 'Return 500', 'Disable checkout'],
      answer: 'Accept and queue: take the order, charge asynchronously',
      explanation: 'Stale data, defaults and degraded features are the other options.',
      stepId: 'fallbacks',
    },
    {
      id: 'cb-order',
      prompt: 'In Resilience4j’s default order, which sits outermost?',
      options: ['Retry', 'Bulkhead', 'Time limiter', 'Rate limiter'],
      answer: 'Retry',
      explanation: 'Retry → Circuit breaker → Rate limiter → Time limiter → Bulkhead, wrapped by a fallback.',
      stepId: 'stacking',
    },
    {
      id: 'cb-open-retry',
      prompt: 'Retry sits outside an open circuit breaker. What happens to each retry?',
      options: [
        'It fails instantly instead of reaching the dependency',
        'It bypasses the breaker',
        'It closes the breaker',
        'It waits 30 seconds',
      ],
      answer: 'It fails instantly instead of reaching the dependency',
      explanation: 'So retries stop hammering a dependency that’s known to be failing.',
      stepId: 'stacking',
    },
    {
      id: 'cb-mesh',
      prompt: 'Your service mesh already retries. What should the app do?',
      options: ['Not retry as well', 'Retry three more times', 'Retry with no backoff', 'Disable timeouts'],
      answer: 'Not retry as well',
      explanation: 'Retrying in both multiplies attempts.',
      stepId: 'stacking',
    },
  ],
}
