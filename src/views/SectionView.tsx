import { sectionPlaces } from '../catalogue/places'
import type { Module, Section, TechnicalSection } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { modulePath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleSkyline } from './ModuleSkyline'
import { TopicCard } from './TopicCard'

/**
 * A technical Section opens on its Modules, one card each, so a learner picks
 * a Module before its Topics; Behavioural has no Modules, so lists its Topics.
 */
export function SectionView({ section }: { section: Section }) {
  return (
    <div className="page">
      <header className="page__header">
        <p className="eyebrow">Section</p>
        <h1>{section.title}</h1>
        <p className="page__lede">{section.description}</p>
      </header>

      {section.kind === 'technical' ? (
        <nav aria-label="Modules" className="module-grid">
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

  return (
    <Link to={modulePath(section, module)} className="module-card" data-complete={done === total}>
      <ModuleSkyline module={module} id={module.id} />
      <span className="module-card__index" aria-hidden="true">
        {String(number).padStart(2, '0')}
      </span>
      <h2 className="module-card__title">{module.title}</h2>
      <p className="module-card__summary">{module.summary}</p>
      <span className="module-card__progress">
        <span className="module-card__status">
          {done === total && <Icon name="circle-check" />}
          {done} of {total} Topics completed
        </span>
        <Meter value={done} total={total} />
      </span>
      <span className="module-card__meta">
        <span className="badge badge--soft">
          {total} {total === 1 ? 'Topic' : 'Topics'}
        </span>
        <span className="badge badge--soft">{steps} Steps</span>
      </span>
      <span className="section-card__go" aria-hidden="true">
        <Icon name="arrow-right" />
      </span>
    </Link>
  )
}
