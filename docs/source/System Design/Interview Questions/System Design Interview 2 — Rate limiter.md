# System Design Interview 2 — Rate limiter

Dec 17, 2026 · @Ashish Dongol

Source Document for the Rate Limiter Topic (System Design → Design Interviews → Rate Limiter). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

The task: design a rate limiter that protects a public API used by many clients, enforcing limits like “1,000 requests per minute per API key” across a fleet of servers. Clarify scope before anything else, because “rate limiter” can mean a library, a gateway feature or a standalone service.

**Clarifying questions to ask**

- Client-side or server-side? (Server-side.)
- Limit by what: API key, user, IP, tenant, endpoint? (API key, with stricter per-endpoint rules.)
- One region or global? (Start with per-region.)
- Hard limits or soft? Must it be exact? (Within a few percent is fine.)
- What happens when the limiter itself fails? (Should not take down the API.)

**Functional requirements:** configurable rules per plan and endpoint; reject excess with 429 and helpful headers; rules change without redeploying.

**Non-functional requirements:** adds under \~5 ms p99; highly available; scales with API traffic; accurate across many servers.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| API traffic | 50k requests/s peak | 50k limiter checks/s |
| Active keys | 5M per day | 5M buckets in memory |
| State per bucket | \~50 bytes (tokens, timestamp, key) | \~250 MB, fits in one Redis node; cluster for throughput and HA |

## API and data model

The limiter has two interfaces: an internal check used on every request, and an admin API for rules. Its state is one small record per bucket key.

**Internal check (in-process middleware or a sidecar call)**

```text
check(key = "apikey:ak_123:endpoint:/search", cost = 1)
→ { allowed: true, remaining: 847, resetSeconds: 23, limit: 1000 }
```

**Client-facing response when rejected**

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 23
RateLimit-Policy: 1000;w=60
RateLimit: limit=1000, remaining=0, reset=23
```

**Rules (stored in a DB, cached on each gateway node)**

| rule\_id | match | limit | window / refill | burst | action |
| --- | --- | --- | --- | --- | --- |
| free-default | plan=free, endpoint=\* | 100 | per minute | 20 | reject |
| pro-default | plan=pro, endpoint=\* | 1,000 | per minute | 200 | reject |
| search-cost | endpoint=/search | cost 5 per call | — | — | reject |
| login | endpoint=/login, key=ip+account | 5 | per 15 min | 0 | reject, fail closed |

**Bucket state (Redis hash, TTL = time to full refill):** `rl:{apikey}:{rule}` → `{ tokens: 847.5, ts: 1734420000123 }`. The braces form a Redis Cluster hash tag, keeping one client’s keys on one shard.

## High-level architecture

Put the limiter in the API gateway layer as middleware, backed by a shared Redis Cluster, with rules pushed from a config service. Requests over the limit are rejected before they consume any backend capacity.

```mermaid
flowchart LR
    C[Clients] --> E[Edge / WAF\ncoarse per-IP limits]
    E --> G[API gateway nodes\nlimiter middleware + local rule cache]
    G -->|Lua: check + take token| R[(Redis Cluster\nbucket state)]
    G -->|allowed| S[Backend services]
    G -->|rejected| X[429 + Retry-After]
    CFG[Rules service + DB] -->|push / poll every 30 s| G
    G -->|allowed / rejected counts| M[Metrics + alerts]
```

**Request flow**

1. Gateway authenticates the request and extracts the API key and plan.
2. It finds matching rules in its in-memory rule cache.
3. It runs one atomic Lua script in Redis per rule (or one script covering all rules), with a 5–10 ms timeout.
4. Allowed: forward, adding rate-limit headers to the response. Rejected: return 429.
5. Redis unavailable: fail open with a local in-memory limiter as a fallback, and alert.

**Why the gateway and not each service?** Rejecting at the edge saves backend capacity, and limits stay consistent across services. Services can still add their own fine-grained limits for expensive operations.

## Deep dives

Interviewers usually push on three things: the algorithm, race conditions across servers, and latency. Have a crisp answer for each.

**1. Algorithm choice.** Token bucket: it allows bursts up to the bucket size and enforces the average rate, it needs two numbers per key, and it maps directly onto “1,000 per minute with bursts of 200”. Mention that sliding window counter is the alternative when you want no bursts at window edges, and that fixed windows allow up to 2× the limit across a boundary. (Full comparison in Masterclass 7.)

**2. Race conditions.** Two gateways read “1 token left” at the same moment and both allow the request. Fix: do read, refill, decrement and write in one atomic Lua script inside Redis, so Redis serialises them.

**3. Latency budget.** One Redis round trip in the same AZ is typically well under a millisecond. To go further:

- Pipeline several rule checks into one script call.
- Keep connection pools warm.
- For very high-volume keys, use local token leasing: a gateway takes 50 tokens at once from Redis and spends them locally, trading slight inaccuracy for far fewer round trips.

**4. Hot keys.** One huge customer sends 20k requests/s, all to one Redis shard. Options: local leasing (above), split the key into N sub-buckets each with limit/N, or give big customers dedicated limits enforced locally.

**5. Rule changes.** Rules live in a DB; gateways cache them and refresh every 30 s, or receive pushes. Version rules so you can roll back a bad change.

## Scaling, failures and trade-offs

The limiter must never be the reason the API is down. Design every failure path to degrade towards serving traffic, except for security-critical limits.

| Concern | Decision |
| --- | --- |
| Redis unreachable or slow | Fail open after a 5–10 ms timeout; local fallback limit of limit ÷ number of nodes; page on-call |
| Login / OTP limits | Fail closed: better to block logins briefly than allow unlimited guessing |
| Redis node failure | Redis Cluster with replicas across AZs; a failover loses a few seconds of counts, which is acceptable |
| Multi-region | Per-region limits (simple, slight over-allowance) or async counter sync; exact global limits add cross-region latency to every request, so avoid them |
| Accuracy vs latency | Local leasing and batching trade a few percent accuracy for big latency and cost wins |
| Abuse from many IPs | Edge WAF rules and bot detection before the gateway; per-key limits can’t stop a botnet without keys |

**Observability.** Track allowed vs rejected per rule and per key, limiter latency p99, fail-open events, and the top limited keys. A sudden jump in 429s for one big customer usually means a bug in their integration, so proactively alert your support team.

## Interview tips and follow-ups

This question rewards precision. Name the algorithm and its parameters, show the atomic Redis operation, state the fail-open decision, and give the 429 response format. Then let the interviewer steer into scale.

**Likely follow-ups**

- [ ] Why not just use a counter with `INCR` and `EXPIRE`? What’s wrong at window boundaries?
- [ ] How do you make the limit exact across 50 gateway servers?
- [ ] How do you rate-limit across three regions?
- [ ] A customer says they’re being limited below their plan. How do you debug it?
- [ ] How would you limit by cost instead of request count (for example LLM tokens)?
- [ ] How do you stop a distributed bot attack that uses thousands of IPs?

**Common mistakes:** forgetting atomicity; making Redis a hard dependency with no fallback; using IP as the only key; no response headers telling clients when to retry.

**Related docs:** Masterclass 7 (Rate limiting) for the five algorithms and the Lua script; Masterclass 8 (Timeouts and retries) for client behaviour.
