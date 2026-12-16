import { useState } from 'react'
import { systemTheme, type Theme } from './theme'
import { Icon } from './Icon'

/**
 * Switches between light and dark for this visit. It isn't remembered: the
 * progress store is the only code that writes to browser storage (spec #1).
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(systemTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    setTheme(next)
    document.documentElement.dataset.theme = next
  }

  return (
    <button type="button" className="pop-button pop-button--icon" onClick={toggle}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      <span className="visually-hidden">Switch to {next} theme</span>
    </button>
  )
}
