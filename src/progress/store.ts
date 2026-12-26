import { moduleQuestions } from '../catalogue/questionBanks'
import type { Module, Topic } from '../catalogue/types'

/**
 * The progress store: the only code that reads or writes progress in browser
 * storage. It records, for each Topic, the id of the furthest Step reached and,
 * for each Question, whether the latest answer was right. Nothing else.
 *
 * Every storage access is guarded. If storage is unavailable, throws, or holds
 * unreadable or wrong-version data, the app runs with empty progress that
 * simply isn't remembered. A single bad entry is dropped on its own, so it
 * can't cost the rest.
 */
const KEY = 'interview-prepper:progress'
const VERSION = 1

export interface Progress {
  /** Topic id → id of the furthest Step reached. */
  readonly steps: Readonly<Record<string, string>>
  /** Question id → whether the latest answer was right. */
  readonly results: Readonly<Record<string, boolean>>
}

export const emptyProgress: Progress = { steps: {}, results: {} }

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The entries of a stored record whose values are of the right type; none if it isn't a record. */
const entriesOf = <T>(value: unknown, isT: (v: unknown) => v is T): Record<string, T> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, T] => isT(entry[1])))
    : {}

const isString = (v: unknown): v is string => typeof v === 'string'
const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean'

export function loadProgress(): Progress {
  try {
    const raw = storage()?.getItem(KEY)
    if (!raw) return emptyProgress
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return emptyProgress
    const { version, steps, results } = parsed as Record<string, unknown>
    if (version !== VERSION) return emptyProgress
    return { steps: entriesOf(steps, isString), results: entriesOf(results, isBoolean) }
  } catch {
    return emptyProgress
  }
}

export function saveProgress(progress: Progress) {
  try {
    storage()?.setItem(KEY, JSON.stringify({ version: VERSION, ...progress }))
  } catch {
    // Not remembered; progress still works for this visit.
  }
}

/**
 * Calls `onChange` when another tab saves progress, so this tab picks it up
 * rather than later writing its older copy over it.
 */
export function onSavedElsewhere(onChange: () => void): () => void {
  const listener = (event: StorageEvent) => {
    // A null key means that tab cleared all of storage.
    if (event.key === KEY || event.key === null) onChange()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

/**
 * The 0-based index of the furthest Step reached in a Topic, or -1 if none.
 * A stored Step id that is no longer in the Topic counts as nothing reached.
 */
function furthestStepIndex(progress: Progress, topic: Topic): number {
  const stepId = progress.steps[topic.id]
  return stepId === undefined ? -1 : topic.steps.findIndex((step) => step.id === stepId)
}

/** How far the learner is through one Topic. */
export interface TopicProgress {
  /** How many Steps have been reached, counting from the first; 0 when not started. */
  readonly reached: number
  readonly total: number
  /** A Topic is complete once its last Step has been reached. */
  readonly complete: boolean
  /**
   * The 1-based Step to continue at, or null when there is nowhere to go back
   * to but the first Step: not started, only the first Step seen, or complete.
   */
  readonly continueAt: number | null
}

export function topicProgress(progress: Progress, topic: Topic): TopicProgress {
  const reached = furthestStepIndex(progress, topic) + 1
  const total = topic.steps.length
  const complete = reached === total
  return { reached, total, complete, continueAt: reached > 1 && !complete ? reached : null }
}

export function withStepReached(progress: Progress, topic: Topic, index: number): Progress {
  if (index <= furthestStepIndex(progress, topic)) return progress
  return { ...progress, steps: { ...progress.steps, [topic.id]: topic.steps[index].id } }
}

/** The latest result for a Question: right, wrong, or never answered. */
export function resultOf(progress: Progress, questionId: string): boolean | undefined {
  return progress.results[questionId]
}

export function withResult(progress: Progress, questionId: string, right: boolean): Progress {
  return { ...progress, results: { ...progress.results, [questionId]: right } }
}

/** Progress with one Module's Steps and results cleared, and every other Module's kept. */
export function withoutModule(progress: Progress, module: Module): Progress {
  const topicIds = new Set(module.topics.map((topic) => topic.id))
  const questionIds = new Set(moduleQuestions(module).map((question) => question.id))
  const keep = <T>(record: Readonly<Record<string, T>>, ids: ReadonlySet<string>) =>
    Object.fromEntries(Object.entries(record).filter(([id]) => !ids.has(id)))
  return { steps: keep(progress.steps, topicIds), results: keep(progress.results, questionIds) }
}
