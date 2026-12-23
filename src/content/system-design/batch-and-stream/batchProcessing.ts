import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Batch & Stream Processing/System Design
 * Masterclass 12 — Batch and stream processing.md, sections "Mental model"
 * and "Batch processing" (ADR-0001). Nothing here may contradict it; new facts
 * go back into it.
 */

const input: FlowNode = { id: 'input', name: 'Input', sub: 'chunks', tone: 'paper' }
const mapper = (n: number): FlowNode => ({ id: `m${n}`, name: `Map ${n}`, holds: '(w,1)', tone: 'blue' })
const reducer = (n: number, holds: string): FlowNode => ({ id: `r${n}`, name: `Reduce ${n}`, holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  mapreduce: {
    title: 'MapReduce',
    nodes: [input, mapper(1), mapper(2), reducer(1, 'a–m'), reducer(2, 'n–z')],
    arrows: [
      { from: 'input', to: 'm1', label: 'chunk' },
      { from: 'input', to: 'm2', label: 'chunk' },
      { from: 'm1', to: 'r2', label: 'shuffle by key', tone: 'orange' },
      { from: 'm2', to: 'r1', label: 'shuffle by key', tone: 'orange' },
    ],
    caption: 'Map emits key–value pairs; the shuffle sends each key to one reducer, which combines them.',
  },
  rerunnable: {
    title: 'Overwrite a partition',
    nodes: [
      { id: 'job', name: 'Daily job', sub: 'rerun', tone: 'blue' },
      { id: 'staging', name: 'New output', holds: 'dt=17', tone: 'orange' },
      { id: 'table', name: 'Table', sub: 'S3 / Iceberg', holds: 'dt=17', tone: 'green' },
    ],
    arrows: [
      { from: 'job', to: 'staging', label: 'write whole day' },
      { from: 'staging', to: 'table', label: 'swap partition in', tone: 'green' },
    ],
    caption: 'Writing a new partition and swapping it in means a rerun replaces instead of duplicating.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'mental-model': {
    title: 'Batch vs stream',
    sides: [{ name: 'Batch', holds: 'bound', tone: 'blue' }, { name: 'Stream', holds: '∞', tone: 'orange' }],
    rows: [
      { id: 'data', label: 'Data', values: ['Bounded, already there', 'Unbounded, arriving'] },
      { id: 'latency', label: 'Latency', values: ['Minutes to hours', 'Milliseconds to seconds'], win: 1 },
      { id: 'correct', label: 'Correctness', values: ['Easy', 'Late data, order, state'], win: 0 },
      { id: 'recover', label: 'Recover by', values: ['Rerunning', 'Checkpoints'] },
      { id: 'use', label: 'For', values: ['Reports, billing, ML', 'Fraud, dashboards, CDC'] },
    ],
    caption: 'A batch is a bounded stream. Micro-batch sits between: Spark processes small batches every few seconds.',
  },
  elt: {
    title: 'ETL vs ELT',
    sides: [{ name: 'ETL', holds: 'T→L', tone: 'paper' }, { name: 'ELT', holds: 'L→T', tone: 'green' }],
    rows: [
      { id: 'order', label: 'Transform', values: ['Before loading', 'In the warehouse'] },
      { id: 'tools', label: 'Typical tools', values: ['Custom jobs', 'SQL with dbt'] },
      { id: 'raw', label: 'Raw data', values: ['Gone after load', 'Kept: reprocess later'], win: 1 },
    ],
    caption: 'ELT is the modern default: storage is cheap. Spring Batch runs restartable chunk jobs inside Java apps.',
  },
})

const board = boardVisual({
  'formats-skew': {
    title: 'Making batch work',
    items: [
      { id: 'columnar', name: 'Columnar formats', detail: 'Parquet, ORC: compressed, pruned', tone: 'blue' },
      { id: 'tables', name: 'Open table formats', detail: 'Iceberg, Delta, Hudi: ACID on S3', tone: 'green' },
      { id: 'skew', name: 'Skew', detail: 'One huge key runs for hours', mark: 'SALT IT', tone: 'rose', markTone: 'green' },
      { id: 'orchestrate', name: 'Orchestration', detail: 'Airflow, Step Functions, Dagster', tone: 'violet' },
    ],
    caption: 'Orchestrators give retries, backfills, SLAs and alerting per task.',
  },
})

export const batchProcessing: TechnicalTopic = {
  kind: 'technical',
  id: 'batch-processing',
  title: 'Batch Processing',
  summary: 'Bounded vs unbounded data, MapReduce and Spark, rerunnable jobs, and ETL vs ELT.',
  steps: [
    {
      id: 'mental-model',
      heading: 'Batch vs stream',
      explanation:
        '**Batch** runs over a bounded dataset that already exists (“all of yesterday’s orders”): minutes to hours, very high throughput, easy correctness, recover by rerunning. Reports, billing runs, ML training, backfills, ETL.\n\n**Stream** runs continuously over unbounded data as it arrives: milliseconds to seconds, hard correctness (late data, ordering, state), recover from checkpoints. Fraud detection, live dashboards, alerting, CDC.\n\n**Micro-batch** sits between: Spark Structured Streaming processes small batches every few seconds.',
      callout: { kind: 'key-idea', text: 'A batch is just a bounded stream. The choice is how fresh the result must be, and what that costs.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'mapreduce',
      heading: 'MapReduce and Spark',
      explanation:
        'Move computation to the data and split it across machines. **Map**: each worker reads a chunk and emits pairs like `(word, 1)`. **Shuffle**: pairs with the same key go to the same reducer; this network-heavy step is usually the bottleneck. **Reduce**: combine values per key.\n\n**Spark** generalised this: intermediate data in memory, many steps chained into one plan, SQL and DataFrame APIs. Typically much faster than disk-based MapReduce for multi-step jobs.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'rerunnable',
      heading: 'Idempotent and rerunnable',
      explanation:
        'Write to a new output partition (`dt=2026-12-17/`) and swap it in, rather than appending, so a rerun **replaces** instead of duplicating. **Partition by time** so backfills and reruns are cheap and targeted.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'formats-skew',
      heading: 'Formats, skew and orchestration',
      explanation:
        '**Columnar formats**: Parquet or ORC, compressed, with partition pruning. Open table formats (**Iceberg**, Delta Lake, Hudi) add ACID commits, schema evolution and time travel on S3.\n\n**Skew**: one huge key (a celebrity user) makes one task run for hours. Salt hot keys or handle them separately.\n\n**Orchestrate** with Airflow, Step Functions or Dagster: retries, backfills, SLAs and alerting per task.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'elt',
      heading: 'ETL vs ELT, and Spring Batch',
      explanation:
        '**ETL** transforms before loading into the warehouse. **ELT** loads raw data first (S3, Snowflake, BigQuery) and transforms it there with SQL, often with **dbt**. ELT is the modern default because storage is cheap and raw data can be reprocessed.\n\n**Spring Batch** runs chunk-oriented jobs inside a Java app (read → process → write in chunks, restartable): nightly billing, file imports.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'batch-vs-stream',
      prompt: 'What mainly decides between batch and stream processing?',
      options: [
        'Whether the data is in JSON',
        'Which language the team uses',
        'How fresh the result must be, and what that freshness costs',
        'How many users the app has',
      ],
      answer: 'How fresh the result must be, and what that freshness costs',
      explanation: 'Batch gives minutes to hours; streaming gives milliseconds to seconds.',
      stepId: 'mental-model',
    },
    {
      id: 'batch-shuffle',
      prompt: 'Which MapReduce phase is usually the bottleneck?',
      options: ['The shuffle', 'Reading input', 'Writing output', 'The map'],
      answer: 'The shuffle',
      explanation: 'It sends every pair across the network to the reducer for its key.',
      stepId: 'mapreduce',
    },
    {
      id: 'batch-spark',
      prompt: 'Why is Spark usually faster than disk-based MapReduce for multi-step jobs?',
      options: [
        'It keeps intermediate data in memory and chains steps into one plan',
        'It skips the shuffle',
        'It only runs on one machine',
        'It doesn’t need partitions',
      ],
      answer: 'It keeps intermediate data in memory and chains steps into one plan',
      explanation: 'It also offers SQL and DataFrame APIs.',
      stepId: 'mapreduce',
    },
    {
      id: 'batch-rerun',
      prompt: 'A nightly job double-counted revenue after a rerun. What design prevents it?',
      options: [
        'Run the job twice and average',
        'Never rerun jobs',
        'Write a new output partition and swap it in, instead of appending',
        'Append with a timestamp',
      ],
      answer: 'Write a new output partition and swap it in, instead of appending',
      explanation: 'Then a rerun replaces the day’s output instead of duplicating it.',
      stepId: 'rerunnable',
    },
    {
      id: 'batch-skew',
      prompt: 'One key holds 30% of the data and one task runs for 6 hours. What helps?',
      options: ['Run the job less often', 'Add more reducers only', 'Use CSV instead of Parquet', 'Salt the hot key or handle it separately'],
      answer: 'Salt the hot key or handle it separately',
      explanation: 'More reducers don’t help when one key all goes to one of them.',
      stepId: 'formats-skew',
    },
    {
      id: 'batch-iceberg',
      prompt: 'What do open table formats like Iceberg add on top of S3?',
      options: ['Real-time streaming', 'ACID commits, schema evolution and time travel', 'Encryption keys', 'Faster networking'],
      answer: 'ACID commits, schema evolution and time travel',
      explanation: 'Delta Lake and Hudi do the same.',
      stepId: 'formats-skew',
    },
    {
      id: 'batch-elt',
      prompt: 'Why is ELT the modern default over ETL?',
      options: [
        'Storage is cheap and raw data can be reprocessed later',
        'Warehouses can’t store raw data',
        'It avoids SQL',
        'It transforms data before it’s stored',
      ],
      answer: 'Storage is cheap and raw data can be reprocessed later',
      explanation: 'Load raw data first, then transform in the warehouse, often with dbt.',
      stepId: 'elt',
    },
  ],
}
