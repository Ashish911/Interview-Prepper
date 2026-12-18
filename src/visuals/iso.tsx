import type { CSSProperties, ReactNode } from 'react'

/**
 * Isometric drawing primitives shared by the visuals. World space: x runs
 * down-right, y runs down-left, z runs up. Faces are coloured by CSS, from a
 * block's `data-tone`, so the visuals follow the light and dark themes.
 */
const COS30 = Math.cos(Math.PI / 6)

export interface Point {
  readonly x: number
  readonly y: number
}

export function iso(x: number, y: number, z = 0): Point {
  return { x: (x - y) * COS30, y: (x + y) * 0.5 - z }
}

/** The world point at ground level (z = 0) that lands on screen point (sx, sy). */
export function ground(sx: number, sy: number): readonly [number, number, number] {
  const a = sx / COS30
  return [(a + 2 * sy) / 2, (2 * sy - a) / 2, 0]
}

/**
 * Where to put a square block of footprint `size` so that, raised by `z`, its
 * footprint centre lands on screen point (sx, sy - z).
 */
export function centredAt(sx: number, sy: number, size: number, z = 0): [number, number, number] {
  const [x, y] = ground(sx, sy)
  return [x - size / 2, y - size / 2, z]
}

const points = (...ps: Point[]) => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

export type Tone = 'blue' | 'green' | 'rose' | 'orange' | 'violet' | 'paper' | 'muted'

interface BoxProps {
  /** Size along x, y and z. */
  readonly w: number
  readonly d: number
  readonly h: number
}

/** A box with its back-bottom corner at the origin: top, left and right faces. */
export function IsoBox({ w, d, h }: BoxProps) {
  return (
    <>
      <polygon className="iso-face iso-face--left" points={points(iso(0, d), iso(w, d), iso(w, d, h), iso(0, d, h))} />
      <polygon className="iso-face iso-face--right" points={points(iso(w, 0), iso(w, d), iso(w, d, h), iso(w, 0, h))} />
      <polygon className="iso-face iso-face--top" points={points(iso(0, 0, h), iso(w, 0, h), iso(w, d, h), iso(0, d, h))} />
    </>
  )
}

interface IsoBlockProps extends BoxProps {
  /** World position of the block's origin. */
  readonly at: readonly [number, number, number]
  readonly tone: Tone
  readonly label?: string
  readonly sublabel?: string
  /** Where the label goes: the top face, or skewed onto the front-left face. */
  readonly labelOn?: 'top' | 'side'
  readonly className?: string
  readonly style?: CSSProperties
  readonly children?: ReactNode
}

/**
 * A positioned box. Its position is a CSS transform, so moving a block between
 * renders animates it; keep the same React key for the same thing.
 */
export function IsoBlock({
  at,
  w,
  d,
  h,
  tone,
  label,
  sublabel,
  labelOn = 'top',
  className,
  style,
  children,
}: IsoBlockProps) {
  const origin = iso(...at)
  const centre = iso(w / 2, d / 2, h)
  const labelY = centre.y
  // The front-left face runs along x: shear text by the x axis's slope so it lies on it.
  const side = iso(w / 2, d, h / 2)
  return (
    <g
      className={className ? `iso-block ${className}` : 'iso-block'}
      data-tone={tone}
      style={{ ...style, transform: `translate(${origin.x}px, ${origin.y}px)` }}
    >
      <g className="iso-block__body">
        <IsoBox w={w} d={d} h={h} />
        {label && labelOn === 'side' && (
          <text
            className="iso-label"
            transform={`matrix(${COS30} 0.5 0 1 ${side.x} ${side.y})`}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {label}
          </text>
        )}
        {label && labelOn === 'top' && (
          <text className="iso-label" x={centre.x} y={sublabel ? labelY - 6 : labelY} textAnchor="middle" dominantBaseline="middle">
            {label}
          </text>
        )}
        {sublabel && (
          <text className="iso-sublabel" x={centre.x} y={labelY + 12} textAnchor="middle" dominantBaseline="middle">
            {sublabel}
          </text>
        )}
        {children}
      </g>
    </g>
  )
}

interface TagProps {
  readonly x: number
  readonly y: number
  readonly text: string
  readonly tone?: Tone | 'ink'
  readonly className?: string
  /** Grows the tag about its centre, to keep it readable in a scaled-down scene. */
  readonly scale?: number
}

/** A square HUD label: a dark plate with a hairline border. */
export function Tag({ x, y, text, tone = 'paper', className, scale = 1 }: TagProps) {
  const width = Math.max(28, text.length * 7.4 + 16)
  return (
    <g
      className={className ? `tag ${className}` : 'tag'}
      data-tone={tone}
      transform={`translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}`}
    >
      <rect className="tag__body" x={-width / 2} y={-10} width={width} height={20} rx={2} />
      <text className="tag__text" x={0} y={0.5} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  )
}

/** The faint isometric grid the scenes are drawn on. */
export function IsoGrid({ width, height, id }: { width: number; height: number; id: string }) {
  return (
    <>
      <defs>
        <pattern id={id} width={34.64} height={20} patternUnits="userSpaceOnUse">
          <path className="iso-grid" d="M0 10 L17.32 0 L34.64 10 L17.32 20 Z" />
        </pattern>
      </defs>
      <rect width={width} height={height} fill={`url(#${id})`} />
    </>
  )
}
