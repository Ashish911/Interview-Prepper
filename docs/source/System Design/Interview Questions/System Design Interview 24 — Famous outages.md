# System Design Interview 24 — Famous outages

Dec 18, 2026 · @Ashish Dongol

Source Document for the Famous Outages Topic (System Design → Design Interviews → Famous Outages). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Why outage stories matter in interviews

Real outages are the best evidence for why system design principles exist. Citing one briefly (“this is why I’d stage config rollouts; Cloudflare’s 2025 outage came from a config file pushed everywhere at once”) shows you design from experience rather than from diagrams. Some interviews ask directly: “Tell me about a famous outage and what you’d learn from it.”

**How to tell an outage story (in about 90 seconds)**

1. **What happened:** the trigger, in one sentence.
2. **Why it spread:** the mechanism that turned a small fault into a big outage.
3. **Why recovery was slow:** what made it hard to fix.
4. **The lesson:** the design principle, and how you’d apply it in your own system.

**A caution.** Get the facts right or keep them general. Summaries below are based on the companies’ public postmortems and reporting; figures are approximate. If unsure in an interview, say “roughly” rather than inventing detail.

**Your own incidents count too.** A well-told story about an incident you handled at work (symptom, diagnosis, fix, prevention) often lands better than a famous one. Only tell stories you can defend in detail.

## Configuration and deployment outages

The most common cause of large outages is a change: new code, new configuration, or new data pushed to many machines at once. The lesson repeats across companies: treat config and data like code, and roll everything out in stages.

| When | Company | What happened | Lesson |
| --- | --- | --- | --- |
| Nov 2025 | Cloudflare | A ClickHouse permissions change caused duplicate rows in a query that generates the Bot Management “feature file”. The file grew beyond a size limit the proxy expected, and the proxy failed across the network. Engineers first suspected a huge DDoS attack. Core traffic was disrupted for hours; full recovery took about 6 hours. ([Cloudflare postmortem](https://blog.cloudflare.com/18-november-2025-outage/)) | Validate generated config like user input; enforce limits gracefully instead of crashing; stage rollouts of “data” files too |
| Jul 2024 | CrowdStrike | A faulty content update to the Falcon endpoint sensor crashed millions of Windows machines worldwide (Microsoft estimated about 8.5 million), grounding flights and disrupting hospitals and banks. Machines needed manual fixes to boot. | Canary and staged rollout even for “content” updates; kernel-level code needs extra safety; plan recovery that doesn’t require touching every machine |
| Oct 2021 | Facebook / Meta | A maintenance command unintentionally disconnected Facebook’s backbone network. DNS servers, seeing the backbone unhealthy, withdrew their BGP routes, so Facebook, Instagram and WhatsApp vanished from the internet for about 6 hours. Internal tools and even building access were affected, slowing recovery. | Audit tools should catch dangerous commands; keep out-of-band access that doesn’t depend on the system that’s down |
| Jul 2019 | Cloudflare | A new WAF rule contained a regular expression that backtracked catastrophically, pinning CPUs at 100% worldwide for about half an hour. The rule was deployed globally at once. | Staged deploys for rules; regex engines with linear-time guarantees; performance tests for config |
| Aug 2012 | Knight Capital | A deployment missed one of eight servers. A reused feature flag activated old dead code on that server, which sent millions of erroneous orders; the firm lost about $440M in roughly 45 minutes. | Automated, verified deployments; never reuse flags; delete dead code; kill switches for runaway behaviour |

## Dependency and cascading failures

These outages started small and spread because many systems silently depended on one component. Redundancy didn’t help, because the redundant copies shared the dependency.

| When | Company | What happened | Lesson |
| --- | --- | --- | --- |
| Oct 2025 | AWS (us-east-1) | A latent race condition in DynamoDB’s automated DNS management left the regional endpoint `dynamodb.us-east-1.amazonaws.com` with an empty DNS record that automation couldn’t repair. Services depending on DynamoDB, including parts of EC2 and load balancer health checking, failed in turn; disruption lasted around 15 hours and hit many well-known apps. ([InfoQ analysis](https://www.infoq.com/news/2025/11/aws-dynamodb-outage-postmortem), [The Register](https://theregister.com/2025/10/23/amazon_outage_postmortem)) | Automation needs safety checks (never apply a plan that removes all records); know your hidden dependencies; regional diversity for critical paths |
| Oct 2021 | Roblox | A 73-hour outage traced to their Consul cluster (service discovery and config) degrading under load after enabling a new streaming feature, combined with a storage-layer performance issue. Monitoring depended on the same infrastructure, which slowed diagnosis. | Critical shared infrastructure needs capacity headroom and careful feature rollout; observability must not depend on what it observes |
| Feb 2017 | AWS S3 (us-east-1) | See the next section: S3’s outage also took down the AWS status dashboard, which itself depended on S3. | Status pages and incident tooling must be independent of the systems they report on |

**The cascade pattern.** A dependency slows or fails → callers’ retries multiply load → thread pools and connection pools fill → healthy services fail because they wait on the sick one → recovery is slow because everything restarts at once (thundering herd). Timeouts, circuit breakers, retry budgets, bulkheads and gradual recovery break the chain (Masterclass 8).

## Capacity, data and human-error outages

Humans running commands will always make mistakes. Good systems limit the damage any single command can do, and make sure backups actually restore.

| When | Company | What happened | Lesson |
| --- | --- | --- | --- |
| Feb 2017 | AWS S3 (us-east-1) | While debugging, an engineer ran a playbook command meant to remove a small number of servers, but an input mistake removed far more, including servers for S3’s index and placement subsystems. Those subsystems needed a full restart, which took hours at S3’s scale, and many sites relying on S3 broke. | Tools should refuse dangerous inputs (rate-limit capacity removal, enforce minimums); partition systems into cells so restarts are smaller and faster |
| Jan 2017 | GitLab.com | During a late-night fight with database replication lag and spam load, an engineer deleted the data directory on the *primary* instead of the replica. Several backup methods turned out not to be working; data was restored from a staging snapshot about 6 hours old, losing several hours of user data. GitLab live-streamed the recovery. | Test restores regularly; make prod vs non-prod unmistakable in terminals; avoid destructive commands under fatigue; two-person rule for risky operations |
| Apr 2022 | Atlassian | A maintenance script meant to delete data for a deprecated app was given the wrong IDs and deleted the cloud sites of roughly 400 customers. Restoration was largely manual and took up to two weeks for some customers. | Soft-delete first; dry runs; scoped, reviewed inputs; per-tenant restore tooling built and tested before it’s needed |

**Capacity surprises are another frequent class.** Typical triggers: traffic far above forecast (launches, viral moments), a scaling action that hits an unexpected limit (OS thread or file-descriptor limits, account quotas), or everyone returning after a holiday at once. Load tests to failure and quota reviews are the defence (Interview 4, Interview 30).

## Recurring patterns and design lessons

Across very different companies, the same handful of patterns cause most major outages. Each maps to a design principle you can state in any interview.

| Pattern | Example | Design principle |
| --- | --- | --- |
| Global, simultaneous change | Cloudflare 2019 & 2025, CrowdStrike 2024 | Staged rollouts for code, config *and* data; canaries with automatic halt |
| Bad input to automation or tools | AWS S3 2017, Atlassian 2022, AWS 2025 DNS automation | Guardrails: validate inputs, cap blast radius, refuse “delete everything” plans, dry runs |
| Hidden shared dependency | AWS 2025 (DynamoDB), Roblox 2021 (Consul) | Map dependencies; avoid one component everyone needs; cell-based architecture |
| Recovery tooling depends on the broken system | Facebook 2021, AWS status page 2017, Roblox monitoring | Out-of-band access, independent status pages and monitoring |
| Untested backups / restore | GitLab 2017 | Regular restore drills; measure real RTO and RPO |
| Dead code and reused flags | Knight Capital 2012 | Remove dead code; one-purpose flags; verify every deploy target |
| Misdiagnosis under pressure | Cloudflare 2025 (suspected DDoS) | Good observability; a clear “what changed recently?” step in every incident runbook |
| Slow cold restart | AWS S3 2017 | Smaller cells, warm standby, practised restarts |

**The meta-lesson:** large outages rarely come from hardware failure, which redundancy already handles. They come from changes, automation and coupling. So the strongest reliability practices are about *how you change systems*: progressive delivery, guardrails, fast rollback, and blameless postmortems that fix the system, not the person.

## Interview tips and follow-ups

Pick two or three outages you know well, practise telling each in 90 seconds (trigger, spread, slow recovery, lesson), and tie each lesson to something you’d build: staged rollouts, guardrails on automation, independent tooling, tested restores.

**Likely questions**

- [ ] Tell me about a well-known outage and what you learned from it.
- [ ] Tell me about an incident you were involved in. What was the root cause and what changed afterwards?
- [ ] How would you design a config deployment system that couldn’t cause a Cloudflare-style outage?
- [ ] How do you stop an engineer’s typo from deleting production?
- [ ] Your status page is hosted on the same cloud as your product. Problem?
- [ ] What goes into a good postmortem?

**A good postmortem contains:** summary and impact (who, how long, how badly), a timeline, root cause and contributing factors, what went well and badly in the response, and action items with owners and dates. It’s blameless: it asks why the system allowed the mistake.

**Sources:** [Cloudflare: outage on 18 November 2025](https://blog.cloudflare.com/18-november-2025-outage/) · [InfoQ: DynamoDB DNS race condition and the October 2025 AWS outage](https://www.infoq.com/news/2025/11/aws-dynamodb-outage-postmortem) · [The Register: AWS outage postmortem](https://theregister.com/2025/10/23/amazon_outage_postmortem). Older incidents are summarised from the companies’ public postmortems; check the original reports before quoting exact figures.

**Related docs:** Masterclass 6 (Failover), Masterclass 17 (CI/CD), Masterclass 8 (Timeouts and retries), Interview 29 (Design review).
