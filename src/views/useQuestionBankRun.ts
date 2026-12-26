import { useState } from 'react'
import type { BankItem } from '../catalogue/questionBanks'
import type { Topic, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'

export type Verdict = 'right' | 'wrong'
/** An option before answering, then the right one, the wrong pick, or one left alone. */
export type OptionState = 'open' | 'right' | 'wrong' | 'locked'
/** A Question's mark in the run: answered right or wrong, on screen, or still to come. */
export type MarkState = Verdict | 'current' | 'upcoming'

export interface BankScore {
  readonly right: number
  readonly total: number
}

/** The Question on screen. */
export interface CurrentQuestion {
  readonly item: BankItem
  /** Changes with every Question shown, so its card starts fresh. */
  readonly key: string
  /** 0-based, within the run. */
  readonly position: number
  readonly total: number
  readonly isLast: boolean
  /** Null until answered. */
  readonly verdict: Verdict | null
  optionState(option: string): OptionState
  /** The Step that teaches this Question, if its Topic has it: 0-based index, 1-based number. */
  readonly teachingStep: { readonly index: number; readonly number: number; readonly heading: string } | null
}

/** How one of the bank's Topics stands in the run. */
export interface TopicTally {
  readonly place: TopicPlace
  /** Its Questions in the run whose latest result is right. */
  readonly right: number
  /** Its Questions in the run; 0 when the run has none of them. */
  readonly total: number
  /** The run position to jump to: its next Question still to answer, or else its first. */
  readonly jumpTo: number
}

export interface QuestionBankRun {
  /** The Question on screen, or null once the run is finished. */
  readonly question: CurrentQuestion | null
  /** The run's Questions, in order; marks and positions refer to these. */
  readonly items: readonly BankItem[]
  /** One mark per Question in the run, in order. */
  readonly marks: readonly MarkState[]
  /** Right answers in this run, out of its Questions. */
  readonly score: BankScore
  /**
   * Right answers among the bank's latest results, taken when the learner
   * arrived so it stays the *previous* score during a run; null if none of its
   * Questions has been answered.
   */
  readonly previous: BankScore | null
  /** The bank's Questions whose latest result is wrong, wherever they were answered. */
  readonly missed: readonly BankItem[]
  /** Nothing answered or moved past yet in this run. */
  readonly atStart: boolean
  /** Every Topic of the bank, in order, with how it stands in this run. */
  readonly topics: readonly TopicTally[]
  /** The Topic with the smallest share right, when the bank has more than one Topic. */
  readonly weakest: TopicTally | undefined
  /** Answer the Question on screen. It locks: a second choice is ignored. */
  choose(option: string): void
  /** Move past the answered Question, to the next one or to the score. */
  next(): void
  /** Show the run's Question at this 0-based position, answered or not. */
  goTo(position: number): void
  /** Start a run of just the missed Questions. */
  retryMissed(): void
  /** Start a run of all the bank's Questions. */
  retakeAll(): void
}

interface Run {
  readonly items: readonly BankItem[]
  /** Counts runs started, so a new run's first card isn't the last run's. */
  readonly attempt: number
  readonly position: number
  /** Question id → the option chosen in this run. */
  readonly chosen: Readonly<Record<string, string>>
  readonly finished: boolean
}

const startRun = (items: readonly BankItem[], attempt: number): Run => ({
  items,
  attempt,
  position: 0,
  chosen: {},
  finished: false,
})

const verdictOf = (item: BankItem, option: string): Verdict =>
  option === item.question.answer ? 'right' : 'wrong'

function teachingStepOf({ question, place }: BankItem) {
  const index = place.topic.steps.findIndex((step) => step.id === question.stepId)
  return index === -1 ? null : { index, number: index + 1, heading: place.topic.steps[index].heading }
}

/** The bank's Topics, in order, each with its place. */
function placesOf(items: readonly BankItem[]) {
  const seen = new Map<Topic, TopicPlace>()
  for (const item of items) if (!seen.has(item.place.topic)) seen.set(item.place.topic, item.place)
  return [...seen.values()]
}

/**
 * A run through some of a Question Bank's Questions. Answering locks the
 * Question, reveals whether it was right, and records the result as the
 * Question's latest.
 */
export function useQuestionBankRun(items: readonly BankItem[]): QuestionBankRun {
  const [run, setRun] = useState(() => startRun(items, 0))
  const progress = useProgress()
  const { recordResult } = progress
  const [previous] = useState(() => previousScore(items, progress.resultOf))

  const item = run.items[run.position]
  const chosen = run.chosen[item.question.id]
  const isLast = run.position === run.items.length - 1
  const verdicts = run.items.map((i) => {
    const option = run.chosen[i.question.id]
    return option === undefined ? null : verdictOf(i, option)
  })
  const missed = items.filter((i) => progress.resultOf(i.question.id) === false)
  const restart = (next: readonly BankItem[]) => setRun(startRun(next, run.attempt + 1))
  const marks: MarkState[] = verdicts.map((verdict, i) => verdict ?? (i === run.position && !run.finished ? 'current' : 'upcoming'))
  const topics = placesOf(items).map((place): TopicTally => {
    const positions = run.items.flatMap((i, at) => (i.place.topic === place.topic ? [at] : []))
    const right = positions.filter((at) => progress.resultOf(run.items[at].question.id) === true).length
    const jumpTo = positions.find((at) => marks[at] === 'upcoming' || marks[at] === 'current') ?? positions[0] ?? 0
    return { place, right, total: positions.length, jumpTo }
  })
  const weakest =
    topics.length > 1 ? topics.filter((t) => t.total > 0).sort((a, b) => a.right / a.total - b.right / b.total)[0] : undefined

  return {
    question: run.finished
      ? null
      : {
          item,
          key: `${run.attempt}:${run.position}`,
          position: run.position,
          total: run.items.length,
          isLast,
          verdict: chosen === undefined ? null : verdictOf(item, chosen),
          optionState: (option) => {
            if (chosen === undefined) return 'open'
            if (verdictOf(item, option) === 'right') return 'right'
            return option === chosen ? 'wrong' : 'locked'
          },
          teachingStep: teachingStepOf(item),
        },
    items: run.items,
    marks,
    score: { right: verdicts.filter((v) => v === 'right').length, total: run.items.length },
    previous,
    missed,
    atStart: !run.finished && run.position === 0 && Object.keys(run.chosen).length === 0,
    topics,
    weakest,
    choose: (option) => {
      if (chosen !== undefined) return
      setRun({ ...run, chosen: { ...run.chosen, [item.question.id]: option } })
      recordResult(item.question.id, verdictOf(item, option) === 'right')
    },
    next: () => setRun(isLast ? { ...run, finished: true } : { ...run, position: run.position + 1 }),
    goTo: (position) => setRun({ ...run, position, finished: false }),
    retryMissed: () => restart(missed),
    retakeAll: () => restart(items),
  }
}

function previousScore(
  items: readonly BankItem[],
  resultOf: (questionId: string) => boolean | undefined,
): BankScore | null {
  const results = items.map((item) => resultOf(item.question.id))
  if (results.every((r) => r === undefined)) return null
  return { right: results.filter((r) => r === true).length, total: items.length }
}
