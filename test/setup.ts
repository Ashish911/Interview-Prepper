import '@testing-library/jest-dom/vitest'
import { MotionGlobalConfig } from 'motion/react'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// Animations end at once in tests, so leaving elements never linger beside arriving ones.
MotionGlobalConfig.skipAnimations = true

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
