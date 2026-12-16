import { useEffect, useRef, useState } from 'react'
import type { BankItem } from '../catalogue/questionBanks'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'

interface QuestionBankProps {
  /** e.g. "Closures" or "Caching (Module)". */
  readonly title: string
  readonly breadcrumb: string
  readonly items: readonly BankItem[]
}

interface Run {
  /** The Questions in this run, in order. */
  readonly items: readonly BankItem[]
  readonly position: number
  /** Question id → the option chosen in this run. */
  readonly chosen: Readonly<Record<string, string>>
  readonly finished: boolean
}

const startRun = (items: readonly BankItem[]): Run => ({
  items,
  position: 0,
  chosen: {},
  finished: false,
})

/**
 * A run through some Questions. Answering locks the Question, reveals whether
 * it was right, why, and where it is taught, and records the result.
 */
export function QuestionBank({ title, breadcrumb, items }: QuestionBankProps) {
  const [run, setRun] = useState(() => startRun(items))
  const progress = useProgress()
  const { recordResult } = progress

  // The latest stored result decides what "missed" means, wherever it was answered.
  const missed = items.filter((item) => progress.resultOf(item.question.id) === false)
  // Taken once, when the learner arrives, so it stays the *previous* score during a run.
  const [previous] = useState(() => previousScore(items, progress.resultOf))
  const atStart = !run.finished && run.position === 0 && Object.keys(run.chosen).length === 0

  function choose(item: BankItem, option: string) {
    if (run.chosen[item.question.id] !== undefined) return
    setRun({ ...run, chosen: { ...run.chosen, [item.question.id]: option } })
    recordResult(item.question.id, option === item.question.answer)
  }

  function advance() {
    const atEnd = run.position === run.items.length - 1
    setRun(atEnd ? { ...run, finished: true } : { ...run, position: run.position + 1 })
  }

  return (
    <div className="page page--bank">
      <header className="page__header">
        <p className="breadcrumb">{breadcrumb}</p>
        <h1>{title}: Question Bank</h1>
        <p className="page__lede">
          {items.length} multiple-choice Questions. Each one links back to the Step that teaches it.
        </p>
      </header>

      {atStart && previous && (
        <div className="bank-banner card">
          <p className="bank-banner__score">
            <Icon name="target" />
            Previous score: {previous.right}/{previous.total}
          </p>
          {missed.length > 0 && (
            <button type="button" className="pop-button" onClick={() => setRun(startRun(missed))}>
              <Icon name="rotate" />
              Retry missed ({missed.length})
            </button>
          )}
        </div>
      )}

      {!run.finished && run.items.length > 1 && <RunTrack run={run} />}

      {run.finished ? (
        <Score
          run={run}
          missed={missed}
          onRestart={(next) => setRun(startRun(next))}
          allItems={items}
        />
      ) : (
        <QuestionCard
          key={`${run.position}:${run.items.length}`}
          item={run.items[run.position]}
          position={run.position}
          total={run.items.length}
          chosen={run.chosen[run.items[run.position].question.id]}
          onChoose={choose}
          onNext={advance}
        />
      )}
    </div>
  )
}

interface QuestionCardProps {
  readonly item: BankItem
  readonly position: number
  readonly total: number
  readonly chosen: string | undefined
  readonly onChoose: (item: BankItem, option: string) => void
  readonly onNext: () => void
}

function QuestionCard({ item, position, total, chosen, onChoose, onNext }: QuestionCardProps) {
  const { question, place } = item
  const answered = chosen !== undefined
  const right = chosen === question.answer
  const isLast = position === total - 1
  const stepIndex = place.topic.steps.findIndex((s) => s.id === question.stepId)
  const teachingStep = place.topic.steps[stepIndex]

  const nextButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (answered) nextButton.current?.focus()
  }, [answered])

  return (
    <section className="question card" aria-labelledby="question-prompt">
      <div className="question__meta">
        <p className="step-count">
          Question {position + 1} of {total}
        </p>
        <span className="badge badge--soft">{place.topic.title}</span>
      </div>
      <h2 id="question-prompt" className="question__prompt">
        {question.prompt}
      </h2>

      <ul className="options">
        {question.options.map((option, i) => (
          <li key={option}>
            <button
              type="button"
              className="option"
              data-state={optionState(option, chosen, question.answer)}
              disabled={answered}
              onClick={() => onChoose(item, option)}
            >
              <span className="option__key" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="option__text">{option}</span>
              {answered && option === question.answer && <Icon name="circle-check" className="option__mark" />}
              {answered && option === chosen && !right && <Icon name="circle-x" className="option__mark" />}
            </button>
          </li>
        ))}
      </ul>

      <div role="status" className="feedback-slot">
        {answered && (
          <div className="feedback" data-right={right}>
            <p className="feedback__verdict">
              <Icon name={right ? 'circle-check' : 'circle-x'} />
              {right ? 'Correct' : 'Not quite'}
            </p>
            {!right && (
              <p className="feedback__answer">
                The answer is: <strong>{question.answer}</strong>
              </p>
            )}
            <p className="feedback__why">{question.explanation}</p>
            {teachingStep && (
              <Link className="feedback__revise" to={stepPath(place, stepIndex + 1)}>
                <Icon name="book" />
                Revise this Step: {teachingStep.heading}
              </Link>
            )}
          </div>
        )}
      </div>

      {answered && (
        <div className="question__controls">
          <button ref={nextButton} type="button" className="pop-button pop-button--primary" onClick={onNext}>
            {isLast ? 'See your score' : 'Next Question'}
            <Icon name="arrow-right" />
          </button>
        </div>
      )}
    </section>
  )
}

/** One mark per Question in the run: right, wrong, current or still to come. */
function RunTrack({ run }: { run: Run }) {
  return (
    <ol className="run-track" aria-hidden="true">
      {run.items.map((item, i) => {
        const chosen = run.chosen[item.question.id]
        const state =
          chosen !== undefined
            ? chosen === item.question.answer
              ? 'right'
              : 'wrong'
            : i === run.position
              ? 'current'
              : 'upcoming'
        return <li key={item.question.id} className="run-track__mark" data-state={state} />
      })}
    </ol>
  )
}

function optionState(option: string, chosen: string | undefined, answer: string) {
  if (chosen === undefined) return 'open'
  if (option === answer) return 'right'
  return option === chosen ? 'wrong' : 'locked'
}

/** Right answers among the bank's Questions, if any of them has a result yet. */
function previousScore(
  items: readonly BankItem[],
  resultOf: (questionId: string) => boolean | undefined,
) {
  const results = items.map((item) => resultOf(item.question.id))
  if (results.every((r) => r === undefined)) return null
  return { right: results.filter((r) => r === true).length, total: items.length }
}

interface ScoreProps {
  readonly run: Run
  readonly allItems: readonly BankItem[]
  /** Questions whose latest result is wrong. */
  readonly missed: readonly BankItem[]
  readonly onRestart: (items: readonly BankItem[]) => void
}

function Score({ run, allItems, missed, onRestart }: ScoreProps) {
  const right = run.items.filter((item) => run.chosen[item.question.id] === item.question.answer).length
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <section className="score card" aria-labelledby="score-heading">
      <h2 id="score-heading" ref={heading} tabIndex={-1}>
        Your score
      </h2>
      <p className="score__value">
        {right}/{run.items.length}
      </p>
      <div className="button-row">
        {missed.length > 0 && (
          <button
            type="button"
            className="pop-button pop-button--primary"
            onClick={() => onRestart(missed)}
          >
            <Icon name="target" />
            Retry missed ({missed.length})
          </button>
        )}
        <button type="button" className="pop-button" onClick={() => onRestart(allItems)}>
          <Icon name="rotate" />
          Retake all
        </button>
      </div>
      {missed.length === 0 && (
        <p className="score__note">Nothing missed: every latest answer is right.</p>
      )}
    </section>
  )
}
