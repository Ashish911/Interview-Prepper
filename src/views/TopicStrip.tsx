import type { Step, TopicPlace } from '../catalogue/types'
import { stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'

interface TopicStripProps {
  readonly place: TopicPlace
  /** The 0-based Step on screen, or the Topic's Question Bank. */
  readonly current: number | 'bank'
}

type Glyph = 'visual' | 'code' | 'text' | 'bank'

interface Stop {
  readonly key: string
  readonly to: string
  readonly number: string | null
  readonly title: string
  readonly glyph: Glyph
}

/**
 * Every stop of a Topic as a row of tiles: its Steps, then its Question Bank
 * when it has one, so the bank reads as the Topic's last slide. Each tile's
 * glyph says what the Step shows; the current tile is inked in. Tiles wrap
 * onto more rows on a narrow screen.
 */
export function TopicStrip({ place, current }: TopicStripProps) {
  const { topic } = place
  const stops: Stop[] = topic.steps.map((step, i) => ({
    key: step.id,
    to: stepPath(place, i + 1),
    number: String(i + 1),
    title: step.heading,
    glyph: glyphOf(step),
  }))
  if (topic.kind === 'technical' && topic.questions.length > 0) {
    stops.push({ key: 'question-bank', to: topicBankPath(place), number: null, title: 'Question Bank', glyph: 'bank' })
  }
  const at = current === 'bank' ? stops.length - 1 : current

  return (
    <nav className="step-strip" aria-label="Steps">
      <ol className="step-strip__list">
        {stops.map((stop, i) => (
          <li key={stop.key} className="step-strip__item" data-state={stopState(i, at)} data-bank={stop.number === null}>
            <Link to={stop.to} aria-current={i === at ? 'step' : undefined}>
              <StopGlyph glyph={stop.glyph} />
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

function glyphOf(step: Step): Glyph {
  if (!step.illustration) return 'text'
  return step.illustration.kind === 'code' ? 'code' : 'visual'
}

function stopState(i: number, current: number) {
  if (i === current) return 'current'
  return i < current ? 'before' : 'after'
}

/** One isometric slab centred on (x, y): its side band and its top face. */
function Slab({ x, y, lit = false }: { x: number; y: number; lit?: boolean }) {
  return (
    <>
      <path className={lit ? 'glyph__lit' : 'glyph__side'} d={`M${x - 13} ${y}v6l13 7.5l13 -7.5v-6l-13 7.5Z`} />
      <path className={lit ? 'glyph__top glyph__top--lit' : 'glyph__top'} d={`M${x} ${y - 7.5}l13 7.5l-13 7.5l-13 -7.5Z`} />
    </>
  )
}

function StopGlyph({ glyph }: { glyph: Glyph }) {
  return (
    <svg className="step-strip__glyph" viewBox="0 0 84 46" aria-hidden="true">
      {glyph === 'visual' && (
        <>
          <Slab x={22} y={30} />
          <Slab x={56} y={30} />
          <Slab x={56} y={21} lit />
        </>
      )}
      {glyph === 'text' && (
        <>
          <Slab x={42} y={30} />
          <Slab x={42} y={21} />
        </>
      )}
      {glyph === 'code' && (
        <>
          <path className="glyph__line" d="M28 12L17 23L28 34" />
          <path className="glyph__line" d="M56 12L67 23L56 34" />
          <path className="glyph__line glyph__line--lit" d="M47 10L37 36" />
        </>
      )}
      {glyph === 'bank' && (
        <>
          <path className="glyph__line glyph__line--lit" d="M14 15l4 4l7 -8" />
          <path className="glyph__line" d="M34 15h36" />
          <path className="glyph__line" d="M15 28h9v9h-9Z" />
          <path className="glyph__line" d="M34 32h36" />
        </>
      )}
    </svg>
  )
}
