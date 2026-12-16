export type Theme = 'light' | 'dark'

const KEY = 'interview-prepper:theme'

/** The theme the viewer picked last time, if storage remembers one. */
export function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** A per-viewer convenience: if storage is unavailable it simply isn't remembered. */
export function rememberTheme(theme: Theme) {
  try {
    window.localStorage.setItem(KEY, theme)
  } catch {
    // Not remembered; the theme still applies for this visit.
  }
}

/** Applies the remembered theme before first paint; called from the entry point. */
export function applyStoredTheme() {
  const theme = storedTheme()
  if (theme) document.documentElement.dataset.theme = theme
}
