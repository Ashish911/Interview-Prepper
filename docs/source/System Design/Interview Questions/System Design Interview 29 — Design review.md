# System Design Interview 29 — Design review

Dec 18, 2026 · @Ashish Dongol

Source Document for the Design Review Topic (System Design → Design Interviews → Design Review). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## What a design review interview tests

In a design review interview, you’re handed an existing design (a diagram, a short doc, or a description of a system “we built last year”) and asked: “What would you change?” or “What concerns do you have?” It tests judgement more than invention: can you spot risks, prioritise them, and suggest proportionate fixes without rewriting everything?

**Variants you might see**

- Review a proposed architecture before it’s built.
- Review a system that has had incidents and find the root weaknesses.
- Walk through a design *you* built (“tell me about a system you designed”) while the interviewer probes it.
- Critique a pull request or schema with design implications.

**What strong candidates do**

- Ask what the system must achieve first: goals, scale, SLOs, constraints, team size. A design is only good or bad relative to its requirements.
- Separate severity: “this will lose data” is different from “I’d name this differently”.
- Acknowledge what’s good before what’s risky; reviewers who only criticise are less trusted.
- Propose the smallest change that fixes each risk, and explain the trade-off.
- Stay collaborative: “I’d want to understand X before deciding” rather than “this is wrong”.

## A structure for reviewing any design

Use the same five passes every time. They keep you systematic under pressure and make sure you don’t spend 20 minutes on naming while missing a data-loss bug.

1. **Requirements fit.** Restate the goals and numbers. Does the design actually meet them? Is anything over-engineered for the real scale?
2. **Follow a request end to end.** Trace the main write path and the main read path through every component. Note each network hop, each store, each place state changes.
3. **Break it.** For each component and arrow, ask: what if this is slow, down, or returns garbage? What if the message is duplicated or arrives out of order? What if traffic is 10×?
4. **Operate it.** How is it deployed, monitored, debugged, secured, migrated, and paid for? Who gets paged at 3 am, and can they tell what’s wrong?
5. **Prioritise.** Rank findings by impact × likelihood, then present the top three or four with concrete fixes.

**Severity levels to use when presenting**

| Level | Meaning | Example |
| --- | --- | --- |
| Blocker | Correctness, data loss, security breach, or the design can’t meet its core requirement | Payment retries with no idempotency |
| Major | Likely outage, scaling wall, or costly rework later | Single database with no failover for a 99.99% target |
| Minor | Improves operability or cost | Missing dashboards, oversized instances |
| Nit | Style or preference | Naming, diagram tidiness |

## The review checklist

Run through this list silently while you read the design. Each line links back to one of the masterclasses.

**Data and consistency**

- [ ] Is there a clear source of truth for each piece of data?
- [ ] Which operations need strong consistency (money, inventory, uniqueness), and are they protected (transactions, conditional writes)?
- [ ] Dual writes without an outbox? Cross-service transactions without a saga?
- [ ] Indexes for the main queries? Growth plan (partitioning, archiving, sharding key)?
- [ ] Backups that are actually restore-tested?

**Communication and failure handling**

- [ ] Timeouts on every network call? Retries only on idempotent operations, with backoff and jitter?
- [ ] Idempotency keys on mutating APIs and message consumers?
- [ ] Circuit breakers and fallbacks for non-critical dependencies?
- [ ] Long synchronous call chains that could be asynchronous?
- [ ] Queues with DLQs, alarms and bounded retries?

**Scale and availability**

- [ ] Single points of failure (one DB, one AZ, one region, one cron box)?
- [ ] Capacity numbers match the requirements, with headroom? Hot keys or hot partitions?
- [ ] Caching with a defined invalidation strategy?
- [ ] Rate limits and load shedding at the edge?

**Security**

- [ ] Authentication at the edge; object-level authorization in services; tenant isolation?
- [ ] Secrets in a secret manager; encryption in transit and at rest; PII minimised?

**Operability**

- [ ] SLOs defined; RED metrics, structured logs and traces across async hops; actionable alerts?
- [ ] Safe deploys (canary, flags), backward-compatible migrations, rollback plan?
- [ ] Cost estimate and the biggest cost driver?

## Worked example: reviewing a flawed design

**The design under review.** “An order service for a growing e-commerce site (5,000 orders/hour peak, target 99.9%). The Order API saves the order to MySQL, then calls Payment over REST, then calls Inventory over REST to decrement stock, then publishes `OrderPlaced` to Kafka, then sends the confirmation email synchronously via SMTP. All services share one MySQL database. A nightly cron job on one EC2 instance cancels unpaid orders.”

```mermaid
flowchart LR
    C[Client] --> O[Order API]
    O --> DB[(Shared MySQL)]
    O -->|REST| P[Payment] --> DB
    O -->|REST| I[Inventory] --> DB
    O -->|publish| K[(Kafka)]
    O -->|SMTP, sync| E[Email]
    CR[Cron on one EC2] --> DB
```

**Findings, in priority order**

| # | Severity | Finding | Recommendation |
| --- | --- | --- | --- |
| 1 | Blocker | Payment call has no idempotency key; a timeout plus a client retry can double-charge | Idempotency key per checkout attempt, passed to Payment and the PSP |
| 2 | Blocker | Payment then Inventory with no compensation: payment can succeed and stock decrement fail, or vice versa | Reserve stock first, then pay, then confirm; a saga with compensations (release stock, refund) |
| 3 | Major | Dual write: DB commit then Kafka publish; a crash in between loses `OrderPlaced` | Transactional outbox + CDC/relay |
| 4 | Major | Synchronous SMTP on the request path: email slowness fails orders | Send email asynchronously from `OrderPlaced` |
| 5 | Major | Shared database couples all services and is a single point of failure | Separate schemas/ownership now; Multi-AZ failover; split databases when teams need it |
| 6 | Minor | Cron on one EC2 instance: silent failure if the box dies | Managed scheduler (EventBridge Scheduler) or a leased job runner; alert on missed runs |
| 7 | Minor | No mention of timeouts, metrics or tracing | Timeouts and circuit breakers on Payment/Inventory; RED metrics; trace IDs through Kafka |

**What’s good:** a simple, understandable flow; Kafka is already present, so moving side effects to events is a small change; MySQL is fine for this scale (about 1.4 orders per second at peak), so no need to shard.

## Writing and presenting your own design doc

The flip side of reviewing is being reviewed. A clear design doc gets better feedback and faster approval, and “walk me through a system you designed” is a common interview question.

**A design doc template**

1. **Context and problem:** why now, who’s affected, what happens if we do nothing.
2. **Goals and non-goals:** measurable goals (latency, scale, SLO); explicit non-goals to prevent scope creep.
3. **Requirements and estimates:** traffic, data size, growth.
4. **Proposed design:** a diagram, main flows, data model, APIs.
5. **Alternatives considered:** two or three options with trade-offs, and why you chose this one.
6. **Failure modes and operations:** what breaks and how it degrades; monitoring, alerts, runbooks.
7. **Security and privacy.**
8. **Rollout and migration:** phases, flags, backfills, rollback.
9. **Cost.**
10. **Open questions and risks.**

**Presenting a past design in an interview (STAR-style, about 5 minutes)**

- **Situation:** the product and the constraint (scale, deadline, team).
- **Decision:** the key architectural choice and the alternatives you rejected.
- **Trade-offs:** what you gave up, consciously.
- **Result:** numbers (latency, cost, incidents) and what you’d change now.

Be ready for “why didn’t you use X?” and “what broke?”. Admitting a mistake and what you learned scores better than claiming a perfect design. Only describe designs and outcomes you can defend in detail.

## Interview tips and follow-ups

Ask about requirements first, trace the main flows, break each component, then present your top findings ranked by severity with a concrete, proportionate fix for each. Mention what’s good. Don’t redesign the whole system unless asked.

**Likely follow-ups**

- [ ] Which of your findings would you fix first, and why?
- [ ] The team only has two weeks. What do you insist on, and what can wait?
- [ ] The author disagrees with your top finding. How do you handle it?
- [ ] Walk me through a system you designed. What would you change today?
- [ ] What’s the riskiest assumption in this design?

**Phrases that work well:** “Before judging this, what’s the target scale and SLO?”; “This is the one I’d block on, because it can lose money”; “The smallest fix here is…”; “I’d accept this risk for now if we add an alert for…”.

**Common mistakes:** listing 20 issues with no priority; critiquing style instead of risk; proposing a full rewrite (“I’d use microservices”); ignoring the team’s constraints.

**Related docs:** all masterclasses (use the checklist above), Interview 24 (Famous outages).
