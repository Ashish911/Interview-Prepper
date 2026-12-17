import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import type { TopicPlace } from '../catalogue/types'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { spring } from './motion'

interface TopicStripProps {
  readonly place: TopicPlace
  /** The 0-based Step on screen, or the Topic's Question Bank. */
  readonly current: number | 'bank'
}

interface Stop {
  readonly key: string
  readonly to: string
  readonly number: string | null
  readonly title: string
}

/**
 * Every stop of a Topic in one row: its Steps, then its Question Bank when it
 * has one, so the bank reads as the Topic's last slide. It spans the full
 * width; on a narrow stage the titles give way to numbers, with the current
 * stop's title spelled out underneath.
 */
export function TopicStrip({ place, current }: TopicStripProps) {
  const { topic } = place
  const stops: Stop[] = topic.steps.map((step, i) => ({
    key: step.id,
    to: stepPath(place, i + 1),
    number: String(i + 1),
    title: step.heading,
  }))
  if (topic.kind === 'technical' && topic.questions.length > 0) {
    stops.push({ key: 'question-bank', to: topicBankPath(place), number: null, title: 'Question Bank' })
  }
  const at = current === 'bank' ? stops.length - 1 : current
  // How far along the line the lit part reaches: 0 at the first stop, 1 at the last.
  const reach = stops.length > 1 ? at / (stops.length - 1) : 1

  return (
    <nav className="step-strip card" aria-label="Steps">
      <div className="step-strip__head">
        <p className="step-strip__label">In this Topic</p>
        <p className="step-strip__where" aria-hidden="true">
          <span className="step-strip__where-number">{stops[at].number ?? <Icon name="list-checks" />}</span>
          {stops[at].title}
        </p>
      </div>
      <div className="step-strip__rail" style={{ '--stops': stops.length } as CSSProperties}>
        {/* The line joining the stops, lit up to the current one. */}
        <span className="step-strip__track" aria-hidden="true">
          <motion.span className="step-strip__lit" initial={false} animate={{ scaleX: reach }} transition={spring} />
        </span>
        <ol className="step-strip__list">
          {stops.map((stop, i) => (
            <li key={stop.key} className="step-strip__item" data-state={stopState(i, at)} data-bank={stop.number === null}>
              <Link to={stop.to} aria-current={i === at ? 'step' : undefined}>
                <span className="step-strip__number">
                  {i === at && (
                    <motion.span className="step-strip__marker" layoutId={`strip-marker:${topic.id}`} transition={spring} />
                  )}
                  <span className="step-strip__glyph">{stop.number ?? <Icon name="list-checks" />}</span>
                </span>
                <span className="step-strip__title">{stop.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}

function stopState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}
