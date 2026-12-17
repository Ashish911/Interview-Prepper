import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { closures, eviction, promises } from '../../test/fakeCatalogue'
import { ProgressProvider, useProgress } from './ProgressContext'

/** The progress interface every view uses, over real (jsdom) storage. */
function progress() {
  return renderHook(() => useProgress(), { wrapper: ProgressProvider }).result
}

describe('Topic progress', () => {
  it('has a Topic nobody has opened as not started, with nowhere to continue', () => {
    const api = progress()

    expect(api.current.topic(closures)).toEqual({ reached: 0, total: 3, complete: false, continueAt: null })
  })

  it('has nowhere to continue when only the first Step has been seen', () => {
    const api = progress()
    act(() => api.current.recordStepReached(closures, 0))

    expect(api.current.topic(closures)).toMatchObject({ reached: 1, complete: false, continueAt: null })
  })

  it('continues a started Topic at the furthest Step reached, even after going back', () => {
    const api = progress()
    act(() => api.current.recordStepReached(closures, 1))
    act(() => api.current.recordStepReached(closures, 0))

    expect(api.current.topic(closures)).toMatchObject({ reached: 2, complete: false, continueAt: 2 })
  })

  it('has a Topic complete once its last Step is reached, with nowhere to continue', () => {
    const api = progress()
    act(() => api.current.recordStepReached(closures, 2))

    expect(api.current.topic(closures)).toEqual({ reached: 3, total: 3, complete: true, continueAt: null })
  })

  it('counts a stored Step the Topic no longer has as not started', () => {
    window.localStorage.setItem(
      'interview-prepper:progress',
      JSON.stringify({ version: 1, steps: { closures: 'a-removed-step' }, results: {} }),
    )
    const api = progress()

    expect(api.current.topic(closures)).toMatchObject({ reached: 0, continueAt: null })
  })
})

describe('Completed Topics', () => {
  it('counts the complete Topics among those given', () => {
    const api = progress()
    act(() => api.current.recordStepReached(closures, 2))
    act(() => api.current.recordStepReached(promises, 0))

    expect(api.current.completed([closures, promises, eviction])).toBe(1)
  })
})
