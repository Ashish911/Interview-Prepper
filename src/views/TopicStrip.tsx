import { hasTopicBank } from '../catalogue/places'
import type { GlyphPath, GlyphTone, Step, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { STOCK_GLYPHS } from '../visuals/glyphs'
import { designOf } from '../visuals/scene/designedVisual'
import { stepGlyph } from '../visuals/scene/thumb'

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
    glyph: many ? [] : (step.glyph ?? drawnGlyph(step)),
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
              {stop.glyph.length > 0 && (
                <svg className="step-strip__glyph" viewBox="0 0 84 46" aria-hidden="true">
                  {stop.glyph.map((path, j) => (
                    <path key={j} className={GLYPH_CLASS[path.tone]} d={path.d} />
                  ))}
                </svg>
              )}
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

const GLYPH_CLASS: Record<GlyphTone, string> = {
  side: 'glyph__side',
  top: 'glyph__top',
  lit: 'glyph__lit',
  'top-lit': 'glyph__top glyph__top--lit',
  line: 'glyph__line',
  'line-lit': 'glyph__line glyph__line--lit',
  dashed: 'glyph__dashed',
}

/** The design's tile for a Topic's Question Bank: two ticked boxes and their lines. */
const BANK_GLYPH: readonly GlyphPath[] = [
  { tone: 'line', d: 'M10 8h9v9h-9ZM10 28h9v9h-9ZM30 12h42M30 32h30' },
  { tone: 'line-lit', d: 'M12 12l3 3l6 -7' },
]

/** A small drawing of the Step's picture, made from its data, or a stock glyph. */
function drawnGlyph(step: Step): readonly GlyphPath[] {
  const v = designOf(step)
  return v ? stepGlyph(v) : stockGlyph(step)
}

function stockGlyph(step: Step): readonly GlyphPath[] {
  if (!step.illustration) return STOCK_GLYPHS.text
  return step.illustration.kind === 'code' ? STOCK_GLYPHS.code : STOCK_GLYPHS.visual
}

function stopState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}
