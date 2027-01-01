import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { hasTopicBank } from '../catalogue/places'
import type { Step, Story, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { navigate } from '../routing/hashRoute'
import { afterTopic } from '../routing/onward'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Breadcrumb } from './Breadcrumb'
import { Callout } from './Callout'
import { ErrorBoundary } from './ErrorBoundary'
import { Meter } from './Meter'
import { RichText } from './RichText'
import { Stage } from './Stage'
import { StoryList } from './StoryList'
import { TopicStrip } from './TopicStrip'
import { useWindowKeys } from './useWindowKeys'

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
  // Stories under the player make the page longer than a screen, so only fit it without them.
  const fits = !(stories.length > 0 && !storiesOnStage)
  const onward = isLast ? afterTopic(place) : undefined

  // A Step with a playable scene opens on it, unless its illustration is code
  // (docs/Design): "Diagram" or "Code" swaps in its illustration, per Step.
  const [diagrams, setDiagrams] = useState<Readonly<Record<string, boolean>>>({})
  const isCode = step.illustration?.kind === 'code'
  const diagram = diagrams[step.id] ?? isCode
  const TryIt = !diagram ? step.tryIt : undefined

  const goTo = (target: number) => navigate(stepPath(place, target + 1))

  // Record a Step only when the learner arrives on it, not on every progress change.
  const { recordStepReached } = useProgress()
  const onArrive = useEffectEvent(() => recordStepReached(topic, index))
  useEffect(() => onArrive(), [topic, index])

  // Each Step's text starts at its top, however far the last one was scrolled.
  const copyArea = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollTo, and an
    // effect may only return a clean-up function.
    copyArea.current?.scrollTo?.({ top: 0 })
  }, [index])

  // → past the last Step opens only the Topic's own Question Bank, as the strip's last stop.
  useWindowKeys((event) => {
    if (event.key === 'ArrowRight' && !isLast) goTo(index + 1)
    else if (event.key === 'ArrowRight' && hasTopicBank(place)) navigate(topicBankPath(place))
    if (event.key === 'ArrowLeft' && !isFirst) goTo(index - 1)
  })

  return (
    <article className={fits ? 'player player--fit' : 'player'}>
      <header className="player__header">
        <Breadcrumb section={section} module={module} />
        <h1 className="player__title">{topic.title}</h1>
      </header>

      <div className="player__body">
        {/* A Behavioural Step with no illustration gives the stage to its Stories. */}
        {storiesOnStage ? (
          <div className="player__stage player__stage--stories">
            <StoryList stories={stories} />
          </div>
        ) : (
          <div className="player__stage card">
            {/* As in docs/Design, the stage changes the moment the Step does: a
                scene shared by several Steps stays put and eases itself from one
                Step's settings to the next; anything else is simply replaced. */}
            <div key={TryIt ? `try:${visualKey(TryIt)}` : illustrationKey(step)} className="player__stage-inner">
              <ErrorBoundary resetKey={step.id} fallback={<PictureFailed />}>
                {TryIt ? (
                  <div className="stage stage--visual">
                    <TryIt step={step} index={index} total={steps.length} />
                  </div>
                ) : (
                  <Stage step={step} index={index} total={steps.length} />
                )}
              </ErrorBoundary>
            </div>
          </div>
        )}
        <section className="player__panel card" aria-labelledby="step-heading">
          <div className="step-progress">
            <div className="step-progress__row">
              <p className="step-count">
                Step {index + 1} of {steps.length}
              </p>
              {step.tryIt && (
                <span className="view-switch" role="group" aria-label="What to show">
                  <button type="button" aria-pressed={!diagram} onClick={() => setDiagrams({ ...diagrams, [step.id]: false })}>
                    Try it
                  </button>
                  <button type="button" aria-pressed={diagram} onClick={() => setDiagrams({ ...diagrams, [step.id]: true })}>
                    {isCode ? 'Code' : 'Diagram'}
                  </button>
                </span>
              )}
            </div>
            <Meter value={index + 1} total={steps.length} />
          </div>
          {/* A fixed window: long text scrolls inside it rather than resizing the panel. */}
          <div className="player__scroll" ref={copyArea} role="group" tabIndex={0} aria-label="Step text">
            {/* The new Step's text replaces the last one at once, as in docs/Design. */}
            <div key={step.id} className="player__copy">
              <h2 id="step-heading" className="step-heading">
                {step.heading}
              </h2>
              <div className="prose">
                {paragraphs(step.explanation).map((text, i) =>
                  isList(text) ? (
                    <ol key={i}>
                      {text.split('\n').map((item, j) => (
                        <li key={j}>
                          <RichText text={item.replace(/^\d+\.\s*/, '')} />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p key={i}>
                      <RichText text={text} />
                    </p>
                  ),
                )}
              </div>
              {step.callout && <Callout callout={step.callout} />}
            </div>
          </div>

          <div className="player__controls">
            <button
              type="button"
              className="pop-button"
              disabled={isFirst}
              onClick={() => goTo(index - 1)}
            >
              Back
            </button>
            {!isLast && (
              <button
                type="button"
                className="pop-button pop-button--primary pop-button--next"
                aria-label={`Next: ${next.heading}`}
                onClick={() => goTo(index + 1)}
              >
                <span className="pop-button__kicker">Next step</span>
                <span className="pop-button__title">{next.heading}</span>
              </button>
            )}
            {onward && (
              <Link className="pop-button pop-button--primary pop-button--next" to={onward.to}>
                <span className="pop-button__kicker">{onward.kicker}</span>
                <span className="pop-button__title">{onward.label}</span>
              </Link>
            )}
          </div>
        </section>
      </div>

      {stories.length > 0 && !storiesOnStage && <StoryList stories={stories} />}

      <TopicStrip place={place} current={index} />
    </article>
  )
}

const visualIds = new WeakMap<object, number>()
let nextVisualId = 1

/**
 * What the stage shows, as a key: the same for every Step that shares a
 * visual, so it stays mounted and animates between its frames.
 */
function illustrationKey(step: Step) {
  const { illustration } = step
  if (illustration?.kind !== 'visual') return `step:${step.id}`
  return `visual:${visualKey(illustration.visual)}`
}

/** One number per visual, the same for every Step it draws. */
function visualKey(visual: object) {
  if (!visualIds.has(visual)) visualIds.set(visual, nextVisualId++)
  return visualIds.get(visual)
}

/** In place of a Step's picture that threw: the Step's text still teaches it. */
function PictureFailed() {
  return (
    <div className="stage stage--empty">
      <p>This picture failed to draw.</p>
    </div>
  )
}

/** A paragraph whose every line starts "1. ", "2. " and so on is a numbered list. */
function isList(text: string) {
  return text.split('\n').every((line) => /^\d+\.\s/.test(line))
}

/** Explanations separate paragraphs with a blank line. */
function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}
