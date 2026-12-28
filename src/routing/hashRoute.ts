import { useSyncExternalStore } from 'react'

/**
 * Hash-based routing, so deep links work on static hosting without rewrites.
 * The path is the part after `#`, always starting with `/`.
 */
function currentPath(): string {
  const path = window.location.hash.replace(/^#/, '')
  return path.startsWith('/') ? path : `/${path}`
}

/**
 * The browser fires `hashchange` as a queued task, so in-app navigation also
 * tells subscribers straight away and the new route renders without a lag.
 */
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener('hashchange', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('hashchange', onChange)
  }
}

export function useHashPath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}

/**
 * Goes to `path`. With `replace`, the current history entry becomes `path`
 * instead of a new one being added, for a page that only corrects the address
 * it was opened at, so Back doesn't land on the address it corrected.
 */
export function navigate(path: string, { replace = false } = {}) {
  if (currentPath() === path) return
  if (replace) window.history.replaceState(window.history.state, '', `#${path}`)
  else window.location.hash = path
  for (const listener of listeners) listener()
}
