import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { behavioural, stories } from '../../src/content/behavioural'
import { evictionPolicies } from '../../src/content/system-design/caching/evictionPolicies'

/**
 * Seam 3 (ADR-0002): a production build must contain no Behavioural Topic or
 * Story content. Slow, so it runs with `npm run test:build`, not in watch mode.
 */

const root = resolve(import.meta.dirname, '../..')
let outDir: string
let output: string

/**
 * Distinctive fragments of some text: runs of plain words at least 16
 * characters long, so minification and string escaping can't hide them.
 */
function fragments(text: string): string[] {
  return (text.match(/[A-Za-z0-9][A-Za-z0-9 ,.]{15,}/g) ?? []).map((f) => f.trim())
}

const behaviouralMarkers = [
  behavioural.description,
  ...behavioural.topics.flatMap((topic) => [
    topic.title,
    topic.summary,
    ...topic.steps.flatMap((step) => [step.heading, step.explanation]),
    ...(topic.room ? [topic.room.q, topic.room.sub, ...topic.room.pit.flat(), ...topic.room.ph.flat()] : []),
  ]),
  // The Practice Room itself: words only its page uses.
  'Practise the interview out loud',
  'Someone asks, you answer, and then you watch yourself back.',
  'Write a story once, in seven small pieces.',
  ...stories.flatMap((story) => [story.title, ...Object.values(story.pieces).flatMap((sentences) => sentences.map(([, text]) => text))]),
].flatMap(fragments)

async function readAll(dir: string): Promise<string> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true })
  const files = entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name))
  const contents = await Promise.all(files.map((file) => readFile(file, 'utf8')))
  return contents.join('\n')
}

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'interview-prepper-build-'))
  await build({ root, mode: 'production', logLevel: 'error', build: { outDir, emptyOutDir: true } })
  output = await readAll(outDir)
}, 120_000)

afterAll(async () => {
  if (outDir) await rm(outDir, { recursive: true, force: true })
})

describe('The production build', () => {
  it('has Behavioural markers to look for', () => {
    expect(behaviouralMarkers.length).toBeGreaterThan(5)
  })

  it('contains the public content, so the search is looking in the right place', () => {
    for (const marker of [evictionPolicies.title, ...fragments(evictionPolicies.steps[0].heading)]) {
      expect(output).toContain(marker)
    }
  })

  it('contains no Behavioural Topic or Story content', () => {
    const leaked = behaviouralMarkers.filter((marker) => output.includes(marker))
    expect(leaked).toEqual([])
  })
})
