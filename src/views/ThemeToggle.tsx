import { useState } from 'react'
import { rememberTheme, storedTheme, systemTheme, type Theme } from './theme'
import { Icon } from './Icon'

/** A per-viewer convenience: if storage is unavailable it simply isn't remembered. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => storedTheme() ?? systemTheme())
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    setTheme(next)
    document.documentElement.dataset.theme = next
    rememberTheme(next)
  }

  return (
    <button type="button" className="pop-button pop-button--icon" onClick={toggle}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      <span className="visually-hidden">Switch to {next} theme</span>
    </button>
  )
}
