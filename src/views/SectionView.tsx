import { useId } from 'react'
import { modulePlaces, sectionPlaces } from '../catalogue/places'
import type { Section, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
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
              {modulePlaces(section, module).map((place) => (
                <TopicCard key={place.topic.id} place={place} />
              ))}
            </div>
          </section>
        ))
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

function TopicCard({ place }: { place: TopicPlace }) {
  const { topic } = place
  const { reached, total, complete, continueAt } = useProgress().topic(topic)
  const titleId = useId()
  const actionId = useId()
  const status = complete ? 'Completed' : reached === 0 ? 'Not started' : `${reached} of ${total} Steps`

  return (
    <article className="topic-card" data-complete={complete} aria-labelledby={titleId}>
      <h3 id={titleId} className="topic-card__title">
        {/* A Topic opens on its first Step (spec #1, story 12); Continue is separate. */}
        <Link
          className="topic-card__link"
          to={stepPath(place, 1)}
          aria-describedby={continueAt ? undefined : actionId}
        >
          {topic.title}
        </Link>
      </h3>
      <p className="topic-card__summary">{topic.summary}</p>
      <div className="topic-card__progress">
        <span className="topic-card__status" data-complete={complete}>
          {complete && <Icon name="circle-check" />}
          {status}
        </span>
        <Meter value={reached} total={total} />
      </div>
      <div className="topic-card__meta">
        <span className="badge">
          <Icon name="layers" />
          {total} Steps
        </span>
        {continueAt ? (
          <Link
            className="topic-card__action topic-card__continue"
            to={stepPath(place, continueAt)}
            aria-label={`Continue ${topic.title} at Step ${continueAt}`}
          >
            Continue
            <Icon name="arrow-right" />
          </Link>
        ) : (
          <span id={actionId} className="topic-card__action">
            {complete ? 'Review' : 'Start'}
            <Icon name="arrow-right" />
          </span>
        )}
      </div>
    </article>
  )
}
