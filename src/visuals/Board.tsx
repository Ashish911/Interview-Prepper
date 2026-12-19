import { motion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { enter } from '../views/motion'
import { framedVisual } from './framedVisual'
import { IsoBlock, Tag, centredAt, type Tone } from './iso'
import { TitleTag } from './TitleTag'
import { textWidth, wrap } from './wrap'
import '../styles/diagrams.css'

/** One thing on the board: a problem and its fix, an option, a rule. */
export interface BoardItem {
  /** Stable across frames, so a row slides rather than reappears. */
  readonly id: string
  /** Bold, on the first line. Keep it short: about 24 characters. */
  readonly name: string
  /** Under the name; wraps onto at most two lines. */
  readonly detail?: string
  /** A verdict plate at the row's right end: "FIX", "SLOW", "✓". About 10 characters. */
  readonly mark?: string
  readonly markTone?: Tone
  /** On the block's top face: a number or a two-letter code. */
  readonly holds?: string
  readonly tone?: Tone
  /** Shown faded: an option set aside, a step not reached yet. */
  readonly dim?: boolean
}

/** What the board shows for one Step. */
export interface BoardFrame {
  /** Names what is shown, e.g. "Hidden state". */
  readonly title: string
  /** Top to bottom, at most five. */
  readonly items: readonly BoardItem[]
  readonly caption: string
}

interface BoardLayout {
  readonly width: number
  readonly height: number
  readonly margin: number
  readonly top: number
  readonly cube: number
  readonly blockH: number
  readonly textX: number
  readonly nameSize: number
  readonly detailSize: number
  readonly tagScale: number
}

const WIDE: BoardLayout = {
  width: 640, height: 340, margin: 16, top: 48, cube: 30, blockH: 16, textX: 104, nameSize: 14, detailSize: 12, tagScale: 1,
}
/** Taller for its width, with bigger text, so a phone can read it. */
const NARROW: BoardLayout = {
  width: 420, height: 420, margin: 10, top: 54, cube: 26, blockH: 14, textX: 78, nameSize: 16.5, detailSize: 14.5, tagScale: 1.25,
}

function describe(frame: BoardFrame) {
  const items = frame.items.map(
    (item, i) =>
      `${i + 1}: ${item.name}${item.detail ? `, ${item.detail}` : ''}${item.mark ? ` (${item.mark})` : ''}${item.dim ? ' (set aside)' : ''}.`,
  )
  return [`${frame.title}.`, ...items, frame.caption].join(' ')
}

/**
 * Builds the board visual for a Topic: a few labelled rows, each a block with
 * a name, a short detail and an optional verdict, for Steps that teach a list
 * (problems and their fixes, options, rules). Frames are keyed by Step id;
 * Steps sharing the board animate from one frame to the next.
 */
export function boardVisual(frames: Readonly<Record<string, BoardFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'board',
    label: (frame) => `${frame.title} board visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => drawBoard(frame, narrow ? NARROW : WIDE),
  })
}

function drawBoard(frame: BoardFrame, layout: BoardLayout) {
  const { width, height, margin, top, cube, blockH, textX, nameSize, detailSize, tagScale } = layout
  const pitch = Math.min(84, (height - top - margin) / Math.max(1, frame.items.length))

  return (
    <g className="board">
      <TitleTag text={frame.title} width={width} margin={margin} scale={tagScale} />
      {frame.items.map((item, i) => {
        const markWidth = item.mark ? (textWidth(item.mark, 12) + 16) * tagScale + 10 : 0
        const room = width - margin - markWidth - textX
        const lines = item.detail ? wrap(item.detail, Math.floor(room / (detailSize * 0.6)), 2) : []
        // A long name shrinks to its room rather than running into the verdict.
        const nameFits = Math.min(nameSize, room / (Math.max(1, item.name.length) * 0.62))
        const blockY = pitch / 2 + 6
        const textTop = pitch / 2 - (nameSize + lines.length * (detailSize + 4)) / 2 + nameSize * 0.8
        return (
          <motion.g
            key={item.id}
            className="board-row"
            data-dim={item.dim ? 'true' : undefined}
            style={{ transform: `translate(0px, ${top + i * pitch}px)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: item.dim ? 0.42 : 1 }}
            transition={{ ...enter, delay: i * 0.06 }}
          >
            <line className="board-row__rule" x1={margin} x2={width - margin} y1={pitch} y2={pitch} />
            <IsoBlock
              at={centredAt(margin + 38, blockY, cube)}
              w={cube}
              d={cube}
              h={blockH}
              tone={item.tone ?? 'paper'}
              label={item.holds}
              className="board-row__block"
            />
            <text className="board-row__name" x={textX} y={textTop} style={{ fontSize: nameFits }}>
              {item.name}
            </text>
            {lines.map((line, l) => (
              <text
                key={l}
                className="board-row__detail"
                x={textX}
                y={textTop + (l + 1) * (detailSize + 4) + 2}
                style={{ fontSize: detailSize }}
              >
                {line}
              </text>
            ))}
            {item.mark && (
              <Tag
                x={width - margin - markWidth / 2 + 5}
                y={pitch / 2}
                text={item.mark}
                tone={item.markTone ?? item.tone ?? 'paper'}
                className="board-row__mark"
                scale={tagScale}
              />
            )}
          </motion.g>
        )
      })}
    </g>
  )
}
