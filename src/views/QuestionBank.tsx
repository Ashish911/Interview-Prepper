import { useEffect, useRef, type ReactNode } from 'react'
import type { BankItem } from '../catalogue/questionBanks'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import {
  useQuestionBankRun,
  type CurrentQuestion,
  type MarkState,
  type BankScore,
} from './useQuestionBankRun'

interface QuestionBankProps {
  /** e.g. "Closures" or "Caching (Module)". */
  readonly title: string
  /** Where the bank sits, linking back up the catalogue. */
  readonly breadcrumb: ReactNode
  readonly items: readonly BankItem[]
  /** Shown under the bank: a Topic's Step strip, with the bank as its last stop. */
  readonly footer?: ReactNode
}

/**
 * A Question Bank page. The run decides everything; this shows it: answering
 * locks the Question, reveals whether it was right, why, and where it is taught.
 */
export function QuestionBank({ title, breadcrumb, items, footer }: QuestionBankProps) {
  const run = useQuestionBankRun(items)
  const { question: current, previous, missed } = run

  return (
    <div className="page page--bank">
      <header className="page__header">
        <p className="breadcrumb">{breadcrumb}</p>
        <h1>{title}: Question Bank</h1>
        <p className="page__lede">
          {items.length} multiple-choice Questions. Each one links back to the Step that teaches it.
        </p>
      </header>

      {run.atStart && previous && (
        <div className="bank-banner card">
          <p className="bank-banner__score">
            <Icon name="target" />
            Previous score: {previous.right}/{previous.total}
          </p>
          {missed.length > 0 && (
            <button type="button" className="pop-button" onClick={run.retryMissed}>
              <Icon name="rotate" />
              Retry missed ({missed.length})
            </button>
          )}
        </div>
      )}

      {current && current.total > 1 && <RunTrack marks={run.marks} />}

      {current ? (
        <QuestionCard key={current.key} question={current} onChoose={run.choose} onNext={run.next} />
      ) : (
        <Score
          score={run.score}
          missedCount={missed.length}
          onRetryMissed={run.retryMissed}
          onRetakeAll={run.retakeAll}
        />
      )}
      {footer}
    </div>
  )
}

interface QuestionCardProps {
  readonly question: CurrentQuestion
  readonly onChoose: (option: string) => void
  readonly onNext: () => void
}

function QuestionCard({ question: current, onChoose, onNext }: QuestionCardProps) {
  const { item, verdict, teachingStep } = current
  const { question, place } = item
  const answered = verdict !== null

  const nextButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (answered) nextButton.current?.focus()
  }, [answered])

  return (
    <section className="question card" aria-labelledby="question-prompt">
      <div className="question__meta">
        <p className="step-count">
          Question {current.position + 1} of {current.total}
        </p>
        <span className="badge badge--soft">{place.topic.title}</span>
      </div>
      <h2 id="question-prompt" className="question__prompt">
        {question.prompt}
      </h2>

      <ul className="options">
        {question.options.map((option, i) => {
          const state = current.optionState(option)
          return (
            <li key={option}>
              <button
                type="button"
                className="option"
                data-state={state}
                disabled={answered}
                onClick={() => onChoose(option)}
              >
                <span className="option__key" aria-hidden="true">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="option__text">{option}</span>
                {state === 'right' && <Icon name="circle-check" className="option__mark" />}
                {state === 'wrong' && <Icon name="circle-x" className="option__mark" />}
              </button>
            </li>
          )
        })}
      </ul>

      <div role="status" className="feedback-slot">
        {answered && (
          <div className="feedback" data-right={verdict === 'right'}>
            <p className="feedback__verdict">
              <Icon name={verdict === 'right' ? 'circle-check' : 'circle-x'} />
              {verdict === 'right' ? 'Correct' : 'Not quite'}
            </p>
            {verdict === 'wrong' && (
              <p className="feedback__answer">
                The answer is: <strong>{question.answer}</strong>
              </p>
            )}
            <p className="feedback__why">{question.explanation}</p>
            {teachingStep && (
              <Link className="feedback__revise" to={stepPath(place, teachingStep.number)}>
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
            {current.isLast ? 'See your score' : 'Next Question'}
            <Icon name="arrow-right" />
          </button>
        </div>
      )}
    </section>
  )
}

/** One mark per Question in the run: right, wrong, current or still to come. */
function RunTrack({ marks }: { marks: readonly MarkState[] }) {
  return (
    <ol className="run-track" aria-hidden="true">
      {marks.map((state, i) => (
        <li key={i} className="run-track__mark" data-state={state} />
      ))}
    </ol>
  )
}

interface ScoreProps {
  readonly score: BankScore
  /** How many of the bank's Questions have a wrong latest result. */
  readonly missedCount: number
  readonly onRetryMissed: () => void
  readonly onRetakeAll: () => void
}

function Score({ score, missedCount, onRetryMissed, onRetakeAll }: ScoreProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <section className="score card" aria-labelledby="score-heading">
      <h2 id="score-heading" ref={heading} tabIndex={-1}>
        Your score
      </h2>
      <p className="score__value">
        {score.right}/{score.total}
      </p>
      <div className="button-row">
        {missedCount > 0 && (
          <button type="button" className="pop-button pop-button--primary" onClick={onRetryMissed}>
            <Icon name="target" />
            Retry missed ({missedCount})
          </button>
        )}
        <button type="button" className="pop-button" onClick={onRetakeAll}>
          <Icon name="rotate" />
          Retake all
        </button>
      </div>
      {missedCount === 0 && <p className="score__note">Nothing missed: every latest answer is right.</p>}
    </section>
  )
}
