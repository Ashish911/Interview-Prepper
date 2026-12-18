import { useId } from 'react'
import type { TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'

/** One Topic on a Module page (or the Behavioural Section): where it stands, and the way in. */
export function TopicCard({ place, number }: { place: TopicPlace; number?: number }) {
  const { topic } = place
  const { reached, total, complete, continueAt } = useProgress().topic(topic)
  const titleId = useId()
  const actionId = useId()
  const status = complete ? 'Completed' : reached === 0 ? 'Not started' : `${reached} of ${total} Steps`

  return (
    <article className="topic-card" data-complete={complete} aria-labelledby={titleId}>
      {number !== undefined && (
        <span className="topic-card__index" aria-hidden="true">
          {String(number).padStart(2, '0')}
        </span>
      )}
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
