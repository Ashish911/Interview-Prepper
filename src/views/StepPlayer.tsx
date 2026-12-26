import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { hasTopicBank, nextTopic as nextTopicOf } from '../catalogue/places'
import { hasQuestions } from '../catalogue/questionBanks'
import type { Step, Story, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { navigate } from '../routing/hashRoute'
import { moduleBankPath, modulePath, sectionPath, stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Callout } from './Callout'
import { Meter } from './Meter'
import { enter, leave } from './motion'
import { RichText } from './RichText'
import { Stage } from './Stage'
import { StoryList } from './StoryList'
import { TopicStrip } from './TopicStrip'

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
  // After the last Step comes the Module's next Topic, and after its last Topic, the Module's Question Bank.
  const nextTopic = nextTopicOf(place)
  const hasModuleBank = module !== null && hasQuestions(module)
  // In a Module with Topic banks, the last Step leads to this Topic's own Question Bank instead.
  const topicBank = hasTopicBank(place)

  // A Step with a playable scene opens on it, unless its illustration is code
  // (docs/Design): "Diagram" or "Code" swaps in its illustration, per Step.
  const [diagrams, setDiagrams] = useState<Readonly<Record<string, boolean>>>({})
  const isCode = step.illustration?.kind === 'code'
  const diagram = diagrams[step.id] ?? isCode
  const TryIt = !diagram ? step.tryIt : undefined

  const goTo = (target: number) => navigate(stepPath(place, target + 1))

  // Which way the learner last moved, so the new Step slides in from that side.
  const [moved, setMoved] = useState({ index, direction: 1 })
  if (moved.index !== index) setMoved({ index, direction: index > moved.index ? 1 : -1 })
  // With reduced motion the copy only crossfades, never shifting sideways.
  const reduced = useReducedMotion()
  const direction = reduced ? 0 : moved.direction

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

  // Bound once; always sees the current Step.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (isTyping(event.target)) return
    if (event.key === 'ArrowRight' && index < steps.length - 1) goTo(index + 1)
    else if (event.key === 'ArrowRight' && topicBank) navigate(topicBankPath(place))
    if (event.key === 'ArrowLeft' && index > 0) goTo(index - 1)
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <article className={fits ? 'player player--fit' : 'player'}>
      <header className="player__header">
        <p className="breadcrumb">
          <Link to={sectionPath(section)}>{section.title}</Link>
          {module && section.kind === 'technical' && (
            <>
              {' / '}
              <Link to={modulePath(section, module)}>{module.title}</Link>
            </>
          )}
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
            {/* A visual shared by several Steps stays put and animates itself;
                anything else crossfades. Not initial={false}: Motion would pass it
                down, and arrows drawn into a visual later would skip drawing. */}
            <AnimatePresence mode="wait">
              <motion.div
                key={TryIt ? `try:${visualKey(TryIt)}` : illustrationKey(step)}
                className="player__stage-inner"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1, transition: enter }}
                exit={{ opacity: 0, transition: leave }}
              >
                {TryIt ? (
                  <div className="stage stage--visual">
                    <TryIt step={step} index={index} total={steps.length} />
                  </div>
                ) : (
                  <Stage step={step} index={index} total={steps.length} />
                )}
              </motion.div>
            </AnimatePresence>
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
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={step.id}
                className="player__copy"
                custom={direction}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <motion.h2 id="step-heading" className="step-heading" variants={rise}>
                  {step.heading}
                </motion.h2>
                <div className="prose">
                  {paragraphs(step.explanation).map((text, i) =>
                    isList(text) ? (
                      <motion.ol key={i} variants={rise}>
                        {text.split('\n').map((item, j) => (
                          <li key={j}>
                            <RichText text={item.replace(/^\d+\.\s*/, '')} />
                          </li>
                        ))}
                      </motion.ol>
                    ) : (
                      <motion.p key={i} variants={rise}>
                        <RichText text={text} />
                      </motion.p>
                    ),
                  )}
                </div>
                {step.callout && (
                  <motion.div variants={rise}>
                    <Callout callout={step.callout} />
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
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
            {isLast && module && topicBank && (
              <Link className="pop-button pop-button--primary pop-button--next" to={topicBankPath(place)}>
                <span className="pop-button__kicker">Finished</span>
                <span className="pop-button__title">Start the Question Bank</span>
              </Link>
            )}
            {isLast && module && !topicBank && nextTopic && (
              <Link className="pop-button pop-button--primary pop-button--next" to={stepPath({ section, module, topic: nextTopic }, 1)}>
                <span className="pop-button__kicker">Next topic</span>
                <span className="pop-button__title">{nextTopic.title}</span>
              </Link>
            )}
            {isLast && module && !topicBank && !nextTopic && hasModuleBank && (
              <Link className="pop-button pop-button--primary pop-button--next" to={moduleBankPath(section, module)}>
                <span className="pop-button__kicker">Finished</span>
                <span className="pop-button__title">Start the Question Bank</span>
              </Link>
            )}
            {isLast && topic.kind === 'behavioural' && (
              <Link className="pop-button pop-button--primary pop-button--next" to={sectionPath(section)}>
                <span className="pop-button__kicker">Finished</span>
                <span className="pop-button__title">Back to {section.title}</span>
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

/** Forward slides in from the right and leaves left; back does the opposite. */
const slide: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: 28 * direction }),
  center: { opacity: 1, x: 0, transition: { ...enter, staggerChildren: 0.04 } },
  exit: (direction: number) => ({ opacity: 0, x: -18 * direction, transition: leave }),
}

/** The heading, paragraphs and callout settle in one after another. */
const rise: Variants = {
  enter: { opacity: 0, y: 6 },
  center: { opacity: 1, y: 0, transition: enter },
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

/** A paragraph whose every line starts "1. ", "2. " and so on is a numbered list. */
function isList(text: string) {
  return text.split('\n').every((line) => /^\d+\.\s/.test(line))
}

/** Explanations separate paragraphs with a blank line. */
function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
