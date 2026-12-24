import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 20 — Job scheduler.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const jobs: FlowNode = { id: 'jobs', name: 'Jobs DB', sub: 'due index', tone: 'green' }
const sched = (n: number, holds: string, tone: FlowNode['tone'] = 'orange'): FlowNode => ({ id: `s${n}`, name: `Node ${n}`, sub: 'scheduler', holds, tone })
const execs = (holds: string): FlowNode => ({ id: 'execs', name: 'Runs', sub: 'unique key', holds, tone: 'green' })
const queue: FlowNode = { id: 'queue', name: 'Queue', tone: 'paper' }
const worker: FlowNode = { id: 'worker', name: 'Worker', sub: 'heartbeats', tone: 'blue' }

const frames: Record<string, FlowFrame> = {
  firing: {
    title: 'Firing a due job',
    nodes: [jobs, sched(1, 'p0–31'), execs('02:00'), queue, worker],
    arrows: [
      { from: 's1', to: 'jobs', label: 'due in next 5 s?' },
      { from: 's1', to: 'execs', label: 'insert job+time' },
      { from: 's1', to: 'queue', label: 'enqueue' },
      { from: 'queue', to: 'worker', label: 'run, execution ID', tone: 'green' },
    ],
    caption: 'The scheduler decides what’s due; workers run it, passing the execution ID as idempotency key.',
  },
  'double-fire': {
    title: 'Two schedulers fire at once',
    nodes: [sched(1, 'p7'), execs('02:00'), sched(2, 'p7', 'rose')],
    arrows: [
      { from: 's1', to: 'execs', label: 'insert (job, 02:00)' },
      { from: 's2', to: 'execs', label: 'insert (job, 02:00)' },
      { from: 'execs', to: 's1', label: 'created', tone: 'green' },
      { from: 'execs', to: 's2', label: 'duplicate key', tone: 'rose' },
    ],
    caption: 'During a lease handover both may try; the unique (job, scheduled time) key lets only one win.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  requirements: {
    title: 'The :00 stampede',
    ends: ['08:59', '09:01'],
    events: [
      { id: 'before', at: 0.2, label: 'steady', detail: '~600 runs/s', tone: 'green' },
      { id: 'top', at: 0.5, label: '09:00', detail: '10–100× spike', tone: 'rose' },
      { id: 'after', at: 0.8, label: 'steady', tone: 'green' },
    ],
    ranges: [{ id: 'spike', from: 0.45, to: 0.58, label: 'every 0 * * * *', tone: 'rose' }],
    caption: 'Find due jobs efficiently, run each once, and survive bursts at round times.',
  },
})

const board = boardVisual({
  'due-jobs': {
    title: 'Finding due jobs',
    items: [
      { id: 'poll', name: 'Indexed polling', detail: 'next_run_at + SKIP LOCKED', mark: 'ROBUST', tone: 'green', markTone: 'green' },
      { id: 'buckets', name: 'Time buckets', detail: 'due:2026-12-19T09:00', tone: 'blue' },
      { id: 'wheels', name: 'Timing wheels', detail: 'In memory, near future', tone: 'violet' },
      { id: 'native', name: 'Queue-native delays', detail: 'SQS ≤ 15 min, Redis ZSET', tone: 'orange' },
    ],
    caption: 'Never scan every job every second.',
  },
  policies: {
    title: 'Crashes and overlaps',
    items: [
      { id: 'crash', name: 'Worker crash', detail: 'Lease expires; reaper retries', tone: 'rose' },
      { id: 'forbid', name: 'Overlap: forbid', detail: 'Skip the new run', tone: 'blue' },
      { id: 'allow', name: 'Overlap: allow', detail: 'Run both', tone: 'blue' },
      { id: 'replace', name: 'Overlap: replace', detail: 'Cancel the old', tone: 'blue' },
      { id: 'missed', name: 'Missed runs', detail: 'Payroll catches up; refresh runs once', tone: 'violet' },
    ],
    caption: 'The same three overlap policies Kubernetes CronJobs offer.',
  },
  scaling: {
    title: 'Scaling, build vs buy',
    items: [
      { id: 'stampede', name: 'Top-of-hour stampede', detail: 'Enqueue early, jitter, autoscale', tone: 'orange' },
      { id: 'dies', name: 'Scheduler dies', detail: 'Leases expire; takeover in seconds', tone: 'rose' },
      { id: 'targets', name: 'Slow targets', detail: 'Per-target concurrency, rate limits', tone: 'blue' },
      { id: 'buy', name: 'Managed', detail: 'EventBridge Scheduler, Temporal…', tone: 'green' },
    ],
    caption: 'Mistakes: one cron box, scanning all jobs, non-idempotent targets, times without a zone.',
  },
})

export const jobScheduler: TechnicalTopic = {
  kind: 'technical',
  id: 'job-scheduler',
  title: 'Job Scheduler',
  summary: 'Fire millions of one-off and cron jobs on time and once in effect: due-job lookup, leased partitions, unique executions.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'One-off (`runAt`), delayed and cron jobs with time zones, calling an HTTP endpoint, a queue or a container; retries with backoff, timeouts, dead-letter; pause, cancel, history. Fire within seconds of due time, never miss, duplicates rare and safe.\n\n100M stored jobs; 50M executions a day ≈ 600/s, with **10–100× spikes at :00** from `0 * * * *` crons. 50M history rows a day, time-partitioned with TTL.',
      callout: { kind: 'key-idea', text: 'Find due jobs efficiently, run each once, and survive bursts at round times.' },
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'model',
      heading: 'Definitions vs executions',
      explanation:
        'A recurring job has one **definition** and many **executions**, each with its own state, attempts and result: `PENDING → CLAIMED → RUNNING → SUCCEEDED / FAILED / TIMED_OUT`.\n\n**Execution identity**: `execution_id = hash(job_id, scheduled_for)`, with a unique constraint, so only one scheduler can create the 02:00 run.\n\n**Time zones and DST**: store the cron with its IANA zone, compute the next run in that zone, store `next_run_at` in UTC, and decide what a 02:30 job does when that local time is skipped or repeated.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{ "name": "daily-invoice-run", "schedule": "0 2 * * *", "timezone": "Australia/Melbourne",
  "target": { "type": "http", "url": "https://billing.internal/run", "timeoutSec": 300 },
  "retry": { "maxAttempts": 5, "backoff": "exponential" }, "concurrency": "forbid" }`,
      },
    },
    {
      id: 'firing',
      heading: 'Scheduling vs executing',
      explanation:
        '1 Each scheduler node leases some partitions (say 256 across 8 nodes). 2 About every second, it queries its partitions for jobs due in the next few seconds. 3 For each, it inserts an execution row (unique), enqueues it, and stores the next `next_run_at`. 4 Workers mark it `RUNNING` with a lease, call the target with the execution ID as idempotency key, heartbeat, record the result. 5 Failures retry at `now + backoff`; exhausted retries fail and alert.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'due-jobs',
      heading: 'Deep dive: finding due jobs',
      explanation:
        '**Indexed polling** on `next_run_at` per partition: simple, robust to large scale; Postgres `SELECT … FOR UPDATE SKIP LOCKED` lets pollers share a table. **Time buckets** (`due:2026-12-19T09:00`) for huge numbers of one-off timers. **Hierarchical timing wheels** in memory for the near future (Kafka and Netty use them). **Queue-native delays**: SQS (up to 15 minutes), RabbitMQ delayed messages, a Redis sorted set by due time.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'double-fire',
      heading: 'Deep dive: exactly once in effect',
      explanation:
        'Three layers. **Leases with fencing tokens**: one scheduler owns a partition. **Unique `(job_id, scheduled_for)`**: even if two fire, one insert wins. **Idempotent targets**: a worker may still run twice (crash after the work, before recording success), so the execution ID goes to the target as an idempotency key.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'policies',
      heading: 'Crashes, overlaps, missed runs',
      explanation:
        '**Worker crash**: a running execution holds a lease renewed by heartbeats; if it expires, a reaper marks it timed out and retries. Long jobs must heartbeat.\n\n**Overlap** (02:00 run still going at 03:00): **forbid** (skip), **allow** (run both) or **replace** (cancel the old), as Kubernetes CronJobs do.\n\n**Missed runs after an outage**: catch up every occurrence, run once, or skip. Payroll catches up; “refresh dashboard” runs once.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scaling',
      heading: 'Scaling and build vs buy',
      explanation:
        'Top-of-hour stampede → enqueue slightly ahead, jitter where exact timing isn’t needed, autoscale workers on queue depth. Scheduler dies → leases expire, another node takes over in seconds. Slow targets → per-target concurrency and rate limits.\n\nManaged: **EventBridge Scheduler** (millions of one-off and cron schedules with time zones), Step Functions, **Temporal**, Airflow, Quartz or ShedLock in Spring, BullMQ for Node. Mention them, then design your own.\n\n**Common mistakes**: one cron box; scanning all jobs every second; no idempotency at the target; local times without a zone.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-job-identity',
      prompt: 'What makes each execution unique?',
      options: ['The worker ID', 'A key of (job_id, scheduled_for) with a unique constraint', 'The queue offset', 'A random UUID'],
      answer: 'A key of (job_id, scheduled_for) with a unique constraint',
      explanation: 'The core of exactly-once firing.',
      stepId: 'model',
    },
    {
      id: 'di-job-dst',
      prompt: 'How should a cron schedule be stored?',
      options: [
        'In local time without a zone',
        'As a list of every future run',
        'With its IANA time zone, computing next_run_at in that zone and storing it in UTC',
        'As a UTC cron only',
      ],
      answer: 'With its IANA time zone, computing next_run_at in that zone and storing it in UTC',
      explanation: 'And decide explicitly what happens on DST transitions.',
      stepId: 'model',
    },
    {
      id: 'di-job-double',
      prompt: 'Two scheduler nodes both think they own a partition. What stops a double run?',
      options: [
        'Nothing',
        'The second node waits a minute',
        'The unique execution key: only one insert of (job, time) succeeds',
        'The queue dedups everything',
      ],
      answer: 'The unique execution key: only one insert of (job, time) succeeds',
      explanation: 'Fencing tokens on leases help too.',
      stepId: 'double-fire',
    },
    {
      id: 'di-job-idempotent',
      prompt: 'Why pass the execution ID to the target?',
      options: [
        'For logging only',
        'To authenticate the worker',
        'A worker may run twice after a crash, so the target needs an idempotency key',
        'To choose a queue',
      ],
      answer: 'A worker may run twice after a crash, so the target needs an idempotency key',
      explanation: 'At-least-once execution plus idempotent targets.',
      stepId: 'double-fire',
    },
    {
      id: 'di-job-skip-locked',
      prompt: 'Which Postgres feature lets several pollers share a due-jobs table safely?',
      options: ['SELECT … FOR UPDATE SKIP LOCKED', 'A materialised view', 'VACUUM', 'LISTEN/NOTIFY'],
      answer: 'SELECT … FOR UPDATE SKIP LOCKED',
      explanation: 'Each poller skips rows another has locked.',
      stepId: 'due-jobs',
    },
    {
      id: 'di-job-crash',
      prompt: 'A worker crashes halfway through a 2-hour job. What happens?',
      options: [
        'Its heartbeat lease expires; a reaper marks it timed out and schedules a retry',
        'The job is lost',
        'The scheduler restarts',
        'It resumes automatically from the middle',
      ],
      answer: 'Its heartbeat lease expires; a reaper marks it timed out and schedules a retry',
      explanation: 'Long jobs must heartbeat.',
      stepId: 'policies',
    },
    {
      id: 'di-job-overlap',
      prompt: 'The 02:00 run is still going at 03:00 under the “forbid” policy. What happens?',
      options: ['The 02:00 run is cancelled', 'Both run', 'The 03:00 run is skipped', 'The scheduler crashes'],
      answer: 'The 03:00 run is skipped',
      explanation: '“Allow” runs both; “replace” cancels the old one.',
      stepId: 'policies',
    },
    {
      id: 'di-job-midnight',
      prompt: '200,000 jobs are due at exactly midnight. How do you cope?',
      options: [
        'Move midnight',
        'Enqueue slightly ahead, add jitter where precision isn’t needed, and autoscale workers on queue depth',
        'Reject most of them',
        'Run them one at a time',
      ],
      answer: 'Enqueue slightly ahead, add jitter where precision isn’t needed, and autoscale workers on queue depth',
      explanation: 'Timing precision trades against load.',
      stepId: 'scaling',
    },
  ],
}
