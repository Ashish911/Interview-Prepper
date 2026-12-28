import type { Bag } from '../../visuals/scene/engine'

/**
 * What the Practice Room keeps for the rest of the visit, in memory only: your
 * recordings, the Stories you wrote here, your tries and your settings. The
 * design kept these in browser storage; here only the progress store may write
 * there, so they last until the tab closes (or the page reloads).
 */
export const visit: { takes: Bag[]; kept: Bag } = { takes: [], kept: {} }

/** The settings and work the room keeps for the visit. */
export const KEPT = ['mine', 'runs', 'who', 'look', 'voice', 'mode', 'num', 'think', 'back', 'sr'] as const

/** Forgets the visit, as closing the tab does: for tests, so each starts from a fresh room. */
export function forgetVisit() {
  visit.takes = []
  visit.kept = {}
}
