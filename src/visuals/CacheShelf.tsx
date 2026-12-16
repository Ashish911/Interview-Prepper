import type { Visual, VisualProps } from '../catalogue/types'
import { IsoBlock, IsoGrid, Tag, iso, type Tone } from './iso'
import { useNarrow } from './useNarrow'

/** One cache entry on the shelf. */
export interface ShelfEntry {
  readonly key: string
  /** A short fact shown above it: "used 5 min ago", "hits 50". */
  readonly meta?: string
  readonly tone?: Tone
}

/** What the shelf shows for one Step. */
export interface ShelfFrame {
  /** The policy being shown, e.g. "LRU". */
  readonly policy: string
  /** Labels under the left and right ends of the ranking. */
  readonly ends?: readonly [string, string]
  /** Left to right, `null` for an empty slot. The right end is the next victim. */
  readonly slots: readonly (ShelfEntry | null)[]
  /** An entry waiting to come in, hovering over the left end. */
  readonly incoming?: ShelfEntry
  /** An entry on its way out, past the right end. */
  readonly leaving?: ShelfEntry & { readonly reason: string }
  /** One line saying what is happening. */
  readonly caption: string
}

const CUBE = 50
const PITCH = 74
const PLATFORM_H = 12
const WIDTH = 600
const HEIGHT = 420
// Screen offset that centres the shelf in the view box.
const OX = 230
const OY = 188
// How far a tag floats above its block's top face, clear of the block's label.
const TAG_LIFT = 26

/** Below this stage width the full scene's tags shrink past readable. */
const COMPACT_BELOW = 520
/**
 * In a narrow stage, show only the part of the scene the frames draw on (the
 * incoming tag's left edge to the leaving tag's right) and grow the tags, so
 * the scene scales down less and its text stays legible.
 */
const COMPACT_VIEW = { x: 90, y: 10, width: 522, height: 412 }
const COMPACT_TAG_SCALE = 1.2

function describe(frame: ShelfFrame) {
  const held = frame.slots
    .map((e) => (e ? `${e.key}${e.meta ? ` (${e.meta})` : ''}` : 'empty slot'))
    .join(', ')
  const parts = [`${frame.policy} cache holding ${held}.`]
  if (frame.incoming) parts.push(`${frame.incoming.key} is arriving.`)
  if (frame.leaving) parts.push(`${frame.leaving.key} is leaving: ${frame.leaving.reason}.`)
  parts.push(frame.caption)
  return parts.join(' ')
}

/**
 * Builds the cache-shelf visual for a Topic: a row of cache entries ranked by
 * the policy, keep-most on the left and next-to-evict on the right. Frames are
 * keyed by Step id; Steps sharing the visual animate from one frame to the next.
 */
export function cacheShelfVisual(frames: Readonly<Record<string, ShelfFrame>>): Visual {
  function CacheShelf({ step }: VisualProps) {
    const [figure, narrow] = useNarrow<HTMLElement>(COMPACT_BELOW)
    const frame = frames[step.id]
    if (!frame) return null
    const view = narrow ? COMPACT_VIEW : { x: 0, y: 0, width: WIDTH, height: HEIGHT }
    const tagScale = narrow ? COMPACT_TAG_SCALE : 1
    const capacity = frame.slots.length
    const length = capacity * PITCH
    const blocks: { entry: ShelfEntry; at: [number, number, number]; role: string }[] = []

    frame.slots.forEach((entry, i) => {
      if (entry) blocks.push({ entry, at: [i * PITCH, 0, PLATFORM_H], role: 'held' })
    })
    // Incoming hovers before the front of the shelf; leaving drops past its tail.
    const incomingAt: [number, number, number] = [-PITCH - 26, 0, 46]
    const leavingAt: [number, number, number] = [length + 18, 0, -14]
    if (frame.incoming) blocks.push({ entry: frame.incoming, at: incomingAt, role: 'incoming' })
    if (frame.leaving) blocks.push({ entry: frame.leaving, at: leavingAt, role: 'leaving' })
    // Paint back to front so nearer blocks overlap farther ones.
    blocks.sort((a, b) => a.at[0] + a.at[1] - (b.at[0] + b.at[1]) || a.at[2] - b.at[2])

    const frontOf = (slot: number) => iso(slot * PITCH + CUBE / 2, CUBE + 36, 0)
    const incomingFrom = iso(incomingAt[0] + CUBE, incomingAt[1] + CUBE / 2, incomingAt[2] + CUBE / 2)
    const incomingTo = iso(CUBE / 4, CUBE / 2, PLATFORM_H + CUBE + 8)

    return (
      <figure ref={figure} className="visual" aria-label={`${frame.policy} eviction visual`}>
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          className="visual__svg"
          role="img"
          aria-labelledby={`shelf-desc-${step.id}`}
        >
          <desc id={`shelf-desc-${step.id}`}>{describe(frame)}</desc>
          <IsoGrid width={view.x + view.width} height={view.y + view.height} id="shelf-grid" />
          <g transform={`translate(${OX} ${OY})`}>
            {/* The shelf: one slot per entry the cache can hold. */}
            <IsoBlock at={[-22, -22, 0]} w={length + 4} d={CUBE + 44} h={PLATFORM_H} tone="paper" className="iso-block--platform" />
            {frame.slots.map((_, i) => {
              const c = iso(i * PITCH + CUBE / 2, CUBE / 2, PLATFORM_H)
              return <ellipse key={i} className="slot-mark" cx={c.x} cy={c.y} rx={CUBE * 0.72} ry={CUBE * 0.36} />
            })}

            {blocks.map(({ entry, at, role }) => {
              const top = iso(at[0] + CUBE / 2, at[1] + CUBE / 2, at[2] + CUBE)
              const tone: Tone = entry.tone ?? (role === 'incoming' ? 'orange' : role === 'leaving' ? 'rose' : 'blue')
              return (
                <g key={entry.key} className="shelf-entry" data-role={role}>
                  <IsoBlock at={at} w={CUBE} d={CUBE} h={CUBE} tone={tone} label={entry.key} className="shelf-entry__block" />
                  {/* A leaving entry is labelled with why it is leaving. Wrapped so the
                      tag can bob with an incoming block without losing its position. */}
                  <g className="shelf-entry__float">
                    {role === 'leaving' && frame.leaving ? (
                      <Tag className="shelf-entry__tag" x={top.x} y={top.y - TAG_LIFT} text={frame.leaving.reason} tone="ink" scale={tagScale} />
                    ) : (
                      entry.meta && <Tag className="shelf-entry__tag" x={top.x} y={top.y - TAG_LIFT} text={entry.meta} scale={tagScale} />
                    )}
                  </g>
                </g>
              )
            })}

            {frame.incoming && (
              <path
                className="drop-arrow"
                d={`M ${incomingFrom.x + 6} ${incomingFrom.y} Q ${incomingTo.x} ${incomingFrom.y - 6} ${incomingTo.x} ${incomingTo.y}`}
              />
            )}
            {frame.ends && (
              <>
                <Tag x={frontOf(0).x} y={frontOf(0).y} text={`↖ ${frame.ends[0]}`} className="tag--end" scale={tagScale} />
                <Tag x={frontOf(capacity - 1).x} y={frontOf(capacity - 1).y} text={`${frame.ends[1]} ↘`} className="tag--end" scale={tagScale} />
              </>
            )}
          </g>

          <Tag
            x={WIDTH - (frame.policy.length * 7.4 + 16) / 2 - 18}
            y={30}
            text={frame.policy}
            tone="violet"
            className="tag--strong"
            scale={tagScale}
          />
        </svg>
        <figcaption className="visual__caption">{frame.caption}</figcaption>
      </figure>
    )
  }
  return CacheShelf
}
