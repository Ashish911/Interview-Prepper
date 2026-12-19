# System Design Interview 20 — Job scheduler

Dec 18, 2026 · @Ashish Dongol

Source Document for the Job Scheduler Topic (System Design → Design Interviews → Job Scheduler). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a distributed job scheduler: teams register jobs that run once at a given time, on a cron schedule, or after a delay (“send a reminder 24 hours after sign-up”). The system must fire each job on time, exactly once in effect, even when machines fail, and scale to millions of scheduled jobs.

**Functional requirements**

- Create one-off jobs (`runAt`), delayed jobs, and recurring cron jobs with time zones.
- Jobs call a target: HTTP endpoint, queue message, or container task.
- Retries with backoff, timeouts, and a dead-letter state.
- Pause, cancel, update; view run history and status.
- Optional: dependencies between jobs (DAGs), priorities, concurrency limits per job.

**Non-functional requirements:** jobs fire within a few seconds of their due time; no missed jobs; duplicates are rare and safe (targets must be idempotent); highly available scheduler.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Scheduled jobs stored | 100M (mostly one-off reminders) | Needs efficient “what’s due now” queries |
| Executions | 50M per day | \~600/s avg; peaks at round times (on the hour) |
| Top-of-hour burst | Many cron jobs at `0 * * * *` | 10–100× spikes at :00 |
| Run history | 50M rows/day | Time-partitioned, TTL after 30–90 days |

**Takeaway:** the core problems are finding due jobs efficiently, making sure only one worker runs each job, and surviving bursts at round times.

## API and data model

Separate the *definition* of a job from each *execution*. A recurring job has one definition and many executions; each execution has its own state, attempts and result.

```http
POST /api/v1/jobs
{ "name": "daily-invoice-run", "schedule": "0 2 * * *", "timezone": "Australia/Melbourne",
  "target": { "type": "http", "url": "https://billing.internal/run", "timeoutSec": 300 },
  "retry": { "maxAttempts": 5, "backoff": "exponential" }, "concurrency": "forbid" }

POST /api/v1/jobs   { "runAt": "2026-12-19T09:00:00Z", "target": {...}, "idempotencyKey": "reminder-u42" }
PATCH /api/v1/jobs/{id}   { "paused": true }
GET  /api/v1/jobs/{id}/executions
```

| Table | Key fields |
| --- | --- |
| `jobs` | `job_id`, owner, schedule (cron or `run_at`), timezone, target, retry policy, concurrency policy, `paused`, `next_run_at` |
| `due_index` | `(next_run_at bucket, job_id)`: what to fire soon |
| `executions` | `execution_id`, `job_id`, `scheduled_for`, `status` (`PENDING → CLAIMED → RUNNING → SUCCEEDED / FAILED / TIMED_OUT`), `attempt`, `worker_id`, `lease_expires_at`, result |

**Execution identity.** `execution_id = hash(job_id, scheduled_for)`. If two schedulers both try to create the 02:00 run of the same job, a unique constraint lets only one succeed, which is the core of exactly-once firing.

**Time zones and DST.** Store the cron expression with its IANA time zone, compute the next run in that zone, and store `next_run_at` in UTC. Decide explicitly what happens to 02:30 jobs on days when that local time doesn’t exist or happens twice.

## High-level architecture

Split the system into a *scheduler* that decides what’s due and an *executor* fleet that runs it, connected by a queue. The scheduler is partitioned so each partition of jobs has exactly one active owner at a time.

```mermaid
flowchart LR
    API[Job API] --> JDB[(Jobs + due index\npartitioned by job_id hash)]
    SC[Scheduler nodes\neach owns some partitions via leases] -->|poll: due in next N s| JDB
    SC -->|create execution, unique per job+time| EDB[(Executions)]
    SC -->|enqueue at due time| Q[(Ready queue\nSQS / Kafka, by priority)]
    Q --> W[Workers\nclaim with lease, run target]
    W -->|HTTP / queue / container| T[Targets]
    W -->|heartbeat, result| EDB
    W -->|failed: retry later| JDB
    LC[(Lease coordinator\netcd / DynamoDB / ZooKeeper)] --- SC
```

**Firing flow**

1. Each scheduler node holds leases on some partitions (for example 256 partitions across 8 nodes).
2. Every second or so, it queries its partitions for jobs due in the next few seconds (`WHERE next_run_at <= now() + 5s`).
3. For each due job it inserts an execution row (the unique key prevents duplicates), enqueues it, and computes and stores the job’s next `next_run_at`.
4. Workers pull from the queue, mark the execution `RUNNING` with a lease, call the target with the execution ID as an idempotency key, heartbeat while running, and record the result.
5. Failures schedule a retry (a new attempt at `now + backoff`); exhausted retries mark the execution `FAILED` and alert the owner.

## Deep dives

**1. Finding due jobs efficiently.** Options, from simplest:

- **Indexed polling:** an index on `next_run_at` per partition; poll the next few seconds’ worth. Simple and robust up to large scale. In Postgres, `SELECT ... FOR UPDATE SKIP LOCKED` lets several pollers share a table safely.
- **Time buckets:** store job IDs in per-minute buckets (`due:2026-12-19T09:00`); at each minute, read that bucket. Efficient for huge numbers of one-off timers.
- **Hierarchical timing wheels** in memory for the near future (used by Kafka and Netty internally), loaded from the database for the next few minutes.
- **Queue-native delays** for short delays: SQS delay (up to 15 minutes), RabbitMQ delayed messages, Redis sorted set keyed by due timestamp.

**2. Exactly once (in effect).** Three layers:

- Only one scheduler owns a partition (leases with fencing tokens), so normally only one fires a job.
- Even if two fire, the unique `(job_id, scheduled_for)` execution key lets only one insert succeed.
- Workers may still run an execution twice (crash after doing the work, before recording success), so pass the execution ID to the target as an idempotency key.

**3. Worker crashes and timeouts.** A running execution holds a lease renewed by heartbeats. If the lease expires, a reaper marks it timed out and schedules a retry. Long jobs must heartbeat.

**4. Concurrency policy for recurring jobs.** If the 02:00 run is still going at 03:00: *forbid* (skip the new run), *allow* (run both), or *replace* (cancel the old one). Kubernetes CronJobs use the same three policies.

**5. Missed runs after an outage.** Decide per job: run every missed occurrence (catch-up), run once, or skip to the next. Payroll needs catch-up; a “refresh dashboard” job should just run once.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Top-of-hour stampede | Enqueue slightly ahead of time; spread jobs with jitter when exact timing isn’t required; autoscale workers on queue depth |
| Scheduler node dies | Its leases expire; another node takes over its partitions within seconds |
| Duplicate fire during lease handover | Unique execution key + fencing tokens |
| Slow target system | Per-target concurrency limits and rate limits; workers don’t overwhelm downstream services |
| Huge number of one-off timers | Time buckets or a DB index; keep only near-term timers in memory |
| History growth | Partition executions by day; TTL old runs; summary stats retained longer |
| Clock skew between nodes | Schedulers use a single time source; small skew tolerated by the lookahead window |

**Build or buy.** Managed options cover many needs: Amazon EventBridge Scheduler (millions of one-off and cron schedules with time zones), AWS Step Functions for workflows, Temporal for durable timers and long-running workflows, Airflow for data DAGs, Quartz (clustered mode) or ShedLock inside Spring apps, BullMQ for Node. In an interview, mention them, then design your own to show you understand the internals.

**Trade-offs to state:** timing precision vs load (firing everything exactly at :00:00 causes spikes); at-least-once execution plus idempotent targets vs attempting exactly-once; DB polling (simple, durable) vs in-memory timing wheels (precise, more complex).

## Interview tips and follow-ups

Separate scheduling from execution, partition the job store with leased ownership, and make each execution uniquely keyed by job and scheduled time. Those three ideas answer most follow-ups.

**Likely follow-ups**

- [ ] Two scheduler nodes both think they own a partition. What stops a double run?
- [ ] A worker crashes halfway through a 2-hour job. What happens?
- [ ] 200,000 jobs are scheduled for exactly midnight. How do you cope?
- [ ] How do you handle daylight saving time for a job at 02:30 local?
- [ ] The scheduler was down for 3 hours. Which jobs run when it comes back?
- [ ] How would you add job dependencies (run B after A succeeds)?

**Common mistakes:** one cron box (a single point of failure); scanning all jobs every second; no idempotency at the target; storing schedules in local time without a zone.

**Related docs:** Masterclass 3 (Message queues), Masterclass 8 (Timeouts and retries), Interview 7 (Notifications), Masterclass 12 (Batch processing).
