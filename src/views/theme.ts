export type Theme = 'light' | 'dark'

/** The viewer's system preference; the toggle overrides it for this visit only. */
export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
