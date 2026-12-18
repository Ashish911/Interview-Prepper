import { motion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { enter } from '../views/motion'
import { framedVisual } from './framedVisual'
import { Tag, type Tone } from './iso'
import { TitleTag } from './TitleTag'
import { textWidth, wrap } from './wrap'
import '../styles/diagrams.css'

/** Something that happens at a moment. */
export interface TimelineEvent {
  /** Stable across frames, so a pin slides rather than reappears. */
  readonly id: string
  /** Where on the line, from 0 (start) to 1 (end). */
  readonly at: number
  /** On the pin's plate. About 14 characters. */
  readonly label: string
  /** A short line under the plate. About 22 characters. */
  readonly detail?: string
  readonly tone?: Tone
}

/** Something that lasts: a window, a phase, a wait. */
export interface TimelineRange {
  readonly id: string
  readonly from: number
  readonly to: number
  /** About 16 characters. */
  readonly label: string
  readonly tone?: Tone
}

/** What the timeline shows for one Step. */
export interface TimelineFrame {
  readonly title: string
  /** What the line's two ends stand for, e.g. ["t = 0", "60 s"]. */
  readonly ends?: readonly [string, string]
  /** In time order, at most six. */
  readonly events: readonly TimelineEvent[]
  /** At most three, drawn as bands along the line. */
  readonly ranges?: readonly TimelineRange[]
  readonly caption: string
}

const WIDE = { width: 640, height: 340, margin: 16, axisY: 196, from: 48, to: 592 }
const NARROW = { width: 420, height: 440, margin: 10, axisX: 64, from: 66, to: 420, tagScale: 1.25 }

function describe(frame: TimelineFrame) {
  const events = frame.events.map((e) => `${e.label}${e.detail ? `, ${e.detail}` : ''}.`)
  const ranges = (frame.ranges ?? []).map((r) => `${r.label} spans part of the line.`)
  const ends = frame.ends ? ` From ${frame.ends[0]} to ${frame.ends[1]}.` : ''
  return [`${frame.title}.${ends}`, ...events, ...ranges, frame.caption].join(' ')
}

/**
 * Builds the timeline visual for a Topic: a line through time with pinned
 * moments and bands for what lasts, for Steps that teach a sequence (retries
 * and their backoff, a rollout, a window's reset). Wide stages run it left to
 * right; narrow ones top to bottom, so the labels keep their width. Frames are
 * keyed by Step id; Steps sharing it animate from one frame to the next.
 */
export function timelineVisual(frames: Readonly<Record<string, TimelineFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'timeline',
    label: (frame) => `${frame.title} timeline visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => (narrow ? drawVertical(frame) : drawHorizontal(frame)),
  })
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Each range's row: the first one where it overlaps nothing already placed. */
function rangeRows(ranges: readonly TimelineRange[]): number[] {
  const rows: TimelineRange[][] = []
  return ranges.map((range) => {
    let row = rows.findIndex((placed) => placed.every((p) => range.from >= p.to || range.to <= p.from))
    if (row === -1) row = rows.push([]) - 1
    rows[row].push(range)
    return row
  })
}

function drawHorizontal(frame: TimelineFrame) {
  const { width, margin, axisY, from, to } = WIDE
  const xOf = (at: number) => from + clamp(at) * (to - from)
  const rows = rangeRows(frame.ranges ?? [])

  return (
    <g className="timeline">
      <TitleTag text={frame.title} width={width} margin={margin} scale={1} />
      <line className="timeline__axis" x1={from} x2={to} y1={axisY} y2={axisY} />
      <path className="timeline__head" d={`M ${to - 8} ${axisY - 5} L ${to + 2} ${axisY} L ${to - 8} ${axisY + 5}`} />
      {frame.ends?.map((end, i) => (
        <text key={i} className="timeline__end" x={i === 0 ? from : to} y={axisY + 20} textAnchor={i === 0 ? 'start' : 'end'}>
          {end}
        </text>
      ))}
      {(frame.ranges ?? []).map((range, r) => {
        const x1 = xOf(range.from)
        const x2 = xOf(range.to)
        const y = axisY + 34 + rows[r] * 34
        return (
          <motion.g
            key={range.id}
            className="timeline-range"
            data-tone={range.tone ?? 'blue'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ ...enter, delay: 0.1 + r * 0.08 }}
          >
            <rect className="timeline-range__band" x={x1} y={y} width={Math.max(4, x2 - x1)} height={12} rx={2} />
            <text className="timeline-range__label" x={(x1 + x2) / 2} y={y + 27} textAnchor="middle">
              {range.label}
            </text>
          </motion.g>
        )
      })}
      {frame.events.map((event, i) => {
        const x = xOf(event.at)
        // Neighbours alternate between two heights, so their plates don't collide.
        const tagY = i % 2 === 0 ? axisY - 58 : axisY - 118
        // Wide enough for the plate and the detail line above it, so neither runs off the frame.
        const half = Math.max(textWidth(event.label, 12.33) + 16, event.detail ? textWidth(event.detail, 11.5) : 0) / 2
        const tagX = Math.min(Math.max(x, half + margin), width - margin - half)
        return (
          <motion.g
            key={event.id}
            className="timeline-event"
            data-tone={event.tone ?? 'paper'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...enter, delay: i * 0.09 }}
          >
            <line className="timeline-event__pin" x1={x} x2={x} y1={axisY} y2={tagY + 10} />
            <circle className="timeline-event__dot" cx={x} cy={axisY} r={5} />
            <Tag x={tagX} y={tagY} text={event.label} tone={event.tone ?? 'paper'} />
            {event.detail && (
              <text className="timeline-event__detail" x={tagX} y={tagY - 16} textAnchor="middle">
                {event.detail}
              </text>
            )}
          </motion.g>
        )
      })}
    </g>
  )
}

function drawVertical(frame: TimelineFrame) {
  const { width, height, margin, axisX, from, to, tagScale } = NARROW
  const bottom = to - margin - 10
  const yOf = (at: number) => from + clamp(at) * (bottom - from)
  const rows = rangeRows(frame.ranges ?? [])
  const textX = axisX + 26
  const chars = Math.floor((width - margin - textX) / (14.5 * 0.6))
  // Labels keep at least this far apart, sliding down when their moments are close.
  let lastY = -Infinity
  const placed = frame.events.map((event) => {
    const y = yOf(event.at)
    const labelY = Math.max(y, lastY + (event.detail ? 50 : 34))
    lastY = labelY
    return { event, y, labelY }
  })

  return (
    <g className="timeline timeline--vertical">
      <TitleTag text={frame.title} width={width} margin={margin} scale={tagScale} />
      <line className="timeline__axis" x1={axisX} x2={axisX} y1={from} y2={bottom} />
      <path className="timeline__head" d={`M ${axisX - 5} ${bottom - 8} L ${axisX} ${bottom + 2} L ${axisX + 5} ${bottom - 8}`} />
      {frame.ends?.map((end, i) => (
        <text key={i} className="timeline__end" x={axisX} y={i === 0 ? from - 10 : height - 4} textAnchor="middle">
          {end}
        </text>
      ))}
      {(frame.ranges ?? []).map((range, r) => {
        const y1 = yOf(range.from)
        const y2 = yOf(range.to)
        const x = axisX - 22 - rows[r] * 22
        return (
          <motion.g
            key={range.id}
            className="timeline-range"
            data-tone={range.tone ?? 'blue'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ ...enter, delay: 0.1 + r * 0.08 }}
          >
            <rect className="timeline-range__band" x={x} y={y1} width={10} height={Math.max(4, y2 - y1)} rx={2} />
            <text
              className="timeline-range__label"
              transform={`translate(${x - 5} ${(y1 + y2) / 2}) rotate(-90)`}
              textAnchor="middle"
            >
              {range.label}
            </text>
          </motion.g>
        )
      })}
      {placed.map(({ event, y, labelY }, i) => {
        const half = ((textWidth(event.label, 12.33) + 16) * tagScale) / 2
        return (
          <motion.g
            key={event.id}
            className="timeline-event"
            data-tone={event.tone ?? 'paper'}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...enter, delay: i * 0.09 }}
          >
            <path className="timeline-event__pin" d={`M ${axisX} ${y} L ${textX - 8} ${labelY}`} />
            <circle className="timeline-event__dot" cx={axisX} cy={y} r={5} />
            <Tag x={textX + half} y={labelY} text={event.label} tone={event.tone ?? 'paper'} scale={tagScale} />
            {event.detail &&
              wrap(event.detail, chars, 1).map((line) => (
                <text key={line} className="timeline-event__detail" x={textX} y={labelY + 28}>
                  {line}
                </text>
              ))}
          </motion.g>
        )
      })}
    </g>
  )
}
