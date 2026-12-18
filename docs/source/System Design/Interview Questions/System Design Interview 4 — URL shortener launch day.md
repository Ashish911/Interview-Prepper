# System Design Interview 4 — URL shortener launch day

Dec 17, 2026 · @Ashish Dongol

Source Document for the URL Shortener Launch Day Topic (System Design → Design Interviews → URL Shortener Launch Day). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## The scenario

This variant tests operational judgement, not just architecture. You’ve built the URL shortener from Interview 1, and it launches publicly tomorrow: a Super Bowl ad, a press embargo lifting, or a feature on the front page of a major site. Traffic could be 50× normal for a few hours, with no warm-up. How do you make sure it survives?

**What makes launch day different**

- **The spike is sudden and unpredictable in size:** zero to peak in seconds, possibly far above your estimate.
- **Caches are cold:** every first read misses.
- **Autoscaling lags:** new instances take minutes to boot; a spike takes seconds.
- **Everything is new:** untested code paths, unknown bottlenecks, and an on-call team that hasn’t done this before.
- **Failure is very public:** a launch outage becomes the story.

**Clarify with the interviewer**

- Expected peak? (Say 200k redirects/s and 20k link creations/s for 2 hours.)
- Is the spike mostly reads (people clicking the advertised link) or writes (people trying the product)?
- What’s the most important thing to keep working? (Redirects of the advertised link, then sign-up, then link creation.)
- How much time and budget do we have? (One week.)

## Capacity plan

Work out what each component must handle at peak, find the first thing that breaks, and provision with headroom before the event rather than trusting autoscaling to react in time.

| Component | Peak need | Plan |
| --- | --- | --- |
| CDN (redirects for the advertised link) | 200k req/s, mostly one code | Cache the hot redirect at the edge; nearly all of this never reaches origin |
| Redirect service (cache misses, long tail) | \~20k req/s | Pre-scale to handle 2× that; measured per-instance capacity from load tests sets the count |
| Redis | \~20k reads/s + misses | Cluster with replicas; pre-warm the advertised codes |
| Link creation API | 20k writes/s | Pre-scale; request quota raises from AWS in advance |
| Database writes | 20k/s | DynamoDB: switch to provisioned capacity or pre-warm on-demand tables; Postgres would need sharding or a queue buffer at this rate |
| ID allocator | 20k IDs/s | Range allocation, so servers hit it only once per 1M IDs |
| Sign-up / auth | Unknown burst | Managed IdP quotas checked and raised |

**The rule of thumb:** provision for 2–3× the expected peak, because estimates for viral events are often wrong.

**Account limits are silent killers.** Check AWS service quotas (Lambda concurrency, API Gateway throttles, DynamoDB table limits, EC2 instance counts, NAT gateway bandwidth) and third-party limits (email provider, SMS, payment gateway) weeks ahead. Ask AWS about pre-warming load balancers for very sudden spikes; Infrastructure Event Management through AWS Support exists for this.

## Architecture for the spike

The launch architecture is the normal one plus three protective layers: edge caching for the hot link, a queue to absorb write bursts, and admission control to shed low-priority work before anything melts.

```mermaid
flowchart LR
    U[Millions of users] --> CDN[CDN + WAF\nhot redirect cached, bot rules]
    CDN --> GW[API gateway\nrate limits, load shedding]
    GW --> R[Redirect service\npre-scaled]
    R --> RC[(Redis, pre-warmed)]
    RC -.miss.-> DB[(Links DB)]
    GW --> C[Create-link API]
    C -->|accept fast, 202| Q[(SQS buffer)]
    Q --> W[Writers\nrate-controlled] --> DB
    R -->|clicks| K[(Kinesis)] --> AN[Analytics, can lag]
```

**Protective choices**

- **Serve the advertised link from the edge.** Cache its 302 at the CDN with a TTL of a minute or more. The biggest traffic source then barely touches your servers.
- **Optional: a static fallback.** If origin struggles, the CDN can serve a cached “stale” copy (`stale-if-error`).
- **Buffer writes if the DB can’t absorb them.** Generate the code synchronously (range allocator, so no DB needed), return it immediately, and persist through a queue. Reads of a brand-new link must then check a short-lived Redis entry written at creation.
- **Prioritise traffic.** Redirects > sign-up > link creation > analytics > dashboards. Analytics can lag hours behind; nobody notices.
- **Static marketing pages** go fully to the CDN or S3, never to the app servers.

## Pre-launch hardening (the week before)

Most launch-day success is decided before launch day. Use the week to find the breaking point under realistic load, remove single points of failure, and rehearse the response.

- [ ] **Load test to failure** with k6 or Gatling: realistic mix (95% redirects of a few hot codes, 5% creations), from multiple regions, 2–3× expected peak. Record which component fails first and at what rate.
- [ ] **Fix the first bottleneck, test again.** Repeat until the limit is above target.
- [ ] **Soak test** for 3–4 hours at peak to find leaks and connection exhaustion.
- [ ] **Pre-scale** compute, set autoscaling minimums high for the event window, raise database capacity.
- [ ] **Pre-warm caches:** load the advertised codes into Redis and request them through the CDN from several regions.
- [ ] **Raise quotas** with AWS and third parties; confirm in writing.
- [ ] **Code freeze** 48 hours before; no unrelated deploys.
- [ ] **Feature flags / kill switches** for non-essential features: analytics dashboards, link previews, recommendation widgets.
- [ ] **Load shedding config:** gateway rejects low-priority routes first when latency rises.
- [ ] **Dashboards and alerts** for the launch: redirect success rate, p99 latency, error rate per service, DB throttling, queue depth.
- [ ] **Game day:** rehearse failure scenarios (Redis node loss, DB throttling, an AZ failure) with the on-call team.
- [ ] **Runbook and war room:** named roles (incident commander, comms, service owners), a status page ready, escalation contacts at AWS and vendors.
- [ ] **Rollback plan** for every change since the last stable release.

## Launch-day runbook and what breaks

On the day, watch user-facing signals, act on pre-agreed triggers, and protect the critical path first. Decide your responses in advance so nobody improvises under pressure.

**Timeline**

1. **T−60 min:** war room open, dashboards up, caches warm, capacity confirmed.
2. **T−5 min:** freeze all changes; confirm on-call and vendor contacts.
3. **T+0 to +30 min:** watch redirect success rate and p99 every minute.
4. **During the peak:** apply runbook actions only on agreed triggers.
5. **After:** scale down gradually; hold a postmortem even if all went well.

**What tends to break, and the pre-planned response**

| Symptom | Likely cause | Response |
| --- | --- | --- |
| Redirect p99 rising | Cache misses on long-tail codes, Redis CPU | Add Redis replicas, extend CDN TTL, enable stale-if-error |
| 5xx on link creation | DB throttling | Switch creation to queued mode; turn off analytics writes |
| Sign-up failures | IdP or email-provider quotas | Queue confirmation emails; vendor escalation |
| Everything slow | Connection pool or NAT exhaustion | Shed low-priority routes; scale out; check pool limits |
| Bot traffic | Scrapers, abuse of creation | WAF rules, CAPTCHA on anonymous creation |
| One AZ degraded | Cloud incident | Shift traffic away; capacity already N+1 across AZs |

**Graceful degradation order:** turn off dashboards, then analytics, then custom aliases and previews. Keep redirects and sign-up alive at all costs.

**Communication.** Update a status page early and honestly. A short “some users may see delays creating links” beats silence.

## Interview tips and follow-ups

This question is about senior operational thinking. Structure the answer as **before, during, after**, use concrete numbers, and show you know that edge caching, load tests and pre-scaling matter more than clever code.

**Likely follow-ups**

- [ ] Autoscaling is on. Why isn’t that enough?
- [ ] Traffic is 10× your highest estimate. What do you turn off, in what order?
- [ ] How do you know the system is struggling before users do?
- [ ] How would you load test 200k requests per second realistically?
- [ ] The database is throttling. What can you change in minutes, without a deploy?
- [ ] What goes in the postmortem if the launch went perfectly?

**Phrases that score:** “provision ahead, don’t rely on reactive scaling”; “protect the critical path, shed everything else”; “every runbook action has a trigger and an owner”; “we load-tested to failure so we know our ceiling”.

**Related docs:** Interview 1 (URL shortener), Interview 30 (New Year’s countdown), Masterclass 6 (Failover), Masterclass 7 (Rate limiting), Masterclass 16 (Testing).
