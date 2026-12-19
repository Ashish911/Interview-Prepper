import { modulePlaces } from '../catalogue/places'
import type { Module, TechnicalSection } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { modulePath, sectionPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleBankLink } from './ModuleBankLink'
import { ModuleSkyline } from './ModuleSkyline'
import { TopicCard } from './TopicCard'

/** A Module's own page: its Topics in study order, its bank, and the Modules either side. */
export function ModuleView({ section, module }: { section: TechnicalSection; module: Module }) {
  const { done, total } = useProgress().completed(module)
  const at = section.modules.indexOf(module)
  const previous = section.modules[at - 1]
  const next = section.modules[at + 1]

  return (
    <div className="page">
      <header className="module-page__header">
        <div className="page__header">
          <p className="breadcrumb">
            <Link to={sectionPath(section)}>{section.title}</Link> / Module {String(at + 1).padStart(2, '0')}
          </p>
          <h1>{module.title}</h1>
          <p className="page__lede">{module.summary}</p>
          <div className="module-page__progress">
            <span className="module-card__status">
              {done} of {total} Topics completed
            </span>
            <Meter value={done} total={total} />
          </div>
          <div className="button-row">
            <ModuleBankLink section={section} module={module} className="pop-button pop-button--small" />
          </div>
        </div>
        <div className="module-page__art">
          <ModuleSkyline module={module} id={`page-${module.id}`} />
        </div>
      </header>

      <section aria-label="Topics" className="topic-grid">
        {modulePlaces(section, module).map((place, i) => (
          <TopicCard key={place.topic.id} place={place} number={i + 1} />
        ))}
      </section>

      {(previous || next) && (
        <nav className="module-pager" aria-label="Other Modules">
          {previous && (
            <Link className="pop-button" to={modulePath(section, previous)}>
              <Icon name="arrow-left" />
              <span className="truncate">{previous.title}</span>
            </Link>
          )}
          {next && (
            <Link className="pop-button pop-button--primary module-pager__next" to={modulePath(section, next)}>
              <span className="truncate">Next: {next.title}</span>
              <Icon name="arrow-right" />
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
