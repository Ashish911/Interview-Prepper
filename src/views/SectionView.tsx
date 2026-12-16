import { useId } from 'react'
import type { Section, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { ModuleBankLink } from './ModuleBankLink'

export function SectionView({ section }: { section: Section }) {
  return (
    <div className="page">
      <header className="page__header">
        <p className="eyebrow">Section</p>
        <h1>{section.title}</h1>
        <p className="page__lede">{section.description}</p>
      </header>

      {section.kind === 'technical' ? (
        section.modules.map((module, i) => (
          <section key={module.id} className="module-group" aria-labelledby={`module-${module.id}`}>
            <div className="module-group__header">
              <h2 id={`module-${module.id}`} className="module-group__title">
                <span className="module-group__index" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                {module.title}
              </h2>
              <ModuleBankLink section={section} module={module} className="pop-button pop-button--small" />
            </div>
            <div className="topic-grid">
              {module.topics.map((topic) => (
                <TopicCard key={topic.id} place={{ section, module, topic }} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="topic-grid">
          {section.topics.map((topic) => (
            <TopicCard key={topic.id} place={{ section, module: null, topic }} />
          ))}
        </div>
      )}
    </div>
  )
}

function TopicCard({ place }: { place: TopicPlace }) {
  const { topic } = place
  const progress = useProgress()
  const titleId = useId()
  const reached = progress.furthestStepIndex(topic) + 1
  const total = topic.steps.length
  const complete = progress.isTopicComplete(topic)
  const started = reached > 0 && !complete
  const status = complete ? 'Completed' : reached === 0 ? 'Not started' : `${reached} of ${total} Steps`
  // An unfinished Topic picks up where the learner left off.
  const opensAt = started ? reached : 1
  const action = complete ? 'Review' : started ? 'Continue' : 'Start'

  return (
    <article className="topic-card" data-complete={complete} aria-labelledby={titleId}>
      <h3 id={titleId} className="topic-card__title">
        <Link className="topic-card__link" to={stepPath(place, opensAt)}>
          {topic.title}
        </Link>
      </h3>
      <p className="topic-card__summary">{topic.summary}</p>
      <div className="topic-card__progress">
        <span className="topic-card__status" data-complete={complete}>
          {complete && <Icon name="circle-check" />}
          {status}
        </span>
        <div className="meter" aria-hidden="true">
          <span className="meter__fill" style={{ width: `${(reached / total) * 100}%` }} />
        </div>
      </div>
      <div className="topic-card__meta">
        <span className="badge">
          <Icon name="layers" />
          {total} Steps
        </span>
        <span className="topic-card__action">
          {action}
          <Icon name="arrow-right" />
        </span>
      </div>
    </article>
  )
}
