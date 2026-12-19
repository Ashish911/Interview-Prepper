# System Design Masterclass 7 — Rate limiting

Dec 17, 2026 · @Ashish Dongol

Source Document for the Rate Limiting Module (System Design → Rate Limiting). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Rate Limiting Algorithms, Where and How to Rate Limit, and Designing a Rate Limiter (client experience, walkthrough, interview playbook).

## Why rate limit

Rate limiting caps how many requests a client can make in a period of time. It protects your system from overload, abuse and runaway costs, and it keeps one noisy customer from degrading everyone else.

**What it protects against**

- **Abuse and attacks:** credential stuffing on `/login`, scraping, application-layer DDoS, enumeration of IDs or coupon codes.
- **Accidental overload:** a customer’s buggy script in a tight loop, or a retry storm after an outage.
- **Noisy neighbours:** in multi-tenant SaaS, one tenant consuming all database capacity.
- **Cost:** calls to expensive downstream services (SMS, LLM APIs, paid third-party APIs) that bill per request.
- **Fair use and monetisation:** free tier 100 requests a minute, paid tier 10,000. Rate limits become a product feature.

**Related controls, often confused**

| Control | Limits | Example |
| --- | --- | --- |
| Rate limit | Requests per time window | 100 requests per minute per API key |
| Quota | Total usage over a long period | 1M API calls per month |
| Concurrency limit | Requests in flight at once | At most 10 concurrent report exports per tenant |
| Throttling | Slowing down rather than rejecting | Queueing or delaying excess requests |
| Load shedding | Dropping work when the *server* is overloaded, regardless of who sends it | Reject low-priority traffic at 90% CPU |

Rate limits protect against *clients*. Load shedding protects against *total load*. A robust system uses both.

## The five algorithms

Token bucket is the default answer: it allows short bursts and enforces an average rate, it’s cheap, and it’s what AWS API Gateway and Stripe use. Know the other four well enough to compare them.

**1. Token bucket.** A bucket holds up to *capacity* tokens and refills at *rate* tokens per second. Each request takes a token; if the bucket is empty, reject it. Store just two numbers per client: tokens and last refill time. Allows bursts up to capacity, then a steady rate.

**2. Leaky bucket.** Requests enter a fixed-size queue that drains at a constant rate. Output is perfectly smooth, which is good for protecting a fragile downstream system. Bursts wait or overflow, which adds latency.

**3. Fixed window counter.** Count requests per client per window (`ratelimit:42:2026-12-17T08:30`), and reset at the window boundary. The simplest option (one `INCR` with expiry in Redis). Its flaw is the boundary burst: 100 requests at 08:30:59 plus 100 at 08:31:00 lets 200 through in 2 seconds.

**4. Sliding window log.** Keep a timestamp for every request (a Redis sorted set), drop those older than the window, and count the rest. Exact, but memory grows with the limit: 10,000 requests a minute means 10,000 entries per client.

**5. Sliding window counter.** A weighted mix of the current and previous fixed windows: `count = current + previous × (overlap fraction)`. Nearly as accurate as the log, nearly as cheap as fixed windows. Cloudflare uses this approach.

| Algorithm | Bursts | Accuracy | Memory per key | Best for |
| --- | --- | --- | --- | --- |
| Token bucket | Allowed up to capacity | Good | 2 values | General API limits (default choice) |
| Leaky bucket | Smoothed out | Good | Queue | Protecting a fragile downstream |
| Fixed window | 2× at boundaries | Approximate | 1 counter | Simple, coarse limits |
| Sliding log | None | Exact | One entry per request | Low limits needing precision (login attempts) |
| Sliding counter | Minimal | Very good | 2 counters | High-scale API limits |

**Token bucket in Redis (atomic with Lua)**

```lua
-- KEYS[1]=bucket key, ARGV: capacity, refill_per_sec, now_ms, cost
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now, cost = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = tokens >= cost
if allowed then tokens = tokens - cost end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
return { allowed and 1 or 0, math.floor(tokens) }
```

The Lua script runs atomically in Redis, so two app servers can’t both take the last token.

## Where to enforce, and on what key

Enforce limits in layers, coarse and cheap at the edge, precise and business-aware closer to the service. Each layer stops a different kind of abuse before it costs you anything further in.

| Layer | Tool | Typical rule | Stops |
| --- | --- | --- | --- |
| Edge / CDN | AWS WAF rate-based rules, Cloudflare | 2,000 requests per 5 min per IP | Floods, bots, crude DDoS |
| API gateway | AWS API Gateway usage plans, Kong, Envoy, NGINX `limit_req` | Per API key or plan tier | Plan limits, unauthenticated abuse |
| Service | Resilience4j `RateLimiter`, Bucket4j (Java), `rate-limiter-flexible` (Node), Redis | Per user, tenant or endpoint cost | Business rules, expensive endpoints |
| Outbound to dependencies | Client-side limiter or queue | Stay under a partner’s 50 requests per second | Getting throttled or banned by third parties |

**Choosing the key**

- **IP address:** works before login, but NAT and mobile carriers put thousands of users behind one IP, and attackers rotate IPs. Use it as a coarse outer layer only.
- **User ID / API key:** the fairest for authenticated APIs.
- **Tenant / organisation:** protects shared infrastructure in multi-tenant SaaS.
- **Endpoint or operation:** stricter limits on expensive or sensitive calls (`/login`: 5 attempts per 15 min per account *and* per IP; `/export`: 3 per hour).
- **Composite:** `tenant + endpoint`, so one tenant’s exports can’t starve its own searches.

**Cost-based limits.** Not all requests cost the same. Charge each request a number of tokens proportional to its cost: GitHub’s GraphQL API charges by query complexity, and LLM APIs limit tokens per minute as well as requests per minute.

**Limit by priority.** Under pressure, protect revenue-critical paths (checkout) by giving them separate, more generous limits than background or batch traffic.

## Distributed rate limiting

With 20 app servers, a limit of 100 per minute must be counted across all of them, not 100 on each. That means shared state, and shared state means trading accuracy against latency and availability.

**Option 1: Central store (Redis).** Every request runs an atomic check-and-decrement in Redis (the Lua script above, or `INCR` + `EXPIRE` for fixed windows). Accurate and simple. Costs one network round trip (under a millisecond in the same AZ) per request, and Redis becomes a critical dependency. Shard keys across a Redis Cluster for scale.

**Option 2: Local limits.** Each of N servers enforces limit ÷ N in memory. Zero added latency and no dependency, but inaccurate when traffic is uneven across servers or N changes during autoscaling.

**Option 3: Hybrid.** Count locally and sync with Redis in batches (every 100 ms or every 10 requests), or lease a block of tokens from the central store. Small inaccuracy, far fewer round trips. Envoy’s global rate limit service and many large-scale designs do this.

**Race conditions.** A naive `GET`, compare, then `SET` lets two servers both read 99 and both allow request 100. Always use an atomic operation: `INCR`, a Lua script, or a conditional write.

**When the limiter itself fails.** Decide in advance:

- **Fail open:** allow traffic if Redis is unreachable. Users aren’t affected by a limiter outage, but you lose protection. The usual choice for general API limits, paired with a local fallback limit.
- **Fail closed:** reject traffic. Right for security-critical limits such as login attempts or OTP verification.

Give the limiter call its own short timeout (for example 5–10 ms) so a slow Redis doesn’t slow every request.

**Multi-region.** Either limit per region (simple; a global limit becomes roughly regions × regional limit) or replicate counters asynchronously and accept a little overshoot. Exact global limits across regions are rarely worth the latency.

## The client experience

A good rate limiter tells clients exactly where they stand, so well-behaved clients can slow down before they hit the wall and recover cleanly when they do.

**The rejection response**

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
RateLimit-Policy: 100;w=60
RateLimit: limit=100, remaining=0, reset=12
Content-Type: application/problem+json

{"type":"https://api.acme.com/errors/rate-limited","title":"Rate limit exceeded","detail":"100 requests per minute per API key. Retry in 12 seconds."}
```

- Use **429** for client limits. Use **503 with Retry-After** when the server is shedding load for everyone.
- Send remaining-quota headers on *every* response, not only rejections. Many APIs use `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`; the IETF is standardising `RateLimit` and `RateLimit-Policy` fields.
- Document the limits per plan and endpoint.

**What well-behaved clients do**

- Honour `Retry-After` exactly.
- Back off exponentially with jitter when no header is given.
- Throttle themselves using the remaining-quota header.
- Spread batch jobs over time instead of bursting at the top of the hour.

**Soft vs hard limits.** Consider warning (an email or a header) at 80% of quota, allowing a small burst over the limit, or throttling instead of rejecting for trusted customers. Hard rejection is a blunt instrument for paying users.

**Don't leak information.** For login and OTP endpoints, give the same response whether or not the account exists, and don't reveal exact thresholds that help attackers tune their attack rate.

## Design walkthrough: “design a rate limiter”

This is one of the most common system design questions. Here is a complete answer in the order an interviewer expects it.

**1. Requirements.** Limit per API key, with different limits per plan. Rules are configurable without a deploy. Adds under 5 ms at p99. Handles 100k requests per second. Accurate within a few percent. Keeps working if the limiter store has problems.

**2. Where it lives.** As middleware in the API gateway layer, so every service benefits and requests are rejected before doing any work.

**3. Rule storage.** Rules in a database or config service (for example `plan=free, endpoint=*, 100/min`), cached in memory on each gateway node and refreshed every 30 seconds.

**4. Algorithm and state.** Token bucket per `apiKey:endpointGroup`, stored in a Redis Cluster and updated atomically with a Lua script. Key TTL equals the full-refill time, so idle keys expire.

**5. Request flow**

1. Request arrives; the gateway authenticates and extracts the API key.
2. It looks up the matching rule in its local cache.
3. It runs the Lua script against Redis (5 ms timeout).
4. Allowed: forward to the service and add `RateLimit` headers to the response.
5. Rejected: return 429 with `Retry-After`.
6. Redis timeout or error: fail open, and apply a conservative local in-memory limit as a fallback.

*Diagram: Every request spends a token; an empty bucket means 429 (rate limiter request flow · token check, 429 path, fail-open path)*

The Redis check decides almost every request; only when Redis is slow or unreachable does the gateway fall back to a local limit and let traffic through.

**6. Scale and capacity.** 100k checks per second is well within a small Redis Cluster’s capacity. Each key is a few dozen bytes; 10 million active keys is under a gigabyte.

**7. Observability.** Metrics for allowed and rejected counts per rule and tenant, limiter latency, and fail-open events. Alert on sudden rejection spikes (an attack or a customer bug) and on fail-open.

**8. Extensions.** Cost-based tokens, burst credits, per-region limits, and a dashboard so customers can see their usage.

## Interview playbook and cheat sheet

Mention rate limiting whenever a design has a public API, a login, or an expensive operation. Name the algorithm, the key, where it runs, and the fail-open or fail-closed decision.

**Questions to practise**

- [ ] Design a distributed rate limiter for an API with 100k requests per second.
- [ ] Token bucket vs sliding window counter: trade-offs?
- [ ] Why is limiting by IP alone a poor choice for a mobile app’s API?
- [ ] Redis goes down. What should your rate limiter do, and why?
- [ ] How would you stop credential stuffing on `/login` without locking out real users?
- [ ] Your service calls a partner API limited to 50 requests per second. How do you stay under it across 30 instances?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Default algorithm | Token bucket |
| Smooth output to a fragile dependency | Leaky bucket or a queue |
| Exact, low-volume limits | Sliding window log |
| Cheap and accurate at scale | Sliding window counter |
| Shared across servers | Redis + atomic Lua script |
| Ultra-low latency | Local limiters, synced in batches |
| Edge protection | WAF / CDN rate rules per IP |
| Rejection response | 429 + `Retry-After` + remaining-quota headers |
| Limiter outage | Fail open for APIs, fail closed for security limits |
| Overall overload | Load shedding with 503, separate from per-client limits |

**Spring and Node references.** Resilience4j `RateLimiter` and Bucket4j (with a Redis backend) for Spring Boot; `rate-limiter-flexible` or `express-rate-limit` with a Redis store for Node; usage plans and throttling settings for AWS API Gateway.
