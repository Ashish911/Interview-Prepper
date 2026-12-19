import type { Module } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import { IsoBlock, IsoGrid, type Tone } from '../visuals/iso'

/** The platform's footprint, in world units, whatever the Topic count. */
const FOOTPRINT = 84

/**
 * A Module drawn as a small city: one block per Topic, as tall as the Topic
 * has Steps, lit green once it's complete and blue once it's started. It
 * repeats what the card's text says, so it's hidden from assistive tech.
 */
export function ModuleSkyline({ module, id }: { module: Module; id: string }) {
  const progress = useProgress()
  const count = module.topics.length
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)))
  const rows = Math.max(1, Math.ceil(count / cols))
  const cell = FOOTPRINT / Math.max(cols, rows)
  const size = cell * 0.68
  const inset = (cell - size) / 2
  const blocks = module.topics
    .map((topic, i) => {
      const { reached, complete } = progress.topic(topic)
      const tone: Tone = complete ? 'green' : reached > 0 ? 'blue' : 'paper'
      return { topic, x: (i % cols) * cell + inset, y: Math.floor(i / cols) * cell + inset, tone }
    })
    // Painter's order: blocks further back are drawn first.
    .sort((a, b) => a.x + a.y - (b.x + b.y))

  return (
    <div className="skyline" aria-hidden="true">
      <svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice">
        <IsoGrid width={300} height={120} id={`skyline-grid-${id}`} />
        <g transform={`translate(150 ${62 - FOOTPRINT / 4})`}>
          <IsoBlock at={[-6, -6, -8]} w={FOOTPRINT + 12} d={FOOTPRINT + 12} h={8} tone="muted" className="skyline__base" />
          {blocks.map(({ topic, x, y, tone }) => (
            <IsoBlock
              key={topic.id}
              at={[x, y, 0]}
              w={size}
              d={size}
              h={Math.min(10 + topic.steps.length * 3.2, 52)}
              tone={tone}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
