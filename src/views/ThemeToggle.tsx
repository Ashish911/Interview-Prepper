import { useState } from 'react'
import { DEFAULT_THEME, type Theme } from './theme'

const MODE: Record<Theme, string> = { dark: 'night', light: 'day' }

/**
 * Switches between night and day for this visit, shown as the portfolio's
 * `mode: night`. It isn't remembered: the progress store is the only code that
 * writes to browser storage (spec #1).
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    setTheme(next)
    document.documentElement.dataset.theme = next
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle}>
      <span className="theme-toggle__key">mode:</span>{' '}
      <span className="theme-toggle__value">{MODE[theme]}</span>
      <span className="visually-hidden">, switch to {MODE[next]}</span>
    </button>
  )
}
