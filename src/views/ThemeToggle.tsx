import { useState } from 'react'
import { DEFAULT_THEME, type Theme } from './theme'

const MODE: Record<Theme, string> = { dark: 'night', light: 'day' }

/**
 * Switches between day and night for this visit, shown as `Mode: day`. It
 * isn't remembered: the progress store is the only code that writes to
 * browser storage (spec #1).
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    setTheme(next)
    document.documentElement.dataset.theme = next
  }

  return (
    <button type="button" className="pop-button theme-toggle" onClick={toggle}>
      Mode: {MODE[theme]}
      <span className="visually-hidden">, switch to {MODE[next]}</span>
    </button>
  )
}
