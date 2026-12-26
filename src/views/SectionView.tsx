import { useState } from 'react'
import { isInterviews, sectionPlaces } from '../catalogue/places'
import type { Module, Section, TechnicalSection } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { modulePath } from '../routing/paths'
import { Link } from '../routing/Link'
import { ModuleSkyline } from './ModuleSkyline'
import { TopicCard } from './TopicCard'

/**
 * A technical Section opens on its Modules, one card each, so a learner picks
 * a Module before its Topics; Behavioural has no Modules, so lists its Topics.
 * After docs/Design's home page: the Section's name, what it covers, a way to
 * clear all progress once there is some, and a card per Module with its scene.
 */
export function SectionView({ section }: { section: Section }) {
  const progress = useProgress()
  // Reset asks twice: the first press arms it, the second clears everything.
  const [armed, setArmed] = useState(false)
  const started =
    section.kind === 'technical' &&
    section.modules.some((module) => module.topics.some((topic) => progress.topic(topic).reached > 0 || topic.questions.some((q) => progress.resultOf(q.id) !== undefined)))

  return (
    <div className="page">
      <header className="page__header section-head">
        <h1>{section.title}</h1>
        <p className="page__lede">{section.description}</p>
        {started && (
          <button
            type="button"
            className="section-head__reset"
            onClick={() => {
              if (!armed) return setArmed(true)
              progress.reset()
              setArmed(false)
            }}
          >
            {armed ? 'Press again to clear all progress' : 'Reset all progress'}
          </button>
        )}
      </header>

      {section.kind === 'technical' ? (
        // A Section with few Modules (Tech Stack) gets wider cards, three to a row (docs/Design).
        <nav aria-label="Modules" className={section.modules.length < 12 ? 'module-grid module-grid--wide' : 'module-grid'}>
          {section.modules.map((module, i) => (
            <ModuleCard key={module.id} section={section} module={module} number={i + 1} />
          ))}
        </nav>
      ) : (
        <div className="topic-grid">
          {sectionPlaces(section).map((place) => (
            <TopicCard key={place.topic.id} place={place} />
          ))}
        </div>
      )}
    </div>
  )
}

interface ModuleCardProps {
  readonly section: TechnicalSection
  readonly module: Module
  readonly number: number
}

function ModuleCard({ section, module, number }: ModuleCardProps) {
  const { done, total } = useProgress().completed(module)
  const steps = module.topics.reduce((sum, topic) => sum + topic.steps.length, 0)
  const Scene = module.scene
  const unit = isInterviews(section, module) ? 'interviews' : total === 1 ? 'Topic' : 'Topics'

  return (
    <Link to={modulePath(section, module)} className="module-card" data-complete={done === total}>
      {Scene ? (
        <span className="module-card__scene" aria-hidden="true">
          <Scene mini still />
        </span>
      ) : (
        <ModuleSkyline module={module} id={module.id} />
      )}
      <h2 className="module-card__title">
        <i aria-hidden="true">{String(number).padStart(2, '0')}</i>
        {module.title}
      </h2>
      <p className="module-card__summary">{module.summary}</p>
      <span className="module-card__status">
        {done ? `${done} of ${total} ${unit} done` : `${total} ${unit}, ${steps} Steps`}
      </span>
    </Link>
  )
}
