import type { GlyphPath } from '../catalogue/types'

/*
 * Builders for Step tile glyphs, the small isometric pictures in the 84 × 46
 * box under each Step (docs/Design). Each returns paths a Step's `glyph` can
 * spread together.
 */

/** An isometric slab centred on (x, y): its side band and top face, optionally lit in the accent. */
export function slab(x: number, y: number, lit = false): GlyphPath[] {
  return [
    { tone: lit ? 'lit' : 'side', d: `M${x - 13} ${y}v6l13 7.5l13 -7.5v-6l-13 7.5Z` },
    { tone: lit ? 'top-lit' : 'top', d: `M${x} ${y - 7.5}l13 7.5l-13 7.5l-13 -7.5Z` },
  ]
}

/** A small lit hexagon, such as one request. */
export function chip(x: number, y: number): GlyphPath[] {
  return [{ tone: 'lit', d: `M${x - 4} ${y}l4 -2.4l4 2.4v4.6l-4 2.4l-4 -2.4Z` }]
}

/** A lit drum, such as a database, centred at x. */
export function drum(x: number): GlyphPath[] {
  return [
    { tone: 'lit', d: `M${x - 13} 14v18a13 6 0 0 0 26 0v-18a13 6 0 0 1 -26 0Z` },
    { tone: 'top', d: `M${x - 13} 13a13 6 0 1 0 26 0a13 6 0 1 0 -26 0Z` },
  ]
}

/** A bar standing on the baseline at y = 40, h tall. */
export function bar(x: number, h: number, lit = false): GlyphPath {
  return { tone: lit ? 'lit' : 'side', d: `M${x} 40v${-h}h7v${h}Z` }
}

/** A stroked line, in ink or the accent. */
export function line(d: string, lit = false): GlyphPath {
  return { tone: lit ? 'line-lit' : 'line', d }
}

/** The stock glyphs, for Steps whose content gives none. */
export const STOCK_GLYPHS = {
  visual: [...slab(22, 30), ...slab(56, 30), ...slab(56, 21, true)],
  text: [...slab(42, 30), ...slab(42, 21)],
  code: [line('M28 12L17 23L28 34'), line('M56 12L67 23L56 34'), line('M47 10L37 36', true)],
  bank: [line('M14 15l4 4l7 -8', true), line('M34 15h36'), line('M15 28h9v9h-9Z'), line('M34 32h36')],
} satisfies Record<string, readonly GlyphPath[]>
