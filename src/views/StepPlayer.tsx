import { useEffect, useEffectEvent, useRef } from 'react'
import type { Story, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { navigate } from '../routing/hashRoute'
import { sectionPath, stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Callout } from './Callout'
import { Icon } from './Icon'
import { RichText } from './RichText'
import { Stage } from './Stage'
import { StoryList } from './StoryList'

interface StepPlayerProps {
  readonly place: TopicPlace
  /** 0-based index of the current Step. */
  readonly index: number
  /** The Stories a Behavioural Topic points to; empty for technical Topics. */
  readonly stories: readonly Story[]
}

/** Renders any Topic's Steps from the catalogue; nothing here is per-Topic. */
export function StepPlayer({ place, index, stories }: StepPlayerProps) {
  const { section, module, topic } = place
  const steps = topic.steps
  const step = steps[index]
  const isFirst = index === 0
  const isLast = index === steps.length - 1
  const next = steps[index + 1]
  const storiesOnStage = stories.length > 0 && !step.illustration

  const goTo = (target: number) => navigate(stepPath(place, target + 1))

  // Record a Step only when the learner arrives on it, not on every progress change.
  const { recordStepReached } = useProgress()
  const onArrive = useEffectEvent(() => recordStepReached(topic, index))
  useEffect(() => onArrive(), [topic, index])

  // Keep the current Step centred in the Step strip, scrolling only the strip
  // (never the page, which scrollIntoView would also do).
  const strip = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const list = strip.current
    const stop = list?.querySelector<HTMLElement>('[aria-current="step"]')?.parentElement
    if (!list || !stop) return
    list.scrollTo?.({ left: stop.offsetLeft - (list.clientWidth - stop.clientWidth) / 2, behavior: 'smooth' })
  }, [index])

  // Bound once; always sees the current Step.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (isTyping(event.target)) return
    if (event.key === 'ArrowRight' && index < steps.length - 1) goTo(index + 1)
    if (event.key === 'ArrowLeft' && index > 0) goTo(index - 1)
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <article className="player">
      <header className="player__header">
        <p className="breadcrumb">
          {section.title}
          {module && <> / {module.title}</>}
        </p>
        <h1 className="player__title">{topic.title}</h1>
        <p className="player__summary">{topic.summary}</p>
      </header>

      <div className="player__body">
        {/* A Behavioural Step with no illustration gives the stage to its Stories. */}
        {storiesOnStage ? (
          <div className="player__stage player__stage--stories">
            <StoryList stories={stories} />
          </div>
        ) : (
          <div className="player__stage card">
            <Stage step={step} index={index} total={steps.length} />
          </div>
        )}
        <section className="player__panel card" aria-labelledby="step-heading">
          <div className="step-progress">
            <p className="step-count">
              Step {index + 1} of {steps.length}
            </p>
            <div className="meter" aria-hidden="true">
              <span className="meter__fill" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
          <h2 id="step-heading" className="step-heading">
            {step.heading}
          </h2>
          <div className="prose">
            {paragraphs(step.explanation).map((text, i) => (
              <p key={i}>
                <RichText text={text} />
              </p>
            ))}
          </div>
          {step.callout && <Callout callout={step.callout} />}

          <div className="player__controls">
            <button
              type="button"
              className="pop-button"
              disabled={isFirst}
              onClick={() => goTo(index - 1)}
            >
              <Icon name="arrow-left" />
              Back
            </button>
            {!isLast && (
              <button
                type="button"
                className="pop-button pop-button--primary pop-button--grow"
                onClick={() => goTo(index + 1)}
              >
                <span className="truncate">Next: {next.heading}</span>
                <Icon name="arrow-right" />
              </button>
            )}
            {isLast && topic.kind === 'technical' && (
              <Link className="pop-button pop-button--primary pop-button--grow" to={topicBankPath(place)}>
                <Icon name="list-checks" />
                <span className="truncate">Start the Question Bank</span>
              </Link>
            )}
            {isLast && topic.kind === 'behavioural' && (
              <Link className="pop-button pop-button--primary pop-button--grow" to={sectionPath(section)}>
                <span className="truncate">Back to {section.title}</span>
                <Icon name="arrow-right" />
              </Link>
            )}
          </div>
          <p className="key-hint" aria-hidden="true">
            <kbd>←</kbd> <kbd>→</kbd> to move between Steps
          </p>
        </section>
      </div>

      {stories.length > 0 && !storiesOnStage && <StoryList stories={stories} />}

      <nav className="step-strip card" aria-label="Steps">
        <p className="step-strip__label">In this Topic</p>
        <ol className="step-strip__list" ref={strip}>
          {steps.map((s, i) => (
            <li key={s.id} className="step-strip__item" data-state={stepState(i, index)}>
              <Link to={stepPath(place, i + 1)} aria-current={i === index ? 'step' : undefined}>
                <span className="step-strip__number">{i + 1}</span>
                <span className="step-strip__title">{s.heading}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </article>
  )
}

function stepState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}

/** Explanations separate paragraphs with a blank line. */
function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
