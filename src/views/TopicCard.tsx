import { useId } from 'react'
import type { GlyphTone, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { STOCK_GLYPHS } from '../visuals/glyphs'
import { designOf } from '../visuals/scene/designedVisual'
import { StepScene } from '../visuals/scene/StepScene'

interface TopicCardProps {
  readonly place: TopicPlace
  /** Its place in the Module's study order, shown in the accent before the title. */
  readonly number?: number
  /** Whether the Module's map is pointing at this Topic. */
  readonly lit?: boolean
  /** Tells the Module's map the learner is pointing at this card, or has left it. */
  readonly onPoint?: (on: boolean) => void
}

/**
 * One Topic on a Module page (or the Behavioural Section), after docs/Design:
 * its number and title, what it covers, the way in and how far along it is,
 * and its picture.
 */
export function TopicCard({ place, number, lit = false, onPoint }: TopicCardProps) {
  const { topic } = place
  const { reached, total, complete, continueAt } = useProgress().topic(topic)
  const titleId = useId()
  const actionId = useId()
  // How long the Topic is, then how far along, as docs/Design words it.
  const status = `${total} Steps, ` + (complete ? 'finished' : reached === 0 ? 'not started' : `${reached} of ${total} Steps seen`)

  return (
    <article
      className="topic-card"
      data-complete={complete}
      data-lit={lit}
      aria-labelledby={titleId}
      onMouseEnter={onPoint && (() => onPoint(true))}
      onMouseLeave={onPoint && (() => onPoint(false))}
      onFocus={onPoint && (() => onPoint(true))}
    >
      <div className="topic-card__text">
        <h3 id={titleId} className="topic-card__title">
          {number !== undefined && (
            <i className="topic-card__index" aria-hidden="true">
              {number}
            </i>
          )}
          {/* A Topic opens on its first Step (spec #1, story 12); Continue is separate. */}
          <Link className="topic-card__link" to={stepPath(place, 1)} aria-describedby={continueAt ? undefined : actionId}>
            {topic.title}
          </Link>
        </h3>
        <p className="topic-card__summary">{topic.summary}</p>
        <div className="topic-card__foot">
          {continueAt ? (
            <Link
              className="topic-card__action topic-card__continue"
              to={stepPath(place, continueAt)}
              aria-label={`Continue ${topic.title} at Step ${continueAt}`}
            >
              Continue
            </Link>
          ) : (
            <span id={actionId} className="topic-card__action">
              {complete ? 'Review' : 'Start'}
            </span>
          )}
          <span className="topic-card__status" data-complete={complete}>
            {status}
          </span>
        </div>
      </div>
      <TopicArt place={place} />
    </article>
  )
}

const GLYPH_CLASS: Record<GlyphTone, string> = {
  side: 'glyph__side',
  top: 'glyph__top',
  lit: 'glyph__lit',
  'top-lit': 'glyph__top glyph__top--lit',
  line: 'glyph__line',
  'line-lit': 'glyph__line glyph__line--lit',
  dashed: 'glyph__dashed',
}

/** The Topic's own drawing, or a still of its card Step's picture, or else its first Step's tile glyph, larger. */
function TopicArt({ place }: { place: TopicPlace }) {
  const { topic } = place
  const card = topic.kind === 'technical' && topic.card ? topic.steps.find((step) => step.id === topic.card) : undefined
  const v = card && designOf(card)
  if (v && v.k !== 'code') {
    return (
      <div className="topic-card__scene" aria-hidden="true">
        <StepScene v={v} sid={`card:${topic.id}`} mini still />
      </div>
    )
  }
  if (topic.kind === 'technical' && topic.art) {
    return (
      <svg className="topic-card__art scene-paint" viewBox="0 0 200 170" aria-hidden="true">
        {topic.art.map((path, i) => (
          <path key={i} className={path.paint} d={path.d} />
        ))}
      </svg>
    )
  }
  const first = topic.steps[0]
  const glyph = first?.glyph ?? (first?.illustration?.kind === 'code' ? STOCK_GLYPHS.code : STOCK_GLYPHS.visual)
  return (
    <svg className="topic-card__art topic-card__art--glyph" viewBox="-8 -12 100 70" aria-hidden="true">
      {glyph.map((path, i) => (
        <path key={i} className={GLYPH_CLASS[path.tone]} d={path.d} />
      ))}
    </svg>
  )
}
