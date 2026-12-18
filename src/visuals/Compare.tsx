import { motion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { enter } from '../views/motion'
import { framedVisual } from './framedVisual'
import { IsoBlock, centredAt, type Tone } from './iso'
import { TitleTag } from './TitleTag'
import { wrap } from './wrap'
import '../styles/diagrams.css'

/** One of the two things compared. */
export interface CompareSide {
  /** Under its block. About 14 characters. */
  readonly name: string
  /** On the block's top face: a short code, "L4", "SQL". */
  readonly holds?: string
  readonly tone?: Tone
}

/** One point of comparison: what it is, and each side's answer. */
export interface CompareRow {
  /** Stable across frames, so a row stays put rather than reappears. */
  readonly id: string
  /** What is compared, e.g. "Latency". About 24 characters. */
  readonly label: string
  /** Left side's answer, then the right's. About 22 characters each. */
  readonly values: readonly [string, string]
  /** Which side wins this row, if either: its cell is lit. */
  readonly win?: 0 | 1
}

/** What the comparison shows for one Step. */
export interface CompareFrame {
  readonly title: string
  readonly sides: readonly [CompareSide, CompareSide]
  /** Top to bottom, at most five. */
  readonly rows: readonly CompareRow[]
  readonly caption: string
}

interface CompareLayout {
  readonly width: number
  readonly height: number
  readonly margin: number
  /** Screen x of each side's column centre. */
  readonly columns: readonly [number, number]
  readonly columnWidth: number
  /** Where the rows start, under the sides' names. */
  readonly rowsTop: number
  /** True when each row's label sits above its values rather than to their left. */
  readonly labelAbove: boolean
  readonly textSize: number
  readonly tagScale: number
}

const WIDE: CompareLayout = {
  width: 640, height: 340, margin: 16, columns: [345, 530], columnWidth: 176, rowsTop: 132, labelAbove: false, textSize: 12.5, tagScale: 1,
}
const NARROW: CompareLayout = {
  width: 420, height: 420, margin: 10, columns: [110, 310], columnWidth: 196, rowsTop: 132, labelAbove: true, textSize: 14.5, tagScale: 1.25,
}

const CUBE = 34

function describe(frame: CompareFrame) {
  const [a, b] = frame.sides
  const rows = frame.rows.map(
    (row) =>
      `${row.label}: ${a.name} ${row.values[0]}; ${b.name} ${row.values[1]}${row.win === undefined ? '' : ` (${frame.sides[row.win].name} wins)`}.`,
  )
  return [`${frame.title}: ${a.name} against ${b.name}.`, ...rows, frame.caption].join(' ')
}

/**
 * Builds the comparison visual for a Topic: two things side by side under
 * their blocks, row by row, with the better answer in each row lit. For Steps
 * that weigh one option against another (layer 4 against layer 7, CP against
 * AP). Frames are keyed by Step id; Steps sharing it animate between frames.
 */
export function compareVisual(frames: Readonly<Record<string, CompareFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'compare',
    label: (frame) => `${frame.title} comparison visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => drawCompare(frame, narrow ? NARROW : WIDE),
  })
}

function drawCompare(frame: CompareFrame, layout: CompareLayout) {
  const { width, height, margin, columns, columnWidth, rowsTop, labelAbove, textSize, tagScale } = layout
  const pitch = Math.min(labelAbove ? 60 : 42, (height - rowsTop - margin) / Math.max(1, frame.rows.length))
  const chars = Math.floor((columnWidth - 14) / (textSize * 0.6))
  const labelChars = Math.floor((columns[0] - columnWidth / 2 - margin - 8) / (textSize * 0.6))

  return (
    <g className="compare">
      <TitleTag text={frame.title} width={width} margin={margin} scale={tagScale} />
      {frame.sides.map((side, s) => (
        <g key={s} className="compare-side">
          <IsoBlock
            at={centredAt(columns[s], 86, CUBE)}
            w={CUBE}
            d={CUBE}
            h={22}
            tone={side.tone ?? (s === 0 ? 'blue' : 'orange')}
            label={side.holds}
            className="compare-side__block"
          />
          <text className="compare-side__name" x={columns[s]} y={118} textAnchor="middle" style={{ fontSize: textSize + 1 }}>
            {side.name}
          </text>
        </g>
      ))}
      {frame.rows.map((row, i) => {
        const y = rowsTop + i * pitch
        const valuesTop = labelAbove ? y + 18 : y
        const label = labelAbove ? [row.label] : wrap(row.label, labelChars, 2)
        return (
          <motion.g
            key={row.id}
            className="compare-row"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...enter, delay: i * 0.06 }}
          >
            <line className="compare-row__rule" x1={margin} x2={width - margin} y1={y + pitch} y2={y + pitch} />
            {label.map((line, l) => (
              <text
                key={l}
                className="compare-row__label"
                x={labelAbove ? width / 2 : margin}
                y={labelAbove ? y + 12 : y + pitch / 2 + (l - (label.length - 1) / 2) * (textSize + 3) + 4}
                textAnchor={labelAbove ? 'middle' : 'start'}
                style={{ fontSize: labelAbove ? textSize - 1.5 : textSize }}
              >
                {line}
              </text>
            ))}
            {row.values.map((value, s) => {
              const lines = wrap(value, chars, 2)
              const cellH = pitch - (labelAbove ? 22 : 8)
              const midY = valuesTop + 4 + cellH / 2
              return (
                <g key={s} className="compare-cell" data-win={row.win === s ? 'true' : undefined}>
                  {row.win === s && (
                    <rect
                      className="compare-cell__plate"
                      data-tone={frame.sides[s].tone ?? (s === 0 ? 'blue' : 'orange')}
                      x={columns[s] - columnWidth / 2}
                      y={midY - cellH / 2}
                      width={columnWidth}
                      height={cellH}
                      rx={2}
                    />
                  )}
                  {lines.map((line, l) => (
                    <text
                      key={l}
                      className="compare-cell__text"
                      x={columns[s]}
                      y={midY + (l - (lines.length - 1) / 2) * (textSize + 3) + textSize * 0.35}
                      textAnchor="middle"
                      style={{ fontSize: textSize }}
                    >
                      {line}
                    </text>
                  ))}
                </g>
              )
            })}
          </motion.g>
        )
      })}
    </g>
  )
}
