import type { Transition } from 'motion/react'

/**
 * The app's motion tokens, after the portfolio: ease out on arrival
 * (cubic-bezier(.16,1,.3,1)), exits about 60% as long as entrances, and a
 * firm spring for things that slide into place.
 */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const
export const EASE_IN = [0.7, 0, 0.84, 0] as const

export const enter: Transition = { duration: 0.34, ease: EASE_OUT }
export const leave: Transition = { duration: 0.2, ease: EASE_IN }
export const spring: Transition = { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }
