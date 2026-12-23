import { useState } from 'react'
import { isInterviews, modulePlaces } from '../catalogue/places'
import { hasQuestions } from '../catalogue/questionBanks'
import type { Module, TechnicalSection } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { moduleBankPath, modulePath, sectionPath, stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleBankLink } from './ModuleBankLink'
import { ModuleSkyline } from './ModuleSkyline'
import { TopicCard } from './TopicCard'

/**
 * A Module's own page, after docs/Design: a hero with its progress, the way
 * in, and a map of the system it covers (or its skyline), then a card per
 * Topic, its Question Bank, and the Modules either side. Pointing at a Topic's
 * card lights its part of the map.
 */
export function ModuleView({ section, module }: { section: TechnicalSection; module: Module }) {
  const progress = useProgress()
  const { done, total } = progress.completed(module)
  const [active, setActive] = useState(0)
  // Reset asks twice: the first press arms it, the second clears everything.
  const [armed, setArmed] = useState(false)
  const at = section.modules.indexOf(module)
  const previous = section.modules[at - 1]
  const next = section.modules[at + 1]
  const places = modulePlaces(section, module)

  // The way in: the first unfinished Topic, or the Question Bank once every Topic is done.
  const unfinished = places.find((place) => !progress.topic(place.topic).complete)
  const started = places.some((place) => progress.topic(place.topic).reached > 0)
  const questions = module.topics.flatMap((topic) => topic.questions)
  const answered = questions.filter((question) => progress.resultOf(question.id) !== undefined).length
  const Map = module.map
  const Scene = module.scene
  // The Design Interviews that use this Module, and their Module.
  const interviews = section.modules.find((m) => m.topics.some((t) => module.usedIn?.includes(t.id)))
  const usedIn = interviews ? interviews.topics.filter((t) => module.usedIn?.includes(t.id)) : []
  // The Design Interviews count in interviews, in smaller cards.
  const worked = isInterviews(section, module)
  const unit = worked ? 'interviews' : 'Topics'
  const go = unfinished
    ? { to: stepPath(unfinished, progress.topic(unfinished.topic).continueAt ?? 1), text: `${started ? 'Continue with' : 'Start with'} ${unfinished.topic.title}` }
    : { to: moduleBankPath(section, module), text: 'Go to the Question Bank' }


  return (
    <div className="page page--module">
      <section className={Scene && !Map ? 'module-hero module-hero--scene' : 'module-hero'} aria-labelledby="module-title">
        <div className="module-hero__text">
          <p className="breadcrumb">
            <Link to={sectionPath(section)}>{section.title}</Link> / Module {String(at + 1).padStart(2, '0')}
          </p>
          <h1 id="module-title" className="module-hero__title">
            {module.title}
          </h1>
          <p className="module-hero__lede">{module.summary}</p>
          <div className="module-hero__progress">
            <span>
              {done} of {total} {unit} completed
            </span>
            {(started || answered > 0) && (
              <button
                type="button"
                className="module-hero__reset"
                onClick={() => {
                  if (!armed) return setArmed(true)
                  progress.reset()
                  setArmed(false)
                }}
              >
                {armed ? 'Press again to clear it' : 'Reset progress'}
              </button>
            )}
            <Meter value={done} total={total} />
          </div>
          <Link className="pop-button pop-button--primary module-hero__go" to={go.to}>
            {go.text}
          </Link>
        </div>
        <div className="module-hero__art">
          {Map ? (
            <Map active={active} onActive={setActive} />
          ) : Scene ? (
            <Scene />
          ) : (
            <ModuleSkyline module={module} id={`page-${module.id}`} />
          )}
        </div>
      </section>

      <section aria-label="Topics" className={worked ? 'topic-grid topic-grid--compact' : 'topic-grid'}>
        {places.map((place, i) => (
          <TopicCard
            key={place.topic.id}
            place={place}
            number={i + 1}
            lit={Boolean(Map) && active === i + 1}
            onPoint={Map ? (on) => setActive(on ? i + 1 : 0) : undefined}
          />
        ))}
        {hasQuestions(module) && (
          <article className="topic-card topic-card--bank" aria-labelledby="module-bank-title">
            <div className="topic-card__text">
              <h2 id="module-bank-title" className="topic-card__title">
                Module Question Bank
              </h2>
              <p className="topic-card__summary">{worked ? `Questions from all ${places.length} interviews.` : `Interview Questions across all ${places.length} Topics.`}</p>
              <div className="topic-card__foot">
                <ModuleBankLink section={section} module={module} className="topic-card__action" label="Open the Questions" />
                <span className="topic-card__status">
                  {answered ? `${answered} of ${questions.length} answered` : `${questions.length} Questions, not started`}
                </span>
              </div>
            </div>
            <svg className="topic-card__art" viewBox="0 0 200 170" aria-hidden="true">
              <path className="bank-art__line" d="M34 44h20v20H34zM34 78h20v20H34zM34 112h20v20H34z" />
              <path className="bank-art__tick" d="M38 54l5 5l9 -11" />
              <path className="bank-art__line" d="M72 54H168M72 88H150M72 122H160" />
            </svg>
          </article>
        )}
      </section>

      {interviews && usedIn.length > 0 && (
        <section className="used-in" aria-labelledby="used-in-title">
          <h2 id="used-in-title">You will use this in</h2>
          <div className="used-in__list">
            {usedIn.map((topic) => (
              <span key={topic.id}>{topic.title}</span>
            ))}
            <Link to={modulePath(section, interviews)}>Open the interviews</Link>
          </div>
        </section>
      )}

      {(previous || next) && (
        <nav className="module-pager" aria-label="Other Modules">
          {previous && (
            <Link className="module-pager__link" to={modulePath(section, previous)}>
              <Icon name="arrow-left" />
              <span className="truncate">{previous.title}</span>
            </Link>
          )}
          {next && (
            <Link className="module-pager__link module-pager__next" to={modulePath(section, next)}>
              <span className="truncate">Next: {next.title}</span>
              <Icon name="arrow-right" />
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
