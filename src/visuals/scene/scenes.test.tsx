import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Step } from '../../catalogue/types'
import { catalogue } from '../../content'
import { AI_SCENES, AIScene } from './AIScene'
import { designOf } from './designedVisual'
import { ModuleScene } from './ModuleScene'
import { StepScene } from './StepScene'
import { TechScene } from './TechScene'
import { TopicScene } from './TopicScene'

/** The names of every Module scene and Tech Stack scene, and each Scaling Topic scene's Step count. */
const MODULE_SCENES = Object.keys(new ModuleScene({ m: 'lb' }).topics())
const TECH_SCENES = Object.keys(new TechScene({ m: 'clos' }).topics())
const TOPIC_SCENES = Object.fromEntries(
  Object.entries(new TopicScene({ topic: 'stateless', step: 1 }).topics()).map(([k, v]) => [k, (v as unknown[]).length]),
)

/** Every technical Step in the real catalogue, with where it lives. */
const steps = catalogue.sections.flatMap((section) =>
  section.kind === 'technical'
    ? section.modules.flatMap((module) => module.topics.flatMap((topic) => topic.steps.map((step) => ({ where: `${module.id}/${topic.id}/${step.id}`, step }))))
    : [],
)

const drawn = (container: HTMLElement) => container.querySelectorAll('svg path, .cl').length

/**
 * Drawing every Step twice is a couple of thousand renders, which takes longer
 * than Vitest's 5s default on a CI runner (6–8s there, ~3s locally) and grows
 * with the catalogue.
 */
const SWEEP_TIMEOUT = 30_000

describe('the design’s scenes draw all the real content', () => {
  it('draws every Step’s picture, full size and (but code) as a still', () => {
    const failed: string[] = []
    for (const { where, step } of steps) {
      const v = designOf(step)
      if (!v) continue
      for (const mini of v.k === 'code' ? [false] : [false, true]) {
        try {
          const { container, unmount } = render(<StepScene v={v} sid={step.id} mini={mini} still />)
          if (!drawn(container)) failed.push(`${where}${mini ? ' (still)' : ''}: drew nothing`)
          unmount()
        } catch (e) {
          failed.push(`${where}${mini ? ' (still)' : ''}: ${(e as Error).message}`)
        }
      }
    }
    expect(failed).toEqual([])
  }, SWEEP_TIMEOUT)

  it('draws every Module’s scene, in every Topic’s settings', () => {
    const failed: string[] = []
    for (const id of MODULE_SCENES) {
      const tp: unknown[] = new ModuleScene({ m: id }).topics()[id].tp ?? []
      for (let moment = 0; moment <= tp.length; moment++) {
        try {
          const { container, unmount } = render(<ModuleScene m={id} moment={moment} still />)
          if (!drawn(container)) failed.push(`${id} @${moment}: drew nothing`)
          unmount()
        } catch (e) {
          failed.push(`${id} @${moment}: ${(e as Error).message}`)
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('draws every Tech Stack scene, full size and as a still', () => {
    const failed: string[] = []
    for (const id of TECH_SCENES) {
      for (const mini of [false, true]) {
        try {
          const { container, unmount } = render(<TechScene m={id} mini={mini} still />)
          if (!drawn(container)) failed.push(`${id}${mini ? ' (still)' : ''}: drew nothing`)
          unmount()
        } catch (e) {
          failed.push(`${id}${mini ? ' (still)' : ''}: ${(e as Error).message}`)
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('draws every AI scene, full size and as a still', () => {
    const failed: string[] = []
    for (const id of AI_SCENES) {
      for (const mini of [false, true]) {
        try {
          const { container, unmount } = render(<AIScene m={id} mini={mini} still />)
          if (!drawn(container)) failed.push(`${id}${mini ? ' (still)' : ''}: drew nothing`)
          unmount()
        } catch (e) {
          failed.push(`${id}${mini ? ' (still)' : ''}: ${(e as Error).message}`)
        }
      }
    }
    expect(AI_SCENES).toHaveLength(9)
    expect(failed).toEqual([])
  })

  it('draws every Step of the Scaling Topics’ scenes', () => {
    const failed: string[] = []
    for (const [topic, n] of Object.entries(TOPIC_SCENES)) {
      for (let step = 1; step <= n; step++) {
        try {
          const { container, unmount } = render(<TopicScene topic={topic} step={step} />)
          if (!drawn(container)) failed.push(`${topic} ${step}: drew nothing`)
          unmount()
        } catch (e) {
          failed.push(`${topic} ${step}: ${(e as Error).message}`)
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('opens every Step that has a playable scene', () => {
    const failed: string[] = []
    const withScene = steps.filter(({ step }) => step.tryIt)
    expect(withScene.length).toBeGreaterThan(90)
    for (const { where, step } of withScene) {
      const TryIt = step.tryIt!
      try {
        const { container, unmount } = render(<TryIt step={step as Step} index={0} total={1} />)
        if (!drawn(container)) failed.push(`${where}: drew nothing`)
        unmount()
      } catch (e) {
        failed.push(`${where}: ${(e as Error).message}`)
      }
    }
    expect(failed).toEqual([])
  })
})
