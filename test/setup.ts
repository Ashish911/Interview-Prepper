import '@testing-library/jest-dom/vitest'
import { MotionGlobalConfig } from 'motion/react'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { forgetVisit } from '../src/views/room/visit'

// Animations end at once in tests, so leaving elements never linger beside arriving ones.
MotionGlobalConfig.skipAnimations = true

// jsdom has no canvas to draw on, and says so on every getContext(). Drawings check for null.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext

beforeEach(() => {
  window.localStorage.clear()
  // The Practice Room remembers a visit in memory, as a tab would; each test is a fresh tab.
  forgetVisit()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
