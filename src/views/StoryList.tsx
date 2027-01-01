import { useId } from 'react'
import type { Story } from '../catalogue/types'
import { STORY_PIECES, storyText } from '../catalogue/stories'
import { Icon } from './Icon'

/** The Stories a Behavioural Topic points to, each piece by piece: Situation, Task, Action, Result and the rest it has. */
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
        {STORY_PIECES.filter(([piece]) => story.pieces[piece]?.length).map(([piece, label]) => (
          <div key={piece} className={`star__row star__row--${piece}`}>
            {/* The big S/T/A/R letter is drawn by CSS from data-letter. */}
            <dt data-letter={label[0]}>{label}</dt>
            <dd>{storyText(story, piece)}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
