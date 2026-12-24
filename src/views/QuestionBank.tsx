import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import type { BankItem } from '../catalogue/questionBanks'
import type { Topic } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Stage } from './Stage'
import { useQuestionBankRun, type CurrentQuestion, type MarkState, type QuestionBankRun } from './useQuestionBankRun'

interface QuestionBankProps {
  /** e.g. "Closures" or "Caching (Module)". */
  readonly title: string
  /** Where the bank sits, linking back up the catalogue. */
  readonly breadcrumb: ReactNode
  readonly items: readonly BankItem[]
  /** Shown under the bank: a Topic's Step strip. */
  readonly footer?: ReactNode
  /** Where to go once the run is over, e.g. the Module's next Topic. */
  readonly onward?: { readonly to: string; readonly label: string }
}

/**
 * A Question Bank page, after docs/Design. One Question at a time beside the
 * stage: answer it, and the Step that teaches it opens there, ready to play
 * with, set up for the Question when its scene allows. A tick per Question
 * along the top, a tile per Topic along the bottom, and the score at the end.
 * The run decides everything; this shows it.
 */
export function QuestionBank({ title, breadcrumb, items, footer, onward }: QuestionBankProps) {
  const run = useQuestionBankRun(items)
  const { question: current, previous, missed } = run
  const topics = topicsOf(items)

  return (
    <div className="page page--bank">
      <header className="page__header">
        <p className="breadcrumb">{breadcrumb}</p>
        <h1>{title}: Question Bank</h1>
        <p className="page__lede">
          {items.length} Questions. Answer one, then watch it happen in the Step that teaches it.
        </p>
      </header>

      {run.atStart && previous && (
        <div className="bank-banner">
          <p className="bank-banner__score">
            Previous score: {previous.right} of {previous.total}
          </p>
          {missed.length > 0 && (
            <button type="button" className="pop-button" onClick={run.retryMissed}>
              Retry missed ({missed.length})
            </button>
          )}
        </div>
      )}

      {current && current.total > 1 && <Ticks marks={run.marks} />}

      {current ? (
        <div className="bank-play">
          <QuestionCard key={current.key} question={current} onChoose={run.choose} onNext={run.next} />
          <BankStage question={current} />
        </div>
      ) : (
        <Score run={run} topics={topics} onward={onward} />
      )}

      {topics.length > 1 && <TopicTiles run={run} topics={topics} />}
      {footer}
    </div>
  )
}

/** The bank's Topics, in order, each with its place. */
function topicsOf(items: readonly BankItem[]) {
  const seen = new Map<Topic, BankItem['place']>()
  for (const item of items) if (!seen.has(item.place.topic)) seen.set(item.place.topic, item.place)
  return [...seen.values()]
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

  // A, B, C or D answers, as in the design, unless the learner is typing or using a scene's controls.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (answered || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, select, .scene')) return
    const k = 'abcd'.indexOf(event.key.toLowerCase())
    if (k >= 0 && k < question.options.length) onChoose(question.options[k])
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <section className="bank-question" aria-labelledby="question-prompt">
      <div className="bank-question__meta">
        <span>
          Question {current.position + 1} of {current.total}
        </span>
        <span>{place.topic.title}</span>
      </div>
      <h2 id="question-prompt" className="bank-question__prompt">
        {question.prompt}
      </h2>

      <ul className="options">
        {question.options.map((option, i) => {
          const state = current.optionState(option)
          return (
            <li key={option}>
              <button type="button" className="option" data-state={state} disabled={answered} onClick={() => onChoose(option)}>
                <span className="option__key" aria-hidden="true">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="option__text">{option}</span>
                <em className="option__mark" aria-hidden="true">
                  {state === 'right' ? 'Correct' : state === 'wrong' ? 'Your answer' : ''}
                </em>
              </button>
            </li>
          )
        })}
      </ul>

      <div role="status" className="feedback-slot">
        {answered && (
          <div className="feedback" data-right={verdict === 'right'}>
            <b className="feedback__verdict">{verdict === 'right' ? 'Correct' : 'Not quite'}</b>
            {verdict === 'wrong' && <span className="visually-hidden">The answer is: {question.answer}. </span>}
            {question.explanation}
          </div>
        )}
      </div>

      {answered && (
        <div className="bank-question__controls">
          {teachingStep && (
            <Link className="pop-button" to={stepPath(place, teachingStep.number)}>
              Open the lesson<span className="visually-hidden">: {teachingStep.heading}</span>
            </Link>
          )}
          <button ref={nextButton} type="button" className="pop-button pop-button--primary pop-button--next" onClick={onNext}>
            <span className="pop-button__kicker">{current.isLast ? 'Finish' : 'Next'}</span>{' '}
            <span className="pop-button__title">{current.isLast ? 'See your score' : `Question ${current.position + 2}`}</span>
          </button>
        </div>
      )}
    </section>
  )
}

/**
 * Beside the Question: a quiet "Answer first" until it is answered, then the
 * Step that teaches it, opened in the Question's situation where it has one.
 */
function BankStage({ question: current }: { question: CurrentQuestion }) {
  const { item, verdict } = current
  const { topic } = item.place
  const index = topic.steps.findIndex((step) => step.id === item.question.stepId)

  if (verdict === null || index === -1) {
    return (
      <div className="bank-stage bank-stage--waiting card">
        <svg viewBox="60 40 600 330" aria-hidden="true">
          <path
            className="bank-stage__ghost"
            d="M116.7 90.0L170.0 120.8L223.3 90.0L170.0 59.2ZM116.7 90.0L116.7 104.0L170.0 134.8L223.3 104.0L223.3 90.0M170.0 120.8L170.0 134.8 M252.3 164.8L299.6 192.1L346.8 164.8L299.6 137.5ZM252.3 164.8L252.3 178.8L299.6 206.1L346.8 178.8L346.8 164.8M299.6 192.1L299.6 206.1 M428.4 188.2L478.7 217.2L529.0 188.2L478.7 159.2ZM428.4 188.2L428.4 216.2L478.7 245.2L529.0 216.2L529.0 188.2M478.7 217.2L478.7 245.2 M371.2 221.2L421.5 250.2L471.8 221.2L421.5 192.2ZM371.2 221.2L371.2 249.2L421.5 278.2L471.8 249.2L471.8 221.2M421.5 250.2L421.5 278.2 M314.0 254.2L364.3 283.2L414.6 254.2L364.3 225.2ZM314.0 254.2L314.0 282.2L364.3 311.2L414.6 282.2L414.6 254.2M364.3 283.2L364.3 311.2 M486.3 264.0L551.1 301.4L615.8 264.0L551.1 226.6ZM486.3 264.0L486.3 324.0L551.1 361.4L615.8 324.0L615.8 264.0M551.1 301.4L551.1 361.4"
          />
        </svg>
        <p>
          <b>Answer first</b>
          The Step that teaches this Question opens here, ready to play with.
        </p>
      </div>
    )
  }
  return (
    <div className="bank-stage card">
      <Stage step={topic.steps[index]} index={index} total={topic.steps.length} setup={item.question.setup} tag={`q:${item.question.id}`} />
    </div>
  )
}

/** One tick per Question in the run: right in the accent, wrong in ink, the current one ringed. */
function Ticks({ marks }: { marks: readonly MarkState[] }) {
  return (
    <ol className="ticks" aria-hidden="true">
      {marks.map((state, i) => (
        <li key={i} className="ticks__mark" data-state={state} />
      ))}
    </ol>
  )
}

interface ScoreProps {
  readonly run: QuestionBankRun
  readonly topics: readonly BankItem['place'][]
  readonly onward?: QuestionBankProps['onward']
}

/** The end of a run: the score, a word on it, the weakest Topic, and the ways to go again. */
function Score({ run, topics, onward }: ScoreProps) {
  const { score, missed } = run
  const progress = useProgress()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const share = score.total ? score.right / score.total : 0
  const verdict = share === 1 ? 'Every one right' : share >= 0.8 ? 'Nearly there' : share >= 0.5 ? 'Good progress' : 'Worth another pass'
  // The Topic with the smallest share of right answers, by each Question's latest result.
  const weakest =
    topics.length > 1
      ? topics
          .map((place) => {
            const asked = run.items.filter((item) => item.place.topic === place.topic)
            const right = asked.filter((item) => progress.resultOf(item.question.id) === true).length
            return { place, right, total: asked.length }
          })
          .filter((t) => t.total > 0)
          .sort((a, b) => a.right / a.total - b.right / b.total)[0]
      : undefined

  return (
    <section className="bank-finish" aria-labelledby="score-heading">
      <h2 id="score-heading" ref={heading} tabIndex={-1} className="bank-finish__label">
        Your score
      </h2>
      <p className="bank-finish__score">
        {score.right}
        <small> of {score.total}</small>
      </p>
      <p className="bank-finish__verdict">{verdict}</p>
      {weakest && weakest.right < weakest.total && (
        <p className="bank-finish__note">
          Your weakest Topic is {weakest.place.topic.title}, with {weakest.right} of {weakest.total} right.
        </p>
      )}
      {missed.length === 0 && <p className="bank-finish__note">Nothing missed: every latest answer is right.</p>}
      <div className="button-row">
        {weakest && weakest.right < weakest.total && (
          <Link className="pop-button" to={stepPath(weakest.place, 1)}>
            Go back over {weakest.place.topic.title}
          </Link>
        )}
        {missed.length > 0 && (
          <button type="button" className="pop-button" onClick={run.retryMissed}>
            Retry missed ({missed.length})
          </button>
        )}
        <button type="button" className={onward ? 'pop-button' : 'pop-button pop-button--primary'} onClick={run.retakeAll}>
          Start again
        </button>
        {onward && (
          <Link className="pop-button pop-button--primary" to={onward.to}>
            {onward.label}
          </Link>
        )}
      </div>
    </section>
  )
}

/** A tile per Topic: how many of its Questions are right, and a jump to its next unanswered one. */
function TopicTiles({ run, topics }: ScoreProps) {
  const progress = useProgress()
  const current = run.question?.item.place.topic
  return (
    <nav className="bank-topics" aria-label="Jump to a Topic">
      <ol>
        {topics.map((place, i) => {
          const positions = run.items.flatMap((item, at) => (item.place.topic === place.topic ? [at] : []))
          if (positions.length === 0) return null
          const right = positions.filter((at) => progress.resultOf(run.items[at].question.id) === true).length
          const target = positions.find((at) => run.marks[at] === 'upcoming' || run.marks[at] === 'current') ?? positions[0]
          return (
            <li key={place.topic.id} className="bank-topics__item" data-state={place.topic === current ? 'current' : undefined}>
              <button type="button" onClick={() => run.goTo(target)}>
                <span className="bank-topics__title">
                  <i>{i + 1}</i>
                  {place.topic.title}
                </span>
                <strong>
                  {right} of {positions.length} right
                </strong>
                <span className="bank-topics__bar" aria-hidden="true">
                  <span style={{ width: `${(right / positions.length) * 100}%` }} />
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
