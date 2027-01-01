import { hasTopicBank } from '../catalogue/places'
import type { GlyphPath, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { glyphOf } from '../visuals/glyphs'
import { Glyph } from './Glyph'

interface TopicStripProps {
  readonly place: TopicPlace
  /** The 0-based Step on screen, or the Topic's Question Bank. */
  readonly current: number | 'bank'
}

interface Stop {
  readonly key: string
  readonly to: string
  readonly number: string
  readonly title: string
  readonly glyph: readonly GlyphPath[]
}

/**
 * A Topic's Steps as a row of tiles, as in docs/Design. Each tile shows the
 * Step's own glyph, or one drawn from its picture's data, or a stock one; the
 * current tile is inked in. A Topic of more than eight Steps shows names only.
 * Tiles wrap onto more rows on a narrow screen. In a Module with Topic banks,
 * Steps already seen carry an accent line and the Topic's Question Bank is the
 * last tile; elsewhere no tile is current on the bank.
 */
export function TopicStrip({ place, current }: TopicStripProps) {
  const { topic } = place
  const { reached } = useProgress().topic(topic)
  const banked = hasTopicBank(place)
  // As in the design, only Modules with Topic banks trade glyphs for names on long Topics.
  const many = Boolean(place.module?.topicBanks) && topic.steps.length > 8
  const stops: Stop[] = topic.steps.map((step, i) => ({
    key: step.id,
    to: stepPath(place, i + 1),
    number: String(i + 1),
    title: step.heading,
    glyph: many ? [] : glyphOf(step),
  }))
  if (banked)
    stops.push({ key: 'bank', to: topicBankPath(place), number: '', title: 'Question Bank', glyph: many ? [] : BANK_GLYPH })
  const at = current === 'bank' ? (banked ? stops.length - 1 : -1) : current
  const past = banked ? reached : 0

  return (
    <nav className={many ? 'step-strip step-strip--many' : 'step-strip'} aria-label="Steps">
      <ol className="step-strip__list">
        {stops.map((stop, i) => (
          <li key={stop.key} className="step-strip__item" data-state={stopState(i, at)} data-past={i < past && i !== at}>
            <Link to={stop.to} aria-current={i === at ? 'step' : undefined}>
              {stop.glyph.length > 0 && <Glyph className="step-strip__glyph" paths={stop.glyph} />}
              <span className="step-strip__title">
                {stop.number && <i className="step-strip__number">{stop.number}</i>}
                {stop.title}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** The design's tile for a Topic's Question Bank: two ticked boxes and their lines. */
const BANK_GLYPH: readonly GlyphPath[] = [
  { tone: 'line', d: 'M10 8h9v9h-9ZM10 28h9v9h-9ZM30 12h42M30 32h30' },
  { tone: 'line-lit', d: 'M12 12l3 3l6 -7' },
]

function stopState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}
