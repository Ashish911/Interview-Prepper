import { motion, useReducedMotion } from 'motion/react'
import type { Visual } from '../catalogue/types'
import { EASE_OUT, enter, spring } from '../views/motion'
import { framedVisual } from './framedVisual'
import { IsoBlock, Tag, type Point, type Tone } from './iso'
import '../styles/flow.css'

/** One party in a flow: the app, a cache, the database, a CDN. */
export interface FlowNode {
  /** Stable across frames, so a node slides rather than reappears. */
  readonly id: string
  /** Shown under the block, e.g. "Cache". */
  readonly name: string
  /** A second line under the name, e.g. "Redis". */
  readonly sub?: string
  /** What the node holds right now, on its top face: "v1", "empty". Keep it short. */
  readonly holds?: string
  readonly tone?: Tone
}

/** One message between two nodes. Arrows are numbered in the order given. */
export interface FlowArrow {
  readonly from: string
  readonly to: string
  readonly label: string
  /** Happens outside the request or later: drawn dashed. */
  readonly later?: boolean
  readonly tone?: Tone
}

/** What the flow shows for one Step. */
export interface FlowFrame {
  /** Names what is shown, e.g. "Cache-aside: miss". */
  readonly title: string
  /** Left to right, at most five. */
  readonly nodes: readonly FlowNode[]
  /** At most four, so their labels each get a row. */
  readonly arrows: readonly FlowArrow[]
  readonly caption: string
}

interface FlowLayout {
  readonly width: number
  readonly height: number
  readonly margin: number
  /** Block footprint and height, in world units. */
  readonly cube: number
  readonly blockH: number
  /** Screen y of each block's footprint centre. */
  readonly baseY: number
  /** Vertical gap between arrow label rows. */
  readonly rowGap: number
  readonly tagScale: number
}

const WIDE: FlowLayout = { width: 640, height: 340, margin: 16, cube: 56, blockH: 40, baseY: 258, rowGap: 32, tagScale: 1 }
/** Narrower and taller relative to its width, with bigger text, so a phone can read it. */
const NARROW: FlowLayout = { width: 420, height: 336, margin: 8, cube: 42, blockH: 30, baseY: 250, rowGap: 34, tagScale: 1.2 }

const COS30 = Math.cos(Math.PI / 6)

/** The world point at ground level that lands on screen point (sx, sy). */
function ground(sx: number, sy: number): [number, number] {
  const a = sx / COS30
  return [(a + 2 * sy) / 2, (2 * sy - a) / 2]
}

function describe(frame: FlowFrame) {
  const names = new Map(frame.nodes.map((n) => [n.id, n.name]))
  const nodes = frame.nodes.map((n) => (n.holds ? `${n.name} (holds ${n.holds})` : n.name)).join(', ')
  const arrows = frame.arrows.map(
    (a, i) => `${i + 1}: ${names.get(a.from)} to ${names.get(a.to)}, ${a.label}${a.later ? ' (later)' : ''}.`,
  )
  return [`${frame.title}. ${nodes}.`, ...arrows, frame.caption].join(' ')
}

/**
 * Builds the cache-flow visual for a Topic: the parties to a request in a row,
 * each showing what it holds, with numbered arrows for the messages between
 * them. Solid arrows happen in the request; dashed ones happen later. Frames
 * are keyed by Step id; Steps sharing the visual animate from one to the next.
 */
export function cacheFlowVisual(frames: Readonly<Record<string, FlowFrame>>): Visual {
  return framedVisual(frames, {
    idPrefix: 'flow',
    label: (frame) => `${frame.title} flow visual`,
    describe,
    viewBox: (narrow) => {
      const { width, height } = narrow ? NARROW : WIDE
      return { x: 0, y: 0, width, height }
    },
    draw: (frame, narrow) => drawFlow(frame, narrow ? NARROW : WIDE),
  })
}

function drawFlow(frame: FlowFrame, layout: FlowLayout) {
  const { width, margin, cube, blockH, baseY, rowGap, tagScale } = layout
  const pitch = (width - 2 * margin) / frame.nodes.length
  const centreX = new Map(frame.nodes.map((n, i) => [n.id, margin + pitch * (i + 0.5)]))
  // The top vertex of every block: where arrows leave and arrive.
  const topY = baseY - cube / 2 - blockH

  const arrows = frame.arrows.flatMap((arrow, i) => {
    const fromX = centreX.get(arrow.from)
    const toX = centreX.get(arrow.to)
    if (fromX === undefined || toX === undefined) return []
    const apexY = topY - 34 - i * rowGap
    // Fan the arrows' ends out a little, so arrows sharing a node stay apart.
    const spread = (i - (frame.arrows.length - 1) / 2) * 6
    const { line, head, midX } =
      fromX === toX ? loop(fromX, topY - 4, apexY) : arc(fromX + spread, toX + spread, topY - 4, apexY)
    const text = `${i + 1} ${arrow.label}`
    const half = ((text.length * 7.4 + 16) * tagScale) / 2
    const labelX = Math.min(Math.max(midX, half + 4), width - half - 4)
    return [{ arrow, key: `${arrow.from}>${arrow.to}:${arrow.label}`, i, line, head, text, labelX, apexY }]
  })

  return (
    // Crowded: too little room per node for full-size names under the blocks.
    <g className="flow" data-crowded={pitch < 110 ? 'true' : undefined}>
      {frame.nodes.map((node) => {
        const x = centreX.get(node.id)!
        const [wx, wy] = ground(x, baseY)
        return (
          <motion.g key={node.id} className="flow-node" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={enter}>
            <IsoBlock
              at={[wx - cube / 2, wy - cube / 2, 0]}
              w={cube}
              d={cube}
              h={blockH}
              tone={node.tone ?? 'paper'}
              label={node.holds}
              className="flow-node__block"
            />
            {/* What the node holds just changed: a ring pulses off its top face. */}
            {node.holds && (
              <motion.ellipse
                key={node.holds}
                className="flow-node__pulse"
                cx={x}
                cy={baseY - blockH}
                rx={cube * 0.95}
                ry={cube * 0.5}
                initial={{ opacity: 0.9, scale: 0.55 }}
                animate={{ opacity: 0, scale: 1.3 }}
                transition={{ duration: 0.9, ease: EASE_OUT }}
              />
            )}
            {/* Moved as one, so the name glides with its block when the row re-flows. */}
            <g className="flow-node__plate" style={{ transform: `translate(${x}px, ${baseY + cube / 2}px)` }}>
              <text className="flow-node__name" y={20} textAnchor="middle">
                {node.name}
              </text>
              {node.sub && (
                <text className="flow-node__sub" y={36} textAnchor="middle">
                  {node.sub}
                </text>
              )}
            </g>
          </motion.g>
        )
      })}

      {/* Every line first, then every label, so no line crosses a label. Each
          arrow draws itself in turn, numbered order, and in-request arrows
          keep carrying a packet along. */}
      {arrows.map(({ arrow, key, i, line, head }) => {
        const delay = i * STAGGER
        return (
          <g key={key} className="flow-arrow" data-tone={arrow.tone} data-later={arrow.later ? 'true' : undefined}>
            <motion.path
              className="flow-arrow__line"
              d={line}
              // A dashed line keeps its dashes: it fades in rather than drawing.
              initial={arrow.later ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
              animate={arrow.later ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
              transition={{ duration: DRAW, ease: EASE_OUT, delay }}
            />
            <motion.path
              className="flow-arrow__head"
              d={head}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, delay: delay + DRAW * 0.8 }}
            />
            {!arrow.later && <Packet path={line} delay={delay + DRAW} />}
          </g>
        )
      })}
      {arrows.map(({ arrow, key, i, text, labelX, apexY }) => (
        <motion.g
          key={key}
          className="flow-arrow"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...spring, delay: i * STAGGER + DRAW * 0.5 }}
        >
          <Tag x={labelX} y={apexY} text={text} className="flow-arrow__label" tone={arrow.tone} scale={tagScale} />
        </motion.g>
      ))}

      <Tag
        x={width - ((frame.title.length * 7.4 + 16) * tagScale) / 2 - margin}
        y={22}
        text={frame.title}
        tone="violet"
        className="tag--strong"
        scale={tagScale}
      />
    </g>
  )
}

/** Each arrow starts this long after the one before, and takes DRAW to draw. */
const STAGGER = 0.22
const DRAW = 0.45

/** A dot travelling along an arrow, over and over. None under reduced motion. */
function Packet({ path, delay }: { path: string; delay: number }) {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>
      <circle className="flow-packet" r={3.2}>
        <animateMotion dur="2.2s" repeatCount="indefinite" path={path} />
      </circle>
    </motion.g>
  )
}

/** A message between two nodes: a curve over the row, peaking at `apexY`. */
function arc(fromX: number, toX: number, y: number, apexY: number) {
  // Leave and arrive a little off centre, so a request and its reply don't overlap.
  const lean = fromX < toX ? 8 : -8
  const start = { x: fromX + lean, y }
  const end = { x: toX + lean, y }
  // A quadratic curve peaks halfway to its control point.
  const control = { x: (start.x + end.x) / 2, y: 2 * apexY - y }
  return {
    line: `M ${start.x} ${y} Q ${control.x} ${control.y} ${end.x} ${y}`,
    head: arrowHead(control, end),
    midX: control.x,
  }
}

/** A node's message to itself: a loop above it, peaking at `apexY`. */
function loop(x: number, y: number, apexY: number) {
  // A cubic curve peaks three quarters of the way to its control points.
  const peak = y + ((apexY - y) * 4) / 3
  const out = { x: x - 44, y: peak }
  const back = { x: x + 44, y: peak }
  const end = { x: x + 12, y }
  return {
    line: `M ${x - 12} ${y} C ${out.x} ${out.y} ${back.x} ${back.y} ${end.x} ${y}`,
    head: arrowHead(back, end),
    midX: x,
  }
}

/** Two short strokes at `tip`, pointing along the curve's final direction. */
function arrowHead(control: Point, tip: Point) {
  const angle = Math.atan2(tip.y - control.y, tip.x - control.x)
  const wing = (turn: number) => {
    const a = angle + Math.PI - turn
    return `${(tip.x + 9 * Math.cos(a)).toFixed(1)} ${(tip.y + 9 * Math.sin(a)).toFixed(1)}`
  }
  return `M ${wing(0.45)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L ${wing(-0.45)}`
}

