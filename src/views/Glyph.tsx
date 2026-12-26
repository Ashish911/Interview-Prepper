import type { GlyphPath, GlyphTone } from '../catalogue/types'

const GLYPH_CLASS: Record<GlyphTone, string> = {
  side: 'glyph__side',
  top: 'glyph__top',
  lit: 'glyph__lit',
  'top-lit': 'glyph__top glyph__top--lit',
  line: 'glyph__line',
  'line-lit': 'glyph__line glyph__line--lit',
  dashed: 'glyph__dashed',
}

interface GlyphProps {
  readonly paths: readonly GlyphPath[]
  readonly className: string
  /** The glyph's own 84 × 46 box, unless the picture needs room around it. */
  readonly viewBox?: string
}

/** A Step's tile glyph. Decorative: the tile's text says the same. */
export function Glyph({ paths, className, viewBox = '0 0 84 46' }: GlyphProps) {
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true">
      {paths.map((path, i) => (
        <path key={i} className={GLYPH_CLASS[path.tone]} d={path.d} />
      ))}
    </svg>
  )
}
