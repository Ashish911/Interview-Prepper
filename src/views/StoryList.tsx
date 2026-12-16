import { useId } from 'react'
import type { Story } from '../catalogue/types'
import { Icon } from './Icon'

const STAR = [
  ['situation', 'Situation'],
  ['task', 'Task'],
  ['action', 'Action'],
  ['result', 'Result'],
] as const

/** The Stories a Behavioural Topic points to, each in Situation–Task–Action–Result form. */
export function StoryList({ stories }: { stories: readonly Story[] }) {
  return (
    <section className="stories" aria-labelledby="stories-heading">
      <h2 id="stories-heading" className="stories__heading">
        <Icon name="user" />
        Stories that answer this
      </h2>
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </section>
  )
}

function StoryCard({ story }: { story: Story }) {
  const titleId = useId()
  return (
    <article className="story card" aria-labelledby={titleId}>
      <h3 id={titleId} className="story__title">
        {story.title}
      </h3>
      <dl className="star">
        {STAR.map(([field, label]) => (
          <div key={field} className={`star__row star__row--${field}`}>
            {/* The big S/T/A/R letter is drawn by CSS from data-letter. */}
            <dt data-letter={label[0]}>{label}</dt>
            <dd>{story[field]}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
