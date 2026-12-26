// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// (ModulePage.thumb) so the next design drop diffs cleanly. stepGlyph() below is its typed way in.
import type { GlyphPath, GlyphTone } from '../../catalogue/types'
import type { DesignVisual } from './StepScene'

/* a small drawing of each step, made from the same data as the big one */
function thumb(v) {
  const L = (d, a) => ({ c: 'gl' + (a ? ' gr' : ''), d }), B = (x, y, h) => [{ c: h ? 'gh' : 'gb', d: `M${x - 11} ${y}v5.500l11 6.300l11 -6.300v-5.500l-11 6.300Z` }, { c: h ? 'gt gh2' : 'gt', d: `M${x} ${y - 6.3}l11 6.300l-11 6.300l-11 -6.300Z` }], T = (x, y, h) => [{ c: h ? 'gh' : 'gb', d: `M${x} ${y - 6.3}l11 6.300v5.500l-11 6.300l-11 -6.300v-5.500Z` }], Y = (x, y, h) => [{ c: h ? 'gh' : 'gb', d: `M${x - 10} ${y - 4}v11a10 4.600 0 0 0 20 0v-11Z` }, { c: 'gt', d: `M${x - 10} ${y - 4}a10 4.600 0 1 0 20 0a10 4.600 0 1 0 -20 0Z` }], U = (x, y, h) => [{ c: h ? 'gh' : 'gb', d: `M${x - 6} ${y + 9}c0 -13 12 -13 12 0ZM${x - 4.500} ${y - 4}a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0Z` }], R = (x, y, w, h, a) => ({ c: a ? 'gh' : 'gb', d: `M${x} ${y}h${w}v${h}h${-w}Z` });
  if (v.k === 'nodes') { const N = v.nodes.slice(0, 4), n = N.length, bad = v.nodes.findIndex((q) => q.tone === 'rose'), last = v.arrows[v.arrows.length - 1], h = bad >= 0 ? bad : last ? v.nodes.findIndex((q) => q.id === last.to) : 0, P = N.map((_, i) => [14 + (i * 56) / Math.max(1, n - 1), 11 + (i * 20) / Math.max(1, n - 1)]); return [L('M' + P[0].join(' ') + 'L' + P[n - 1].join(' ')), ...P.flatMap(([x, y], i) => { const a = (N[i].name + ' ' + (N[i].sub || '')).toLowerCase(); return /user|client|viewer|shopper|browser|sender|rider|attack|customer|author|phone/.test(a) ? U(x, y + 2, i === h) : /db|database|postgres|store|shard|replica|primary|s3|origin|dynamo|row|cassandra|table/.test(a) ? Y(x, y, i === h) : /balancer|gateway|router|edge|cdn|proxy|dns|registry/.test(a) ? T(x, y, i === h) : B(x, y, i === h); })]; }
  if (v.k === 'items') { const n = Math.min(5, v.items.length), g = 40 / n; return v.items.slice(0, n).flatMap((q, i) => [R(8, 4 + i * g, Math.min(8, g - 2), Math.min(8, g - 2), q.markTone ? q.markTone !== 'rose' : i === 0), L(`M24 ${4 + i * g + Math.min(8, g - 2) / 2}h${[44, 34, 50, 30, 40][(i + q.name.length) % 5]}`)]); }
  if (v.k === 'versus') { const n = v.rows.length, g = 38 / n; return v.rows.flatMap((r, i) => [0, 1].map((k) => { const w = r.win === k ? 26 : r.win != null ? 13 : 19; return R((k ? 60 : 22) - w / 2, 4 + i * g, w, g - 2, r.win === k); })); }
  if (v.k === 'layers') { const y = v.layers.slice(-5), n = y.length, g = 38 / n; return y.flatMap((q, i) => { const w = 18 + 34 * (q.size == null ? 1 : q.size); return [R(42 - w / 2, 42 - (i + 1) * g + 2, w, g - 2.5, q.focus || (!y.some((z) => z.focus) && i === n - 1))]; }); }
  if (v.k === 'bars') { const b = v.bars, hi = Math.max(...b.map((q) => q.value)), lo = Math.min(...b.map((q) => q.value).filter((q) => q > 0)), n = b.length, g = 68 / n, top = b.findIndex((q) => q.value === hi); return b.map((q, i) => { const h = v.scale === 'log' && q.value > 0 ? 6 + ((Math.log10(q.value) - Math.log10(lo)) / Math.max(0.3, Math.log10(hi) - Math.log10(lo))) * 32 : Math.max(2, (q.value / hi) * 38); return R(8 + i * g, 43 - h, g - 5, h, i === top); }); }
  if (v.k === 'lane') { const r = (v.ranges || [])[0]; return [L('M6 26H78'), ...(r ? [{ c: 'gh', d: `M${6 + r.from * 72} 21h${Math.max(4, (r.to - r.from) * 72)}v10h${-Math.max(4, (r.to - r.from) * 72)}Z` }] : []), ...v.events.map((e, i) => ({ c: !r && i === v.events.length - 1 ? 'gh' : 'gb', d: `M${6 + e.at * 72 - 5} 26a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z` }))]; }
  if (v.k === 'loop') { const q = v.frames[v.at || 0], S = q.stack.length, o = []; for (let i = 0; i < Math.max(1, S); i++) o.push(R(6, 33 - i * 9, 20, 7, i === S - 1)); [q.tasks, q.microtasks].forEach((l, k) => { for (let i = 0; i < 3; i++) o.push(R(42 + i * 12, 10 + k * 16, 10, 10, i < l.length)); }); return o; }
  if (v.k === 'code' && v.src) { const l = v.src.split('\n'), hot = v.w ? v.w[0][0] : [], a = l.length > 7 ? pickLines(l, hot) : l.map((_, i) => i), g = Math.min(6.4, 42 / a.length), m = Math.max(34, ...a.map((i) => l[i].length)); return a.filter((i) => l[i].trim()).map((i) => { const x = l[i].search(/\S/), y = a.indexOf(i); return { c: hot.includes(i + 1) ? 'gh gz' : 'gb gz', d: `M${(6 + (x / m) * 72).toFixed(1)} ${(3 + y * g).toFixed(1)}h${Math.max(5, ((l[i].trim().length) / m) * 72).toFixed(1)}v${(g * 0.56).toFixed(1)}h${-Math.max(5, ((l[i].trim().length) / m) * 72).toFixed(1)}Z` }; }); }
  if (v.k === 'evict') return [0, 1, 2, 3].flatMap((i) => T(12 + i * 15, 12 + i * 5, i === (v.leaving ? 3 : 0))).concat(v.leaving ? [{ c: 'gg', d: 'M74 26l8 4.600v6l-8 4.600l-8 -4.600v-6Z' }] : []);
  return [L('M26 10L12 23L26 36M58 10L72 23L58 36'), L('M48 7L36 39', true)];
}

function pickLines(l, hot) { const at = Math.max(0, Math.min(l.length - 7, (hot[0] || 1) - 3)); return Array.from({ length: 7 }, (_, i) => at + i); }

/** The design's glyph classes, as the app's glyph tones. */
const TONE: Record<string, GlyphTone> = { gb: 'side', gt: 'top', gh: 'lit', 'gt gh2': 'top-lit', gl: 'line', 'gl gr': 'line-lit', gg: 'dashed', 'gb gz': 'side', 'gh gz': 'lit' }

/** A Step's tile glyph, drawn from the same data as its picture, as docs/Design does. */
export function stepGlyph(v: DesignVisual): GlyphPath[] {
  return thumb(v).map((q: { c: string; d: string }) => ({ tone: TONE[q.c] ?? 'side', d: q.d }))
}
