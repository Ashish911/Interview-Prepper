// Regenerates the parts of the app that are ported verbatim from a docs/Design
// export ("Interview-Prepper.html"). Run from the repo root:
//
//   node scripts/design/port.mjs "docs/Design/Interview-Prepper.html"
//
// It finds each block by the design's own marker comments, so a new export
// with the same layout regenerates cleanly; then review the diff.
import { readFileSync, writeFileSync } from 'node:fs'

const exportPath = process.argv[2]
if (!exportPath) throw new Error('usage: node scripts/design/port.mjs <export.html>')
const html = readFileSync(exportPath, 'utf8')

/** The text from `start` up to (not including) `end`, searching from `from`. */
function between(start, end, from = 0) {
  const a = html.indexOf(start, from)
  if (a < 0) throw new Error('marker not found: ' + start)
  const b = html.indexOf(end, a + start.length)
  if (b < 0) throw new Error('marker not found: ' + end)
  return html.slice(a, b)
}
const write = (path, text) => {
  writeFileSync(path, text)
  console.log('wrote', path)
}

// ---------- the lesson data ----------
const lessonsSrc = between('const LESSONS = [', '];\n</script>').replace('const LESSONS = ', '') + ']'
// The data is a JavaScript literal, not JSON. Evaluating it is fine only
// because the export is our own design file: never point this at anything else.
const LESSONS = new Function('return ' + lessonsSrc)()

// ---------- src/visuals/scene/moduleScenes.ts: ModuleScene.m_lb() to m_scale() ----------
{
  const cls = html.indexOf('class ModuleScene extends DCLogic')
  let src = between('/* ---------- 02 Load Balancing ---------- */', 'topics() {', cls)
  const reps = [
    [/this\.nd\.bind\(this\)/g, 'nd'],
    [/this\.(rows|pc|num|clamp|words|chart|bars|geo|queue)\(/g, '$1('],
    [/this\.land\(\)/g, 'land()'],
    [/this\.landP/g, 'landP'],
    [/this\.landD/g, 'landD'],
    [/^m_(\w+)\(\) \{/gm, 'function m_$1(): ModuleSceneDef {'],
    [/^land\(\) \{/m, 'function land(): number[][] {'],
    [/^geo\(lon, lat\) \{/m, 'function geo(lon: number, lat: number) {'],
  ]
  for (const [a, b] of reps) src = src.replace(a, b)
  const left = src.match(/this\.[A-Za-z_]+/g)
  if (left) throw new Error('moduleScenes: left over ' + [...new Set(left)])
  const ids = [...src.matchAll(/^function m_(\w+)/gm)].map((m) => m[1])
  write(
    'src/visuals/scene/moduleScenes.ts',
    `/* eslint-disable no-unused-vars */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly. Its exports below are typed.
import { bars, chart, clamp, nd, num, pc, rows, words, type Bag, type Controls, type Spec } from './engine'

/*
 * One playable simulation for each System Design Module, from docs/Design
 * ("Interview-Prepper": ModuleScene.m_lb() to m_iv(), and m_scale() for the
 * Scaling card). Each is a set of starting settings, the settings each Topic
 * opens it in (\`tp\`, by Topic), and a function that turns settings into what
 * to draw. Ported as close to the design as TypeScript allows, so later design
 * drops diff cleanly. Numbers are illustrative.
 */

export interface ModuleSceneDef {
  /** Starting settings. */
  readonly s: Bag
  /** Settings for the Module page's hero, when not the starting ones. */
  readonly s0?: Bag
  /** Settings to open the scene in for each Topic, in study order. */
  readonly tp?: readonly (Bag | null)[]
  readonly f: (s: Bag, c: Controls, put: (o: Bag) => void) => Spec
}

let landD: number[][] | undefined
let landP: string | undefined


${src.trim()}

/** Every Module's scene, by the design's short name for the Module. */
export const MODULE_SCENES: Readonly<Record<string, ModuleSceneDef>> = {
${ids.map((i) => `  ${i}: m_${i}(),`).join('\n')}
}
`,
  )
}

// ---------- src/visuals/scene/stepSceneLogic.ts: StepScene's own methods ----------
{
  const src = between('rules() {', '\n}\n\n/* ---------- Page: all 24 modules', html.indexOf('class StepScene extends DCLogic'))
  const rv = src.indexOf('renderVals() {')
  const end = src.indexOf('none = {')
  const fix = (s) =>
    s
      .replace(/this\.clamp\(/g, 'clamp(')
      .replace(/this\.num\(/g, 'num(')
      .replace(/this\.K\b/g, 'K')
      .replace(/this\.ctl\(\)/g, 'this.controls(this.s, this.put)')
      .replace(/this\.paint\(sp\)/g, 'paint(this.cur, this.meta, sp, { still: this.props.still, mini })')
      // the app's range control hands over the number, not the input event
      .replace(/set: \(e\) => put\(\{ t: Number\(e\.target\.value\) \}\)/g, 'set: (t) => put({ t })')
  // Code is highlighted with the app's grammars, not the design's one regex.
  const methods = fix(src.slice(0, rv)).replace(
    /code\(v\) \{[\s\S]*$/,
    `code(v) {
  return codeLines(v.src, v.lang).map((p, i) => ({ n: i + 1, p, on: this.state.ln === i, cls: 'cl' + (this.state.ln === i ? ' is-on' : ''), pick: () => this.setState({ ln: this.state.ln === i ? null : i }) }));
}
`,
  )
  const vals = fix(src.slice(rv, end)).replace('renderVals() {', 'vals() {')
  const fields = src.slice(end).trim()
  const left = (methods + vals).match(/this\.(K|clamp|num|ctl|paint)\b/g)
  if (left) throw new Error('stepSceneLogic: left over ' + left)
  write(
    'src/visuals/scene/stepSceneLogic.ts',
    `/* eslint-disable no-unused-vars, no-dupe-keys */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly. StepScene.tsx draws what vals() returns.
import { codeLines } from '../../views/CodeSample'
import { clamp, Eased, K, num, paint } from './engine'

/*
 * Any Step, drawn from its data, from docs/Design's StepScene: a
 * request and the parts it touches (nodes), lists (items, layers), a
 * comparison (versus), amounts (bars), time (lane), a cache choosing what to
 * throw out (evict), and code. Where each part goes, what it looks like and
 * where its name fits are all worked out from the data, never hand-placed.
 */
export abstract class StepSceneLogic<P, S> extends Eased<P, S> {
componentWillUnmount() { clearTimeout(this.tm); super.componentWillUnmount(); }

${methods.trim()}

${vals.trim()}

${fields}
}
`,
  )
}

// ---------- src/visuals/scene/thumb.ts: ModulePage.thumb() ----------
{
  const body = between('thumb(v) {', '\nrenderVals() {', html.indexOf('class ModulePage extends DCLogic')).trim()
  write(
    'src/visuals/scene/thumb.ts',
    `// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript
// (ModulePage.thumb), kept verbatim so the next design drop diffs cleanly. stepGlyph() below is its typed way in.
import type { GlyphPath, GlyphTone } from '../../catalogue/types'
import type { DesignVisual } from './StepScene'

/* a small drawing of each step, made from the same data as the big one */
${body.replace('thumb(v) {', 'function thumb(v) {')}

/** The design's glyph classes, as the app's glyph tones. */
const TONE: Record<string, GlyphTone> = { gb: 'side', gt: 'top', gh: 'lit', 'gt gh2': 'top-lit', gl: 'line', 'gl gr': 'line-lit', gg: 'dashed' }

/** A Step's tile glyph, drawn from the same data as its picture, as docs/Design does. */
export function stepGlyph(v: DesignVisual): GlyphPath[] {
  return thumb(v).map((q: { c: string; d: string }) => ({ tone: TONE[q.c] ?? 'side', d: q.d }))
}
`,
  )
}

// ---------- src/styles/step-scene.css: the "mods" and "steps" styles, scoped ----------
{
  const css = between('/* ==================== mods ==================== */', '/* ==================== les ==================== */')
    .split('\n')
    .filter((l) => !/^\/\* =+/.test(l))
    .join('\n')
  // The page-level rules (home cards, "You will use this in") are rebuilt in index.css.
  const PAGE = /^\.(up|al|hm|hc|pg)\b|^\.up h2/
  const SCOPE = ':is(.scene, .scene-paint)'
  const scopeSel = (sel) =>
    sel
      .split(',')
      .map((s) => {
        s = s.trim()
        if (s.startsWith('.ip ')) s = s.slice(4)
        return /^\.(sx|sc|ms)\b/.test(s) ? s : SCOPE + ' ' + s
      })
      .join(', ')
  const fmt = (sel, body, ind = '') => ind + sel + ' { ' + body.replace(/;\s*$/, '').split(';').map((d) => d.trim()).filter(Boolean).join('; ') + '; }'
  const fonts = (s) => s.replace(/"IBM Plex Mono",ui-monospace,(Menlo,)?monospace/g, 'var(--font-mono)').replace(/"IBM Plex Sans",system-ui,sans-serif/g, 'var(--font-sans)')
  const out = []
  let i = 0
  for (;;) {
    const open = css.indexOf('{', i)
    if (open < 0) break
    let depth = 0
    let j = open
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++
      else if (css[j] === '}' && !--depth) break
    }
    const pre = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim()
    const body = css.slice(open + 1, j)
    i = j + 1
    if (pre.startsWith('@')) {
      const inner = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, s, d]) => fmt(scopeSel(s.trim()), d.trim(), '  '))
      out.push(pre + ' {\n' + inner.join('\n') + '\n}')
    } else if (!pre.split(',').every((s) => PAGE.test(s.trim()))) out.push(fmt(scopeSel(pre), body.trim()))
  }
  write(
    'src/styles/step-scene.css',
    fonts(`/* The design's Module scenes and Step scenes (src/visuals/scene/ModuleScene.tsx
   and StepScene.tsx), from docs/Design's "mods" and "steps" styles. Scoped like
   scaling-scene.css, on whose tokens they build. Generated from the design by
   scripts/design/port.mjs, so the next design drop diffs cleanly. */

${out.join('\n')}
`),
  )
}

// ---------- src/content/system-design/design.ts: what the design adds to each Module ----------
{
  const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
  const val = (v) => (typeof v === 'string' ? q(v) : JSON.stringify(v))
  const obj = (o) => {
    const e = Object.entries(o || {})
    return e.length ? '{ ' + e.map(([k, v]) => (/^[a-z_]\w*$/i.test(k) ? k : q(k)) + ': ' + val(v)).join(', ') + ' }' : '{}'
  }
  const interviews = LESSONS.find((m) => m.m === 'iv')
  const ivId = Object.fromEntries(interviews.topics.map((t) => [t.t, t.id]))
  const out = ["  // Scaling has its own designed pages; the design gives it a scene only for its card.", "  scaling: { scene: 'scale', topics: {} },"]
  for (const m of LESSONS) {
    const used = m.iv.map((t) => {
      if (!ivId[t]) throw new Error('no interview called ' + t)
      return ivId[t]
    })
    out.push(`  '${m.f.replace('#/system-design/', '')}': {`, `    scene: '${m.m}',`, '    topicBanks: true,')
    if (used.length) out.push(`    usedIn: [${used.map(q).join(', ')}],`)
    out.push('    topics: {')
    for (const t of m.topics) {
      const tries = t.st.filter((s) => s.g)
      const card = t.st[t.a].id
      if (!tries.length) {
        out.push(`      '${t.id}': { card: ${q(card)} },`)
        continue
      }
      out.push(`      '${t.id}': {`, `        card: ${q(card)},`, '        tryIt: {')
      for (const s of tries) {
        const g = s.g
        const v =
          g[0] === 'M'
            ? `{ module: ${q(g[1])}, set: ${obj(g[2])} }`
            : `{ scaling: ${q(g[1])}, step: ${g[2]}${Object.keys(g[3] || {}).length ? ', setup: ' + obj(g[3]) : ''} }`
        out.push(`          ${q(s.id)}: ${v},`)
      }
      out.push('        },', '      },')
    }
    out.push('    },', '  },')
  }
  write(
    'src/content/system-design/design.ts',
    `import type { ModuleDesign } from '../design'

/**
 * What docs/Design ("Interview-Prepper") adds to each System Design Module
 * beyond its Source Documents: the playable scene that heads its page, the
 * Design Interviews that use it, which Step's picture goes on each Topic's
 * card, and the Steps that open a playable scene as well as their diagram.
 * Generated by scripts/design/port.mjs from the design's lesson data, so the
 * next design drop diffs cleanly. Scaling keeps its own designed Topic scenes.
 */
export const SYSTEM_DESIGN: Readonly<Record<string, ModuleDesign>> = {
${out.join('\n')}
}
`,
  )
}
