import type { Visual, VisualProps } from '../catalogue/types'
import { IsoBlock, IsoGrid, iso, type Tone } from './iso'
import { useNarrowStage } from './useNarrowStage'

export type LoopPhase = 'task' | 'microtasks' | 'render'

/** What the event loop scene shows for one Step. */
export interface LoopFrame {
  /** 1-based line of the program that is running, if any. */
  readonly line?: number
  /** Call stack frames, bottom first. */
  readonly stack: readonly string[]
  /** Work the host is doing for us, such as a running timer. */
  readonly webApis: readonly string[]
  readonly microtasks: readonly string[]
  readonly tasks: readonly string[]
  readonly console: readonly string[]
  readonly phase: LoopPhase
  readonly caption: string
}

const PHASES: readonly { id: LoopPhase; label: string; short: string }[] = [
  { id: 'task', label: 'Run a task', short: 'Task' },
  { id: 'microtasks', label: 'Drain microtasks', short: 'Microtasks' },
  { id: 'render', label: 'Render', short: 'Render' },
]

/** Where everything goes: side by side when there is room, stacked when not. */
interface SceneLayout {
  readonly width: number
  readonly height: number
  readonly phase: { readonly width: number; readonly pitch: number; readonly short: boolean }
  readonly programTop: number
  readonly stackTitleY: number
  /** Origin of the call stack tower. */
  readonly tower: { readonly x: number; readonly y: number }
  readonly lane: { readonly x: number; readonly width: number; readonly ys: readonly number[] }
}

const LINE_H = 22
/** The bottom of the program card: its lines plus padding. */
const programBottom = (top: number, lines: number) => top + lines * LINE_H + 20

/** Program on top, then the call stack on the left beside the four lanes. */
function wideLayout(lines: number): SceneLayout {
  const programTop = 60
  return {
    width: 600,
    height: 470,
    phase: { width: 170, pitch: 196, short: false },
    programTop,
    stackTitleY: programBottom(programTop, lines) + 30,
    tower: { x: 92, y: 330 },
    lane: { x: 300, width: 286, ys: [188, 258, 328, 398] },
  }
}

/** Everything in one column: program, call stack, then the four lanes. */
function compactLayout(lines: number): SceneLayout {
  const programTop = 56
  const stackTitleY = programBottom(programTop, lines) + 30
  const towerY = stackTitleY + 68
  const firstLane = towerY + 162
  const ys = [0, 1, 2, 3].map((i) => firstLane + i * 70)
  return {
    width: 380,
    height: ys[3] + 66,
    phase: { width: 100, pitch: 126, short: true },
    programTop,
    stackTitleY,
    tower: { x: 149, y: towerY },
    lane: { x: 14, width: 352, ys },
  }
}

interface LaneProps {
  readonly x: number
  readonly width: number
  readonly y: number
  readonly title: string
  readonly items: readonly string[]
  readonly tone: Tone
  readonly empty: string
}

/** A labelled track of chips: a queue, the Web APIs, or the console. */
function Lane({ x, width: laneWidth, y, title, items, tone, empty }: LaneProps) {
  const widths = items.map((item) => item.length * 7.6 + 22)
  const lefts = widths.map((_, i) => 14 + widths.slice(0, i).reduce((sum, w) => sum + w + 8, 0))
  return (
    <g transform={`translate(${x} ${y})`}>
      <text className="lane__title" x={0} y={0}>
        {title}
      </text>
      <rect className="lane__track" x={0} y={10} width={laneWidth} height={44} rx={10} />
      {items.length === 0 && (
        <text className="lane__empty" x={laneWidth / 2} y={33} textAnchor="middle" dominantBaseline="middle">
          {empty}
        </text>
      )}
      {items.map((item, i) => {
        const width = widths[i]
        return (
          <g key={`${item}-${i}`} className="chip" data-tone={tone} transform={`translate(${lefts[i]} 18)`}>
            <rect className="chip__shadow" x={1.5} y={2.5} width={width} height={28} rx={8} />
            <rect className="chip__body" width={width} height={28} rx={8} />
            <text className="chip__text" x={width / 2} y={14.5} textAnchor="middle" dominantBaseline="middle">
              {item}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function describe(frame: LoopFrame) {
  const list = (items: readonly string[]) => (items.length ? items.join(', ') : 'empty')
  return [
    `Phase: ${PHASES.find((p) => p.id === frame.phase)?.label}.`,
    frame.line ? `Running line ${frame.line}.` : '',
    `Call stack (top last): ${list(frame.stack)}.`,
    `Web APIs: ${list(frame.webApis)}.`,
    `Microtask queue: ${list(frame.microtasks)}.`,
    `Task queue: ${list(frame.tasks)}.`,
    `Console: ${list(frame.console)}.`,
    frame.caption,
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * Builds the event loop visual for a Topic: the program with its running line,
 * the call stack as a tower of slabs, the host's Web APIs, the microtask and
 * task queues, and the console. Frames are keyed by Step id.
 */
export function eventLoopVisual(program: readonly string[], frames: Readonly<Record<string, LoopFrame>>): Visual {
  const wide = wideLayout(program.length)
  const compact = compactLayout(program.length)

  function EventLoopScene({ step }: VisualProps) {
    const [figure, narrow] = useNarrowStage<HTMLElement>()
    const frame = frames[step.id]
    if (!frame) return null
    const layout = narrow ? compact : wide
    const { width, height, phase: pill, lane, programTop } = layout
    const slab = { w: 150, d: 56, h: 26 }
    const towerBase = layout.tower

    return (
      <figure ref={figure} className={narrow ? 'visual visual--compact' : 'visual'} aria-label="Event loop visual">
        <svg viewBox={`0 0 ${width} ${height}`} className="visual__svg" role="img" aria-labelledby={`loop-desc-${step.id}`}>
          <desc id={`loop-desc-${step.id}`}>{describe(frame)}</desc>
          <IsoGrid width={width} height={height} id="loop-grid" />

          {/* The loop's three phases, current one highlighted. */}
          <g transform="translate(14 14)">
            {PHASES.map((phase, i) => (
              <g key={phase.id} transform={`translate(${i * pill.pitch} 0)`} className="phase" data-current={phase.id === frame.phase}>
                <rect className="phase__shadow" x={1.5} y={2.5} width={pill.width} height={30} rx={15} />
                <rect className="phase__body" width={pill.width} height={30} rx={15} />
                <text className="phase__text" x={pill.width / 2} y={15.5} textAnchor="middle" dominantBaseline="middle">
                  {i + 1}. {pill.short ? phase.short : phase.label}
                </text>
                {i < PHASES.length - 1 && (
                  <path
                    className="phase__arrow"
                    d={`M${pill.width + 4} 15 h${pill.pitch - pill.width - 8} m-6 -5 l6 5 l-6 5`}
                  />
                )}
              </g>
            ))}
          </g>

          {/* The program, with the running line marked. */}
          <g transform={`translate(14 ${programTop})`}>
            <rect className="program__card" width={width - 28} height={program.length * LINE_H + 20} rx={10} />
            {program.map((line, i) => (
              <g key={i} transform={`translate(0 ${10 + i * LINE_H})`} data-current={frame.line === i + 1} className="program__line">
                <rect className="program__highlight" x={4} y={0} width={width - 36} height={LINE_H} rx={5} />
                <text className="program__number" x={14} y={11.5} dominantBaseline="middle">
                  {i + 1}
                </text>
                <text className="program__code" x={32} y={11.5} dominantBaseline="middle">
                  {line}
                </text>
              </g>
            ))}
          </g>

          {/* The call stack: one slab per frame, newest on top. */}
          <text className="lane__title" x={14} y={layout.stackTitleY}>
            Call stack
          </text>
          <g transform={`translate(${towerBase.x} ${towerBase.y})`}>
            <IsoBlock at={[-12, -12, -14]} w={slab.w + 24} d={slab.d + 24} h={14} tone="paper" className="iso-block--platform" />
            {frame.stack.length === 0 && (
              <text className="lane__empty" x={iso(slab.w / 2, slab.d / 2).x} y={iso(slab.w / 2, slab.d / 2).y} textAnchor="middle">
                empty
              </text>
            )}
            {frame.stack.map((name, i) => (
              <IsoBlock
                key={`${name}-${i}`}
                at={[0, 0, i * (slab.h + 4)]}
                w={slab.w}
                d={slab.d}
                h={slab.h}
                tone={i === frame.stack.length - 1 ? 'green' : 'blue'}
                label={name}
                labelOn="side"
                className="stack-frame"
              />
            ))}
          </g>

          <Lane x={lane.x} width={lane.width} y={lane.ys[0]} title="Web APIs (host)" items={frame.webApis} tone="violet" empty="nothing pending" />
          <Lane x={lane.x} width={lane.width} y={lane.ys[1]} title="Microtask queue" items={frame.microtasks} tone="green" empty="empty" />
          <Lane x={lane.x} width={lane.width} y={lane.ys[2]} title="Task queue" items={frame.tasks} tone="orange" empty="empty" />
          <Lane x={lane.x} width={lane.width} y={lane.ys[3]} title="Console" items={frame.console} tone="paper" empty="nothing logged yet" />
        </svg>
        <figcaption className="visual__caption">{frame.caption}</figcaption>
      </figure>
    )
  }
  return EventLoopScene
}
