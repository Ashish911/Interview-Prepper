/**
 * The isometric block the Section cards are drawn with. World space: x runs
 * down-right, y runs down-left, z runs up. Faces are coloured by CSS, from a
 * block's `data-tone`, so the art follows the light and dark themes.
 */
const COS30 = Math.cos(Math.PI / 6)

const iso = (x: number, y: number, z = 0) => ({ x: (x - y) * COS30, y: (x + y) * 0.5 - z })

const points = (...ps: { x: number; y: number }[]) => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

export type Tone = 'blue' | 'green' | 'rose' | 'orange' | 'violet' | 'paper' | 'muted'

interface IsoBlockProps {
  /** World position of the block's back-bottom corner. */
  readonly at: readonly [number, number, number]
  /** Size along x, y and z. */
  readonly w: number
  readonly d: number
  readonly h: number
  readonly tone: Tone
}

/** A box: its top, left and right faces, placed by a CSS transform. */
export function IsoBlock({ at, w, d, h, tone }: IsoBlockProps) {
  const origin = iso(...at)
  return (
    <g className="iso-block" data-tone={tone} style={{ transform: `translate(${origin.x}px, ${origin.y}px)` }}>
      <polygon className="iso-face iso-face--left" points={points(iso(0, d), iso(w, d), iso(w, d, h), iso(0, d, h))} />
      <polygon className="iso-face iso-face--right" points={points(iso(w, 0), iso(w, d), iso(w, d, h), iso(w, 0, h))} />
      <polygon className="iso-face iso-face--top" points={points(iso(0, 0, h), iso(w, 0, h), iso(w, d, h), iso(0, d, h))} />
    </g>
  )
}
