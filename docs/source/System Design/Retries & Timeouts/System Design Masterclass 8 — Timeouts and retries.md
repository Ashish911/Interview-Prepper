# System Design Masterclass 8 — Timeouts and retries

Dec 17, 2026 · @Ashish Dongol

Source Document for the Timeouts and Retries Module (System Design → Timeouts and Retries). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Timeouts, Retries and Idempotency, and Circuit Breakers, Bulkheads and Fallbacks (with implementation and the interview playbook). The personal-story prompt at the end stays out of the site.

## Why timeouts and retries matter

In a distributed system, the most dangerous failure isn’t a service that’s down. It’s a service that’s *slow*. A dead service fails fast. A slow one holds threads, connections and memory in every caller until they run out too, and the slowdown spreads upstream.

**How one slow dependency takes down everything**

1. The payments service starts responding in 30 s instead of 200 ms.
2. The checkout service’s 200 Tomcat threads all block waiting on payments.
3. Checkout can no longer serve *any* request, including ones that don’t touch payments.
4. The API gateway’s connections to checkout pile up, and the outage spreads to the whole site.

Timeouts stop step 2. Retries recover from brief, transient failures. Circuit breakers and bulkheads stop steps 3 and 4. Used carelessly, retries make everything worse, because they multiply load on a system that’s already struggling.

**Transient vs persistent failures.** Retries only help with *transient* failures: a dropped connection, a node restarting, a brief throttle, a leader election. They waste effort on *persistent* ones: a bug, a validation error, a dependency that’s fully down. A large part of this topic is telling the two apart.

## Timeouts

Every network call needs an explicit timeout. Many client defaults are infinite or very long: Java’s `HttpURLConnection` defaults to no timeout, and many drivers wait for minutes. Never rely on a default.

**Kinds of timeout**

| Timeout | What it bounds | Typical value |
| --- | --- | --- |
| Connect | Establishing the TCP/TLS connection | 1–3 s (fast fail if the host is unreachable) |
| Read / socket | Waiting for response bytes | Based on the dependency’s p99.9 latency |
| Request / total | The whole call, including retries | Fits the caller’s own budget |
| Pool acquisition | Waiting for a free connection from the pool | Short, for example 1 s (HikariCP `connectionTimeout`) |
| Idle / keep-alive | How long an unused connection stays open | Shorter than the server’s or load balancer’s idle timeout |
| DB statement | A single query | Postgres `statement_timeout`, a few seconds for OLTP |

**Choosing a value.** Measure the dependency’s latency distribution. Set the timeout a little above its p99 or p99.9 under normal load, so you cut off the pathological tail without failing healthy requests. Revisit it as the dependency changes.

**Deadlines and timeout budgets.** A user request has one overall budget, for example 2 s at the gateway. Each hop must fit within what’s *left*, not use a fixed value of its own. Otherwise an inner service keeps working on a request the user abandoned long ago. gRPC propagates deadlines automatically; with HTTP, pass a header such as `X-Request-Deadline` and check it before doing expensive work.

**Nesting rule.** Timeouts should get *shorter* as you go deeper. If the gateway times out at 2 s, an inner call at 5 s is pointless: the result arrives after nobody is waiting.

**A timeout is not a failure.** When a call times out, the operation may still have succeeded on the server, for example a payment that was captured but whose response was lost. That’s why retrying non-idempotent calls is dangerous, and why idempotency keys exist.

## Retries

Retry only transient failures, only idempotent operations, only a few times, with exponential backoff and jitter, and only at one layer of the stack. Break any of these rules and retries turn a blip into an outage.

**What to retry**

| Retry | Don’t retry |
| --- | --- |
| Connection refused or reset, connect timeout | 400, 401, 403, 404, 409, 422 (the request is wrong) |
| 502, 503, 504 | 500 from a bug that will repeat (unless known to be transient) |
| 429, after the `Retry-After` delay | Non-idempotent calls without an idempotency key |
| gRPC `UNAVAILABLE`, sometimes `DEADLINE_EXCEEDED` | When the overall deadline has already passed |
| Throttling errors from AWS SDKs (handled by the SDK) | When the circuit breaker is open |

**Exponential backoff with jitter.** Wait longer after each failure: base × 2^attempt, capped at a maximum. Then add randomness, so thousands of clients that failed at the same moment don’t all retry at the same moment. AWS recommends “full jitter”:

```latex
\text{sleep} = \text{random}\left(0,\ \min\left(\text{cap},\ \text{base} \cdot 2^{\text{attempt}}\right)\right)
```

With base 100 ms and cap 5 s: attempt 1 waits 0–200 ms, attempt 2 waits 0–400 ms, attempt 3 waits 0–800 ms.

**Retry amplification, the big danger.** If a gateway, a service and its database client each retry 3 times, one failing request becomes 3 × 3 × 3 = 27 attempts at the bottom. Rules:

- Retry at **one** layer, usually the one closest to the failing call, and tell other layers not to.
- Use a **retry budget**: allow retries to add at most about 10% to normal traffic. When more than that are failing, the dependency is down, not flaky, so stop retrying.
- Cap attempts low: 2 or 3 in total for synchronous user-facing calls.
- Stop when the remaining deadline is too short for another attempt.

**Hedged requests.** For latency-critical reads, send a second copy of the request to another replica if the first hasn’t answered by the p95 latency, and use whichever answers first. This cuts tail latency for little extra load. Use it only for idempotent reads.

**Retries in async systems** are safer because nobody is waiting: queues redeliver with growing delays, then send to a dead-letter queue (see the message queues masterclass).

## Idempotency: what makes retries safe

An operation is idempotent if doing it twice has the same effect as doing it once. Without idempotency, a timeout leaves you two bad options: retry and risk charging the customer twice, or give up and risk never charging them.

**Naturally idempotent operations:** GET, PUT (replace the whole resource), DELETE, “set status to SHIPPED”, upserts keyed by a natural ID.

**Not naturally idempotent:** POST to create, “add $10”, “send an email”, “increment a counter”.

**The idempotency key pattern (Stripe-style)**

1. The client generates a unique key (a UUID) per *logical* operation and sends it with every attempt: `Idempotency-Key: 7f9c...`.
2. The server checks a store for the key.
3. Key not seen: record it as *in progress*, do the work, save the response against the key, return it.
4. Key seen and finished: return the saved response without doing the work again.
5. Key seen and still in progress: return 409 Conflict (or wait), so two concurrent retries can’t both run.
6. Expire keys after a sensible window, such as 24 hours.

```java
@PostMapping("/payments")
public ResponseEntity<Payment> pay(@RequestHeader("Idempotency-Key") String key,
                                   @RequestBody PaymentRequest req) {
    return idempotencyStore.find(key)                // unique constraint on key
        .map(saved -> ResponseEntity.ok(saved))
        .orElseGet(() -> {
            idempotencyStore.reserve(key, req.hash()); // fails if another attempt reserved it
            Payment p = paymentService.charge(req, key);  // pass key to the PSP too
            idempotencyStore.complete(key, p);
            return ResponseEntity.status(201).body(p);
        });
}
```

**Details that matter**

- Store the key and the business change in the **same transaction** where possible, or the two can disagree after a crash.
- Hash the request body with the key; reject a reused key with a *different* body (422).
- Pass the key on to downstream providers that support it (Stripe, Adyen and most payment providers do).
- For message consumers, the message ID plays the role of the idempotency key.

## Circuit breakers, bulkheads and fallbacks

Retries handle brief blips. When a dependency is properly down, a circuit breaker stops calling it entirely, a bulkhead stops it consuming all your resources, and a fallback keeps the user experience alive.

**Circuit breaker states**

- **Closed:** calls flow normally while the breaker counts failures and slow calls over a sliding window.
- **Open:** once the failure rate passes a threshold (for example 50% of the last 100 calls), every call fails immediately without touching the dependency. This protects your threads and gives the dependency room to recover.
- **Half-open:** after a wait (for example 30 s), let a few trial calls through. If they succeed, close the breaker; if they fail, open it again.

*Diagram: A breaker stops calls to a failing dependency, then tests it (circuit breaker state machine · closed, open, half-open)*

The breaker only returns to closed after trial calls prove the dependency has recovered; a single failed trial sends it straight back to open.

**Bulkheads.** Named after ship compartments that stop one leak sinking the whole ship. Give each dependency its own limited pool: a thread pool or semaphore of 20 for payments, 10 for recommendations. If recommendations hangs, it can exhaust only its own 10 slots, and checkout keeps working.

**Fallbacks.** Decide what the user gets when a call fails or the breaker is open:

- Cached or stale data (last known prices, yesterday’s recommendations).
- A default (generic recommendations, “estimated delivery 3–5 days”).
- A degraded feature (hide the reviews section).
- Accept and queue (take the order, process the payment asynchronously).
- Fail fast with a clear error, which is still better than a 30-second hang.

**How the patterns stack around one call (Resilience4j’s default order, outermost first)**

1. **Retry:** tries again on transient errors, with backoff. Each attempt passes through everything below it.
2. **Circuit breaker:** fails fast while the dependency is known to be failing, so retries stop hammering it.
3. **Rate limiter:** caps outbound call rate.
4. **Time limiter:** caps each attempt’s duration.
5. **Bulkhead:** checks there’s a free slot for this dependency, then makes the call.

A **fallback** wraps the whole stack and returns the degraded response when everything fails.

Because Retry sits outside the circuit breaker, an open breaker makes every retry fail instantly instead of reaching the dependency. Service meshes (Istio, Linkerd, Envoy) can apply timeouts, retries and outlier detection at the network level without code changes, but then you must not also retry in the application.

## Implementation in Spring Boot and Node

Use a proven library rather than hand-rolled loops: Resilience4j in Java, and `p-retry` plus `opossum` (circuit breaker) or Cockatiel in Node. Configure every value explicitly, then check it under load.

**Spring Boot with Resilience4j**

```yaml
resilience4j:
  retry:
    instances:
      payments:
        max-attempts: 3
        wait-duration: 200ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        enable-randomized-wait: true
        retry-exceptions: [java.net.ConnectException, java.util.concurrent.TimeoutException]
        ignore-exceptions: [com.acme.ValidationException]
  circuitbreaker:
    instances:
      payments:
        sliding-window-size: 100
        failure-rate-threshold: 50
        slow-call-duration-threshold: 2s
        slow-call-rate-threshold: 50
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 5
  timelimiter:
    instances:
      payments:
        timeout-duration: 2s
  bulkhead:
    instances:
      payments:
        max-concurrent-calls: 20
```

```java
@Retry(name = "payments")
@CircuitBreaker(name = "payments", fallbackMethod = "queuePayment")
@Bulkhead(name = "payments")
public PaymentResult charge(PaymentRequest req) { return paymentsClient.charge(req); }

private PaymentResult queuePayment(PaymentRequest req, Throwable t) {
    paymentQueue.enqueue(req);                   // accept now, charge asynchronously
    return PaymentResult.pending();
}
```

Also set client timeouts directly: `RestClient` or `WebClient` connect and response timeouts, HikariCP `connectionTimeout`, and Postgres `statement_timeout`.

**Node / TypeScript**

```ts
import pRetry, { AbortError } from 'p-retry';

const res = await pRetry(async () => {
  const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); // per-attempt timeout
  if (r.status >= 400 && r.status < 500 && r.status !== 429) throw new AbortError(`HTTP ${r.status}`); // don't retry
  if (!r.ok) throw new Error(`HTTP ${r.status}`);                     // retry 5xx and 429
  return r.json();
}, { retries: 2, factor: 2, minTimeout: 200, maxTimeout: 2000, randomize: true });
```

**AWS SDKs** already retry throttling and transient errors with backoff (standard or adaptive retry mode). Don’t wrap them in another retry loop unless you’ve lowered the SDK’s own attempts.

**Test it.** Use fault injection (Toxiproxy, WireMock delays, AWS Fault Injection Service) to confirm the breaker opens, timeouts fire and fallbacks run before production finds out for you.

## Interview playbook and cheat sheet

Whenever you draw a synchronous call to another service, add one sentence: “2-second timeout, up to 2 retries with exponential backoff and jitter on transient errors only, an idempotency key so retries are safe, and a circuit breaker with a fallback.” That sentence alone signals production experience.

**Questions to practise**

- [ ] A downstream service gets slow and your whole site goes down. Explain the mechanism and three defences.
- [ ] How do you choose a timeout value?
- [ ] Why add jitter to exponential backoff?
- [ ] Gateway, service and DB client each retry 3 times. What happens during an outage?
- [ ] How do you make `POST /orders` safe for the client to retry after a timeout?
- [ ] Explain the three circuit breaker states and when each transition happens.
- [ ] What would you return to the user when the recommendations service is down?

**Cheat sheet**

| Problem | Answer |
| --- | --- |
| Call hangs forever | Explicit connect, read and total timeouts |
| Inner calls outlive the user’s request | Deadline propagation, shrinking budgets per hop |
| Brief network blips | Retry 2–3 times, exponential backoff with full jitter |
| Synchronised retry spikes | Jitter |
| Retry amplification | Retry at one layer only, retry budgets |
| Double charges on retry | Idempotency keys, stored with the result |
| Dependency fully down | Circuit breaker, fail fast |
| One dependency exhausts all threads | Bulkhead per dependency |
| Keep the user experience alive | Fallback: cache, default, degrade, queue |
| Slow tail latency on reads | Hedged requests |

**A story from your own experience.** If you’ve debugged a hung thread pool, a missing timeout or a retry storm at work, tell it with the symptom, the root cause and the fix. Only tell it if you can defend every detail under follow-up questions.
