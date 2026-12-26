import type { GlyphPath, Step } from '../catalogue/types'
import { designOf } from './scene/designedVisual'
import { stepGlyph } from './scene/thumb'

/*
 * The stock Step tile glyphs, the small isometric pictures in the 84 × 46 box
 * under each Step (docs/Design), for Steps whose content gives none.
 */

/** An isometric slab centred on (x, y): its side band and top face, optionally lit in the accent. */
function slab(x: number, y: number, lit = false): GlyphPath[] {
  return [
    { tone: lit ? 'lit' : 'side', d: `M${x - 13} ${y}v6l13 7.5l13 -7.5v-6l-13 7.5Z` },
    { tone: lit ? 'top-lit' : 'top', d: `M${x} ${y - 7.5}l13 7.5l-13 7.5l-13 -7.5Z` },
  ]
}

/** The stock glyphs, for Steps whose content gives none (code always draws its own). */
const STOCK_GLYPHS = {
  visual: [...slab(22, 30), ...slab(56, 30), ...slab(56, 21, true)],
  text: [...slab(42, 30), ...slab(42, 21)],
} satisfies Record<string, readonly GlyphPath[]>

/** A Step's tile glyph: its own, else one drawn from its picture's data (docs/Design), else a stock one. */
export function glyphOf(step: Step): readonly GlyphPath[] {
  if (step.glyph) return step.glyph
  const v = designOf(step)
  if (v) return stepGlyph(v)
  return step.illustration ? STOCK_GLYPHS.visual : STOCK_GLYPHS.text
}
