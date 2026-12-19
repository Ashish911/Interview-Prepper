import { motion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { enter } from '../views/motion'
import { framedVisual } from './framedVisual'
import { IsoBlock, Tag, centredAt, type Tone } from './iso'
import { TitleTag } from './TitleTag'
import { wrap } from './wrap'
import '../styles/diagrams.css'

/** One column: a quantity worth seeing against the others. */
export interface Bar {
  /** Stable across frames, so a column grows or shrinks rather than reappears. */
  readonly id: string
  /** Under the column. Wraps onto two lines; about 12 characters a line. */
  readonly name: string
  /** Sets the column's height, against the frame's largest value. */
  readonly value: number
  /** Shown over the column, e.g. "100 ms", "40k/s". About 9 characters. */
  readonly label: string
  readonly tone?: Tone
}

/** What the chart shows for one Step. */
export interface BarsFrame {
  readonly title: string
  /** Left to right, at most five. */
  readonly bars: readonly Bar[]
  /** `log` when the values span orders of magnitude (latencies, sizes). */
  readonly scale?: 'linear' | 'log'
  readonly caption: string
}

interface BarsLayout {
  readonly width: number
  readonly height: number
  readonly margin: number
  readonly cube: number
  /** Screen y of the columns' footprint centres. */
  readonly baseY: number
  /** The tallest column, in screen units. */
  readonly maxH: number
  readonly nameSize: number
  readonly tagScale: number
}

const WIDE: BarsLayout = { width: 640, height: 340, margin: 16, cube: 46, baseY: 266, maxH: 160, nameSize: 13, tagScale: 1 }
const NARROW: BarsLayout = { width: 420, height: 390, margin: 8, cube: 36, baseY: 300, maxH: 180, nameSize: 15.5, tagScale: 1.25 }

function describe(frame: BarsFrame) {
  const bars = frame.bars.map((bar) => `${bar.name}: ${bar.label}.`)
  return [`${frame.title}.`, ...bars, frame.caption].join(' ')
}

/**
 * Builds the bar-chart visual for a Topic: a column per quantity, as tall as
 * its value against the others, for Steps that turn on numbers (latencies,
 * estimates, costs, error budgets). Frames are keyed by Step id; Steps sharing
 * the chart animate from one frame to the next, columns growing and shrinking.
 */
export function barsVisual(frames: Readonly<Record<string, BarsFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'bars',
    label: (frame) => `${frame.title} chart visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => drawBars(frame, narrow ? NARROW : WIDE),
  })
}

function drawBars(frame: BarsFrame, layout: BarsLayout) {
  const { width, margin, cube, baseY, maxH, nameSize, tagScale } = layout
  const pitch = (width - 2 * margin) / Math.max(1, frame.bars.length)
  const log = frame.scale === 'log'
  const measure = (v: number) => (log ? Math.log10(Math.max(v, 1e-9)) : v)
  const values = frame.bars.map((bar) => measure(bar.value))
  const max = Math.max(...values)
  // On a log scale the smallest value still gets a stub, so it reads as present.
  const min = log ? Math.min(...values) - 0.5 : 0
  const heightOf = (v: number) => Math.max(6, ((v - min) / (max - min || 1)) * maxH)
  const chars = Math.max(6, Math.floor((pitch - 8) / (nameSize * 0.6)))

  return (
    <g className="bars">
      <TitleTag text={frame.title} width={width} margin={margin} scale={tagScale} />
      <line className="bars__floor" x1={margin} x2={width - margin} y1={baseY + cube / 2 + 4} y2={baseY + cube / 2 + 4} />
      {frame.bars.map((bar, i) => {
        const x = margin + pitch * (i + 0.5)
        const h = heightOf(measure(bar.value))
        const lines = wrap(bar.name, chars, 2)
        // A single long word can't wrap, so it shrinks to its column instead.
        const longest = Math.max(...lines.map((line) => line.length), 1)
        const fontSize = Math.min(nameSize, (pitch - 6) / (longest * 0.62))
        return (
          <g key={bar.id} className="bar">
            <motion.g
              className="bar__column"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              style={{ originY: 1, transformBox: 'fill-box' }}
              transition={{ ...enter, delay: i * 0.08 }}
            >
              <IsoBlock at={centredAt(x, baseY, cube)} w={cube} d={cube} h={h} tone={bar.tone ?? 'blue'} />
            </motion.g>
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...enter, delay: i * 0.08 + 0.2 }}>
              <Tag x={x} y={baseY - cube / 2 - h - 16} text={bar.label} tone={bar.tone ?? 'paper'} className="bar__label" scale={tagScale} />
            </motion.g>
            {lines.map((line, l) => (
              <text
                key={l}
                className="bar__name"
                x={x}
                y={baseY + cube / 2 + 24 + l * (nameSize + 3)}
                textAnchor="middle"
                style={{ fontSize }}
              >
                {line}
              </text>
            ))}
          </g>
        )
      })}
    </g>
  )
}
