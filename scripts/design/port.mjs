// Regenerates the parts of the app that are ported verbatim from a docs/Design
// export ("Interview-Prepper.html"). Run from the repo root:
//
//   node scripts/design/port.mjs "docs/Design/Interview-Prepper.html"
//
// It finds the design's scene classes with a JavaScript parser and its styles
// and data by their own marker comments, so a new export with the same layout
// regenerates cleanly; then review the diff.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parseSync } from 'rolldown/experimental'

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
// The data is a JavaScript literal, not JSON. Evaluating it is fine only
// because the export is our own design file: never point this at anything else.
const evaluate = (src) => new Function('return ' + src)()
const LESSONS = evaluate(between('const LESSONS = [', '];\n</script>').replace('const LESSONS = ', '') + ']')
const TECH = evaluate(between('const TECH = [', '];\n</script>').replace('const TECH = ', '') + ']')
const AILESSONS = evaluate(between('const AILESSONS = [', '];\n</script>').replace('const AILESSONS = ', '') + ']')

// ---------- the design's classes, found by parsing its script ----------
const app = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'))
const parsed = parseSync('design.js', app)
if (parsed.errors.length) throw new Error('cannot parse the design: ' + parsed.errors[0].message)
const classes = Object.fromEntries(
  parsed.program.body.filter((n) => n.type === 'ClassDeclaration').map((n) => [n.id.name, n]),
)
/** A class's body, without its template name: the template is rebuilt as JSX. */
function body(name) {
  const n = classes[name]
  if (!n) throw new Error('no class in the design called ' + name)
  return app
    .slice(n.body.start + 1, n.body.end - 1)
    .replace(/^static tpl = '[\w-]+';\n/m, '')
    .trim()
}
/** A class field's value, e.g. TechStack's LOOP, evaluated. */
function field(name, key) {
  const n = classes[name].body.body.find((m) => m.type === 'PropertyDefinition' && m.key.name === key)
  if (!n) throw new Error(`no ${name}.${key} in the design`)
  return evaluate(app.slice(n.value.start, n.value.end))
}

const VERBATIM = `// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.`

/** One of the design's scene classes, as an abstract class its typed React component extends. */
function logic(path, name, imports, about, base = 'Engine', text = body(name)) {
  write(
    path,
    `/* eslint-disable */
${VERBATIM}
${imports}

/*
${about.map((l) => ' * ' + l).join('\n')}
 */
export abstract class ${name}Logic<P = any, S = any> extends ${base}<P, S> {
${text}
}
`,
  )
}

// ---------- src/visuals/scene/engineLogic.ts: the drawing engine every scene shares ----------
logic(
  'src/visuals/scene/engineLogic.ts',
  'Engine',
  "import { Component } from 'react'",
  [
    "The drawing engine every scene shares, from docs/Design's Engine class:",
    'what stands where, the ground and its roads, motion, the traffic along the',
    'roads and where every label goes. A scene describes what it shows as a plain',
    'spec; every object, road and label keeps its identity from one spec to the',
    'next, so it eases to its new place instead of popping. The accent always',
    'means load.',
  ],
  'Component',
)

// ---------- the scenes ----------
logic('src/visuals/scene/stageLogic.ts', 'Stage', "import { EngineLogic as Engine } from './engineLogic'", [
  "The Scaling Fundamentals scene, from docs/Design's Stage: one picture for all",
  'seven Steps, with its own controls, readouts and inset chart for each.',
])
logic('src/visuals/scene/sceneLogic.ts', 'Scene', "import { EngineLogic as Engine } from './engineLogic'", [
  "The other four Scaling Topics' scenes, from docs/Design's Scene (A() to D()):",
  'a starting set of settings for each Step, and how to draw them.',
])
logic('src/visuals/scene/moduleSceneLogic.ts', 'ModuleScene', "import { EngineLogic as Engine } from './engineLogic'", [
  "One playable simulation for each System Design Module, from docs/Design's",
  'ModuleScene (m_lb() to m_iv(), and m_scale() for the Scaling card): its',
  'starting settings, the settings each Topic opens it in (`tp`), and how to draw',
  'them. Numbers are illustrative.',
])
logic('src/visuals/scene/techSceneLogic.ts', 'TechScene', "import { EngineLogic as Engine } from './engineLogic'", [
  "One playable simulation for each Tech Stack idea, from docs/Design's",
  'TechScene (t_clos() to t_run()), framed to fit every state it can be in so',
  'the camera holds still. Numbers are illustrative.',
])

logic('src/visuals/scene/aiSceneLogic.ts', 'AIScene', "import { EngineLogic as Engine } from './engineLogic'", [
  "One playable simulation for each AI Module, from docs/Design's AIScene",
  '(t_tok() to t_batch()): tokens, the context window, picking the next token,',
  'embeddings, RAG, an agent loop, evals, prompt injection and batching on a GPU,',
  'framed to fit every state it can be in so the camera holds still. Numbers are',
  'illustrative.',
])

// StepScene: code is highlighted with the app's grammars, not the design's one regex.
{
  let text = body('StepScene')
  const code = text.indexOf('\ncode(v, o) {')
  const lines = text.indexOf("\n  return v.src.replace(/\\n+$/, '').split('\\n').map((s, i) => {", code)
  const left = text.indexOf("\n    if (k < s.length || !p.length) p.push(P(s.slice(k) || ' ', ''));", lines)
  if (code < 0 || lines < 0 || left < 0) throw new Error('design changed, cannot patch: StepScene.code()')
  text =
    text.slice(0, code) +
    `
code(v, o) {
  o = o || {}; const P = (t, c, x) => Object.assign({ t, c, s: true, b: false, pick: undefined, al: undefined }, x), runs = codeLines(v.src, v.lang);
  return v.src.replace(/\\n+$/, '').split('\\n').map((s, i) => {
    let p = (runs[i] || [{ t: ' ', c: '' }]).map((q) => P(q.t, q.c));` +
    text.slice(text.indexOf('\n', left + 1))
  logic('src/visuals/scene/stepSceneLogic.ts', 'StepScene', "import { codeLines } from './highlight'\nimport { EngineLogic as Engine } from './engineLogic'", [
    "Any Step, drawn from its data, from docs/Design's StepScene: a request and",
    'the parts it touches (nodes), lists (items, layers), a comparison (versus),',
    'amounts (bars), time (lane), a cache choosing what to throw out (evict), the',
    'event loop (loop), and code to walk through and fill in. Where each part goes,',
    'what it looks like and where its name fits are all worked out from the data,',
    'never hand-placed.',
  ], 'Engine', text)
}

// ---------- src/visuals/scene/thumb.ts: ModulePage.thumb() ----------
{
  const page = body('ModulePage')
  const fn = (name, next) => page.slice(page.indexOf('\n' + name + '(') + 1, page.indexOf('\n' + next + '(')).trim()
  const thumb = fn('thumb', 'pickLines').replace('thumb(v) {', 'function thumb(v) {').replace(/this\.pickLines\(/g, 'pickLines(')
  const pick = fn('pickLines', 'renderVals').replace('pickLines(l, hot) {', 'function pickLines(l, hot) {')
  if (/this\./.test(thumb + pick)) throw new Error('thumb: left over ' + (thumb + pick).match(/this\.\w+/))
  write(
    'src/visuals/scene/thumb.ts',
    `${VERBATIM.replace('so the next', '(ModulePage.thumb) so the next')} stepGlyph() below is its typed way in.
import type { GlyphPath, GlyphTone } from '../../catalogue/types'
import type { DesignVisual } from './StepScene'

/* a small drawing of each step, made from the same data as the big one */
${thumb}

${pick}

/** The design's glyph classes, as the app's glyph tones. */
const TONE: Record<string, GlyphTone> = { gb: 'side', gt: 'top', gh: 'lit', 'gt gh2': 'top-lit', gl: 'line', 'gl gr': 'line-lit', gg: 'dashed', 'gb gz': 'side', 'gh gz': 'lit' }

/** A Step's tile glyph, drawn from the same data as its picture, as docs/Design does. */
export function stepGlyph(v: DesignVisual): GlyphPath[] {
  return thumb(v).map((q: { c: string; d: string }) => ({ tone: TONE[q.c] ?? 'side', d: q.d }))
}
`,
  )
}

// ---------- styles: the design's scene styles, scoped ----------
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
const fmt = (sel, rule, ind = '') => ind + sel + ' { ' + rule.replace(/;\s*$/, '').split(';').map((d) => d.trim()).filter(Boolean).join('; ') + '; }'
const fonts = (s) => s.replace(/"IBM Plex Mono",ui-monospace,(Menlo,)?monospace/g, 'var(--font-mono)').replace(/"IBM Plex Sans",system-ui,sans-serif/g, 'var(--font-sans)')
/** Every rule in `css`, scoped to the scenes, leaving out the selectors `skip` matches. */
function scoped(css, skip = /^$/) {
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
    const rule = css.slice(open + 1, j)
    i = j + 1
    if (pre.startsWith('@')) {
      const inner = [...rule.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, s, d]) => fmt(scopeSel(s.trim()), d.trim(), '  '))
      out.push(pre + ' {\n' + inner.join('\n') + '\n}')
    } else if (!pre.split(',').every((s) => skip.test(s.trim()))) out.push(fmt(scopeSel(pre), rule.trim()))
  }
  return fonts(out.join('\n'))
}
/** One of the design's `<style data-css="…">` blocks. */
const section = (name) => between(`<style data-css="${name}">`, '</style>').slice(`<style data-css="${name}">`.length)

// src/styles/scene-paint.css: how the engine's paths are painted ("prep" from its scene paint on, and "scene").
write(
  'src/styles/scene-paint.css',
  `/* How the design's scenes are painted (src/visuals/scene/engineLogic.ts and the
   scenes on it), from docs/Design's "prep" styles from "scene paint" on and its
   "scene" styles. Scoped like scaling-scene.css, whose tokens they use.
   Generated from the design by scripts/design/port.mjs, so the next design drop
   diffs cleanly. */

${scoped(section('prep').slice(section('prep').indexOf('/* ---------- scene paint ---------- */')))}
${scoped(section('scene'))}
`,
)

// src/styles/step-scene.css: the "mods" and "steps" styles. The page-level rules
// (home cards, "You will use this in") are rebuilt in index.css.
write(
  'src/styles/step-scene.css',
  `/* The design's Module scenes and Step scenes (src/visuals/scene/ModuleScene.tsx
   and StepScene.tsx), from docs/Design's "mods" and "steps" styles. Scoped like
   scaling-scene.css, on whose tokens they build. Generated from the design by
   scripts/design/port.mjs, so the next design drop diffs cleanly. */

${scoped(section('mods') + '\n' + section('steps'), /^\.(up|al|hm|hc|pg)\b|^\.up h2/)}
`,
)

// ---------- what the design adds to each Module ----------
const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"
/** A value as TypeScript, strings in single quotes. */
const ts = (v) => {
  if (typeof v === 'string') return q(v)
  if (Array.isArray(v)) return '[' + v.map(ts).join(', ') + ']'
  if (v && typeof v === 'object') {
    const e = Object.entries(v)
    return e.length ? '{ ' + e.map(([k, w]) => (/^[a-z_]\w*$/i.test(k) ? k : q(k)) + ': ' + ts(w)).join(', ') + ' }' : '{}'
  }
  return JSON.stringify(v)
}
/** A Step's "Try it": a Module's or a Tech Stack scene, a Scaling Topic's, or another picture. */
const tryIt = (g) =>
  g[0] === 'M'
    ? `{ module: ${q(g[1])}, set: ${ts(g[2] || {})} }`
    : g[0] === 'T'
      ? `{ tech: ${q(g[1])}, set: ${ts(g[2] || {})} }`
      : g[0] === 'A'
        ? `{ ai: ${q(g[1])}, set: ${ts(g[2] || {})} }`
        : g[0] === 'S'
        ? `{ scaling: ${q(g[1])}, step: ${g[2]}${Object.keys(g[3] || {}).length ? ', setup: ' + ts(g[3]) : ''} }`
        : `{ visual: ${ts(g[1])} }`
/** One Module's Topics: the card picture, the Steps that open a scene, and the walk through each code sample. */
function topics(m, stepId) {
  const out = ['    topics: {']
  for (const t of m.topics) {
    const tries = t.st.filter((s) => s.g)
    const codes = t.st.filter((s) => s.v.k === 'code' && s.v.w)
    const card = stepId(t, t.st[t.a].id)
    if (!tries.length && !codes.length) {
      out.push(`      '${t.id}': { card: ${q(card)} },`)
      continue
    }
    out.push(`      '${t.id}': {`, `        card: ${q(card)},`)
    if (tries.length) {
      out.push('        tryIt: {')
      for (const s of tries) out.push(`          ${q(stepId(t, s.id))}: ${tryIt(s.g)},`)
      out.push('        },')
    }
    if (codes.length) {
      out.push('        code: {')
      for (const s of codes) out.push(`          ${q(stepId(t, s.id))}: { walk: ${ts(s.v.w)}, gaps: ${ts(s.v.g || [])} },`)
      out.push('        },')
    }
    out.push('      },')
  }
  out.push('    },')
  return out
}

// src/content/system-design/design.ts
{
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
    out.push(...topics(m, (t, id) => id), '  },')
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

// src/content/tech-stack/design.ts
{
  // The Tech Stack page's cards: the event loop, or each Module's scene in the settings the design gives its card.
  const LOOP = field('TechStack', 'LOOP')
  const ST = field('TechStack', 'ST')
  const out = []
  for (const m of TECH) {
    const [kind, hero] = m.hero
    const scene =
      kind === 'T'
        ? `{ tech: ${q(hero)}${ST[hero] ? ', card: ' + ts(ST[hero]) : ''} }`
        : kind === 'V'
          ? `{ visual: ${ts(hero)}, card: ${ts(LOOP)} }`
          : (() => {
              throw new Error(`${m.id}: unknown hero ${kind}`)
            })()
    out.push(`  '${m.f.replace('#/tech-stack/', '')}': {`, `    scene: ${scene},`, '    topicBanks: true,')
    // The design's Step ids are the Topic's id and the Step's own, joined.
    out.push(...topics(m, (t, id) => (id.startsWith(t.id + '-') ? id.slice(t.id.length + 1) : id)), '  },')
  }
  write(
    'src/content/tech-stack/design.ts',
    `import type { ModuleDesign } from '../design'

/**
 * What docs/Design ("Interview-Prepper") adds to each Tech Stack Module beyond
 * its Source Documents: the playable scene that heads its page and goes on its
 * card, which Step's picture goes on each Topic's card, the Steps that open a
 * playable scene as well as their diagram, and a walk through each code
 * sample, with the pieces to fill back in from memory. Generated by
 * scripts/design/port.mjs from the design's lesson data, so the next design
 * drop diffs cleanly.
 */
export const TECH_STACK: Readonly<Record<string, ModuleDesign>> = {
${out.join('\n')}
}
`,
  )
}

// src/content/ai/design.ts
{
  // The AI page's cards: each Module's scene in the settings the design gives its card.
  const ST = field('AI', 'ST')
  const out = []
  for (const m of AILESSONS) {
    const [kind, hero] = m.hero
    if (kind !== 'A') throw new Error(`${m.id}: unknown hero ${kind}`)
    out.push(`  '${m.f.replace('#/ai/', '')}': {`, `    scene: { ai: ${q(hero)}${ST[hero] ? ', card: ' + ts(ST[hero]) : ''} },`, '    topicBanks: true,')
    // The design's Step ids are "ai", the Topic's id and the Step's own, joined.
    out.push(...topics(m, (t, id) => (id.startsWith('ai-' + t.id + '-') ? id.slice(t.id.length + 4) : id)), '  },')
  }
  write(
    'src/content/ai/design.ts',
    `import type { ModuleDesign } from '../design'

/**
 * What docs/Design ("Interview-Prepper") adds to each AI Module beyond its
 * Source Document: the playable scene that heads its page and goes on its
 * card, which Step's picture goes on each Topic's card, the Steps that open a
 * playable scene as well as their diagram, and a walk through each code
 * sample, with the pieces to fill back in from memory. Generated by
 * scripts/design/port.mjs from the design's lesson data, so the next design
 * drop diffs cleanly.
 */
export const AI: Readonly<Record<string, ModuleDesign>> = {
${out.join('\n')}
}
`,
  )
}

// ---------- Behavioural: the practice interview room (local-only, ADR-0002) ----------
// The design's Behavioural page and its interviewers' faces, kept verbatim like
// the scenes, with their templates rebuilt as JSX in src/views/room/. Its
// content (the questions, the sample Stories and answers, the ways to answer)
// moves to src/content/behavioural/design.ts, so the room reads it from the
// catalogue. Nothing in the room may write to browser storage (only the
// progress store does), so the two places the design saves are patched: keep()
// hands each change to kept(), and componentDidMount() asks restore().
{
  const DATA = { TP: 'topics', ST: 'stories', OWN: 'answers', AIM: 'openers', MD: 'methods', GR: 'groups' }
  let text = body('Behavioural')
  const data = {}
  for (const [k, name] of Object.entries(DATA)) {
    const line = text.match(new RegExp('^' + k + ' = (.*);$', 'm'))
    if (!line) throw new Error('design changed, cannot find Behavioural.' + k)
    data[name] = evaluate(line[1])
    text = text.replace(line[0] + '\n', '')
  }
  const patch = (from, to) => {
    if (!text.includes(from)) throw new Error('design changed, cannot patch Behavioural: ' + from.slice(0, 60))
    text = text.replace(from, to)
  }
  const load = text.indexOf('  try { const o = JSON.parse(localStorage.getItem(this.KEY)')
  if (load < 0) throw new Error('design changed, cannot patch Behavioural.componentDidMount()')
  text = text.slice(0, load) + '  this.restore();' + text.slice(text.indexOf('\n', load))
  const keep = text.match(/^keep\(o\) \{.*\}$/m)
  if (!keep || !keep[0].includes('localStorage.setItem')) throw new Error('design changed, cannot patch Behavioural.keep()')
  text = text.replace(keep[0], 'keep(o) { this.setState(o, () => this.kept(o)); }')
  patch("KEY = 'interview-prepper:room';\n", '')
  if (/localStorage|sessionStorage|indexedDB/.test(text)) throw new Error('Behavioural still touches browser storage')
  logic('src/views/room/roomLogic.ts', 'Behavioural', "import { Component } from 'react'", [
    "The practice interview room, from docs/Design's Behavioural page: a lobby",
    'to set up the interview, the call itself (an interviewer who speaks, your',
    'camera and microphone, a live voice line), a review of each recorded answer,',
    'each question taught in four Steps, the ways to answer, and a place to write',
    'your own Stories. Its content comes from the catalogue (see Room.tsx), and',
    'it keeps nothing in browser storage: recordings, your own Stories and your',
    'tries live only as long as the tab.',
  ], 'Component', text)
  logic('src/views/room/interviewerLogic.ts', 'Interviewer', "import { Component } from 'react'", [
    "The room's interviewer, from docs/Design's Interviewer: one of Presence's",
    '3D looks on a canvas, that waits, asks, listens or thinks.',
  ], 'Component')
  // Presence, the design's own small WebGL renderer for the interviewer, kept
  // verbatim. It puts itself on window, where Interviewer finds it once
  // Interviewer.tsx has loaded it.
  const presence = between('/* The interviewer as a 3D object.', '</script>', html.indexOf('<!-- The interviewer in 3D -->'))
  write(
    'src/views/room/presence.ts',
    `/* eslint-disable */
${VERBATIM}
// The interviewer in 3D, from docs/Design: Presence.view(canvas, { kind, mode, dark }).

${presence.trim()}
`,
  )
  write(
    'src/content/behavioural/design.ts',
    `import type { RoomDesign } from '../../views/room/types'

/**
 * The practice room's content, from docs/Design's Behavioural page: its
 * fourteen questions, each taught in four Steps; the made-up candidate's
 * sample Stories and answers that show how a way of answering tells a Story;
 * the nine ways to answer; and how the questions are grouped. Local-only, like
 * all Behavioural content (ADR-0002). Generated by scripts/design/port.mjs, so
 * the next design drop diffs cleanly.
 */
export const ROOM: RoomDesign = ${JSON.stringify(data, null, 2)}
`,
  )
  // src/styles/room.css: the sheets the design switches on for this page,
  // scoped to the room so they can't reach the rest of the app.
  const scopeOne = (sel) => {
    let depth = 0
    for (let i = 0; i < sel.length; i++) {
      const c = sel[i]
      if (c === '(' || c === '[') depth++
      else if (c === ')' || c === ']') depth--
      else if (!depth && (/[\s>+~]/.test(c) || sel.startsWith('::', i))) return sel.slice(0, i) + ':where(.rm-pg, .rm-pg *)' + sel.slice(i)
    }
    return sel + ':where(.rm-pg, .rm-pg *)'
  }
  const splitList = (sel) => {
    const out = []
    let depth = 0, at = 0
    for (let i = 0; i < sel.length; i++) {
      if (sel[i] === '(') depth++
      else if (sel[i] === ')') depth--
      else if (sel[i] === ',' && !depth) { out.push(sel.slice(at, i)); at = i + 1 }
    }
    return out.concat(sel.slice(at)).map((x) => x.trim())
  }
  const rules = (css, ind = '') => {
    const out = []
    let i = 0
    for (;;) {
      const open = css.indexOf('{', i)
      if (open < 0) break
      let depth = 0, j = open
      for (; j < css.length; j++) {
        if (css[j] === '{') depth++
        else if (css[j] === '}' && !--depth) break
      }
      const pre = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim()
      const inner = css.slice(open + 1, j)
      i = j + 1
      if (pre.startsWith('@keyframes')) out.push(ind + pre + ' {' + inner + '}')
      else if (pre.startsWith('@')) out.push(ind + pre + ' {\n' + rules(inner, ind + '  ') + '\n' + ind + '}')
      else out.push(ind + splitList(pre).map(scopeOne).join(', ') + ' { ' + inner.trim() + ' }')
    }
    return out.join('\n')
  }
  const prep = section('prep')
  write(
    'src/styles/room.css',
    `/* The practice interview room (src/views/room/), from docs/Design's "prep"
   (up to its scene paint), "page", "les" and "room" styles: the sheets the
   design switches on for its Behavioural page. Every rule is scoped to the
   room with :where(), which adds no weight, so the design's own order and
   weights still decide and nothing reaches the rest of the app. Generated from
   the design by scripts/design/port.mjs, so the next design drop diffs cleanly. */

${fonts(rules(prep.slice(0, prep.indexOf('/* ---------- scene paint ---------- */')) + section('page') + section('les') + section('room')))}
`,
  )
}

// ---------- the Questions' option order ----------
// The design gives each Question's options in its own order, so the right
// answer isn't always first. The Topic files are rewritten in place: each
// option's own source text moves, so quoting and line breaks stay as written.
{
  const order = new Map(LESSONS.concat(TECH, AILESSONS).flatMap((m) => m.topics.flatMap((t) => t.q.map((x) => [t.id + '\u0000' + x[0], x[1]]))))
  const known = new Set(LESSONS.concat(TECH, AILESSONS).flatMap((m) => m.topics.map((t) => t.id)))
  // The AI Topics add Questions of their own from the AI masterclass, which the design doesn't have.
  const aiTopics = new Set(AILESSONS.flatMap((m) => m.topics.map((t) => t.id)))
  const files = readdirSync('src/content', { recursive: true }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => 'src/content/' + f)
  let moved = 0
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    const topicId = src.match(/kind: 'technical',\s*id: '([^']+)'/)?.[1]
    // Scaling's Questions live in its own designed bank, not in the lesson data.
    if (!topicId || !known.has(topicId)) continue
    const edits = []
    const visit = (n) => {
      if (!n || typeof n !== 'object') return
      if (Array.isArray(n)) return n.forEach(visit)
      if (n.type === 'ObjectExpression') {
        const prop = (k) => n.properties.find((p) => p.key?.name === k)?.value
        const prompt = prop('prompt')
        const options = prop('options')
        if (prompt?.type === 'Literal' && options?.type === 'ArrayExpression') {
          const want = order.get(topicId + '\u0000' + prompt.value)
          if (!want && aiTopics.has(topicId)) return
          if (!want) throw new Error(`${file}: the design has no Question "${prompt.value}"`)
          const have = options.elements.map((e) => e.value)
          if ([...have].sort().join('\u0000') !== [...want].sort().join('\u0000')) throw new Error(`${file}: "${prompt.value}" has other options in the design`)
          if (have.join('\u0000') !== want.join('\u0000')) {
            const text = options.elements.map((e) => src.slice(e.start, e.end))
            options.elements.forEach((e, i) => edits.push([e.start, e.end, text[have.indexOf(want[i])]]))
          }
        }
      }
      for (const k in n) if (k !== 'parent') visit(n[k])
    }
    visit(parseSync(file, src).program)
    if (!edits.length) continue
    let out = src
    for (const [a, b, t] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + t + out.slice(b)
    writeFileSync(file, out)
    moved += edits.length
  }
  console.log('put', moved, 'options in the design’s order')
}
