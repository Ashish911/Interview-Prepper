import type { GlyphPath, GlyphTone, Step, TopicPlace } from '../catalogue/types'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { STOCK_GLYPHS } from '../visuals/glyphs'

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
  readonly glyph: readonly GlyphPath[]
}

/**
 * Every stop of a Topic as a row of tiles: its Steps, then its Question Bank
 * when it has one, so the bank reads as the Topic's last slide. Each tile
 * shows the Step's own glyph, or a stock one for what it illustrates; the
 * current tile is inked in. Tiles wrap onto more rows on a narrow screen.
 */
export function TopicStrip({ place, current }: TopicStripProps) {
  const { topic } = place
  const stops: Stop[] = topic.steps.map((step, i) => ({
    key: step.id,
    to: stepPath(place, i + 1),
    number: String(i + 1),
    title: step.heading,
    glyph: step.glyph ?? stockGlyph(step),
  }))
  if (topic.kind === 'technical' && topic.questions.length > 0) {
    stops.push({ key: 'question-bank', to: topicBankPath(place), number: null, title: 'Question Bank', glyph: STOCK_GLYPHS.bank })
  }
  const at = current === 'bank' ? stops.length - 1 : current

  return (
    <nav className="step-strip" aria-label="Steps">
      <ol className="step-strip__list">
        {stops.map((stop, i) => (
          <li key={stop.key} className="step-strip__item" data-state={stopState(i, at)} data-bank={stop.number === null}>
            <Link to={stop.to} aria-current={i === at ? 'step' : undefined}>
              <svg className="step-strip__glyph" viewBox="0 0 84 46" aria-hidden="true">
                {stop.glyph.map((path, j) => (
                  <path key={j} className={GLYPH_CLASS[path.tone]} d={path.d} />
                ))}
              </svg>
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

function stockGlyph(step: Step): readonly GlyphPath[] {
  if (!step.illustration) return STOCK_GLYPHS.text
  return step.illustration.kind === 'code' ? STOCK_GLYPHS.code : STOCK_GLYPHS.visual
}

function stopState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}
