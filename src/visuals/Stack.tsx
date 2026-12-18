import { motion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { enter } from '../views/motion'
import { framedVisual } from './framedVisual'
import { IsoBlock, centredAt, type Tone } from './iso'
import { TitleTag } from './TitleTag'
import { wrap } from './wrap'
import '../styles/diagrams.css'

const COS30 = Math.cos(Math.PI / 6)

/** One layer of the stack: a tier, a rung of a ladder, a level of a pyramid. */
export interface StackLayer {
  /** Stable across frames, so a layer stays put rather than reappears. */
  readonly id: string
  /** Bold, beside the layer. About 22 characters. */
  readonly name: string
  /** Under the name; wraps onto at most two lines. */
  readonly note?: string
  readonly tone?: Tone
  /** The layer's footprint relative to the widest, 0.3 to 1: a pyramid narrows upward. */
  readonly size?: number
  /** Lit up as the layer this Step is about. */
  readonly focus?: boolean
  /** Shown faded: not built yet, or set aside. */
  readonly dim?: boolean
}

/** What the stack shows for one Step. */
export interface StackFrame {
  readonly title: string
  /** Bottom to top, at most six. */
  readonly layers: readonly StackLayer[]
  readonly caption: string
}

interface StackLayout {
  readonly width: number
  readonly height: number
  readonly margin: number
  readonly top: number
  /** The widest layer's footprint, in world units. */
  readonly footprint: number
  /** Screen x of the stack's centre line. */
  readonly centreX: number
  readonly textX: number
  readonly nameSize: number
  readonly noteSize: number
  readonly tagScale: number
}

const WIDE: StackLayout = {
  width: 640, height: 340, margin: 16, top: 52, footprint: 120, centreX: 150, textX: 300, nameSize: 14, noteSize: 12, tagScale: 1,
}
const NARROW: StackLayout = {
  width: 420, height: 420, margin: 10, top: 58, footprint: 76, centreX: 82, textX: 178, nameSize: 16.5, noteSize: 14.5, tagScale: 1.25,
}

function describe(frame: StackFrame) {
  const layers = frame.layers.map(
    (layer, i) =>
      `Layer ${i + 1} from the bottom: ${layer.name}${layer.note ? `, ${layer.note}` : ''}${layer.focus ? ' (in focus)' : ''}${layer.dim ? ' (faded)' : ''}.`,
  )
  return [`${frame.title}.`, ...layers, frame.caption].join(' ')
}

/**
 * Builds the stack visual for a Topic: layers piled bottom to top, each named
 * beside it, for Steps that teach tiers, ladders and pyramids (the test
 * pyramid, the database scaling ladder, defence in depth). Frames are keyed by
 * Step id; Steps sharing the stack animate from one frame to the next.
 */
export function stackVisual(frames: Readonly<Record<string, StackFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'stack',
    label: (frame) => `${frame.title} stack visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => drawStack(frame, narrow ? NARROW : WIDE),
  })
}

function drawStack(frame: StackFrame, layout: StackLayout) {
  const { width, height, margin, top, footprint, centreX, textX, nameSize, noteSize, tagScale } = layout
  const count = Math.max(1, frame.layers.length)
  // The pile's screen height: the bottom layer's footprint diamond, then one pitch per layer.
  const diamond = footprint * 0.5
  // Spacing grows with the text size, so a phone layout keeps room for two-line notes.
  const pitch = Math.min(nameSize * 3.9, (height - top - margin - diamond) / count)
  const slabH = Math.max(12, pitch - 8)
  const baseY = height - margin - diamond / 2
  const chars = Math.floor((width - margin - textX) / (noteSize * 0.6))
  // A note hangs under its name, so it gets only the lines the gap to the next layer down can hold.
  const noteLines = Math.max(0, Math.min(2, Math.floor((pitch - nameSize - 6) / (noteSize + 3))))

  return (
    <g className="stack">
      <TitleTag text={frame.title} width={width} margin={margin} scale={tagScale} />
      {frame.layers.map((layer, i) => {
        const size = footprint * Math.min(1, Math.max(0.3, layer.size ?? 1))
        const z = i * pitch
        const lines = layer.note && noteLines > 0 ? wrap(layer.note, chars, noteLines) : []
        // The leader runs from the slab's right corner, at mid-height, to its name.
        const cornerX = centreX + size * COS30 + 6
        const midY = baseY - z - slabH / 2
        return (
          <motion.g
            key={layer.id}
            className="stack-layer"
            data-focus={layer.focus ? 'true' : undefined}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: layer.dim ? 0.38 : 1, y: 0 }}
            transition={{ ...enter, delay: i * 0.07 }}
          >
            <IsoBlock
              at={centredAt(centreX, baseY, size, z)}
              w={size}
              d={size}
              h={slabH}
              tone={layer.tone ?? (layer.focus ? 'blue' : 'paper')}
              className="stack-layer__slab"
            />
            <path className="stack-layer__leader" d={`M ${cornerX} ${midY} H ${textX - 10}`} />
            <text
              className="stack-layer__name"
              x={textX}
              y={midY + nameSize * 0.35}
              style={{ fontSize: Math.min(nameSize, (width - margin - textX) / (Math.max(1, layer.name.length) * 0.62)) }}
            >
              {layer.name}
            </text>
            {lines.map((line, l) => (
              <text
                key={l}
                className="stack-layer__note"
                x={textX}
                y={midY + nameSize * 0.35 + (l + 1) * (noteSize + 3)}
                style={{ fontSize: noteSize }}
              >
                {line}
              </text>
            ))}
          </motion.g>
        )
      })}
    </g>
  )
}
