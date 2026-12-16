import { useState, type ReactNode } from 'react'
import type { Section } from '../catalogue/types'
import { pickerPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Sidebar } from './Sidebar'
import { Icon } from './Icon'
import { ThemeToggle } from './ThemeToggle'

interface LayoutProps {
  /** The Section whose Modules and Topics the sidebar lists; none on the picker. */
  readonly section: Section | null
  readonly currentTopicId?: string
  /** The path of the Question Bank being shown, if any. */
  readonly currentBank?: string
  /** The picker is the page "All Sections" leads to, so it doesn't link to itself. */
  readonly onPicker: boolean
  /** Changes on every route, so the phone menu closes after navigating. */
  readonly path: string
  readonly children: ReactNode
}

export function Layout({ section, currentTopicId, currentBank, onPicker, path, children }: LayoutProps) {
  // The phone menu is open for the page it was opened on, so navigating closes it.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === path

  return (
    <div className={section ? 'shell shell--with-sidebar' : 'shell'}>
      <a className="skip-link" href="#main" onClick={skipToMain}>
        Skip to content
      </a>
      <header className="topbar">
        {section && (
          <button
            type="button"
            className="pop-button topbar__menu"
            aria-expanded={menuOpen}
            aria-controls="sidebar"
            onClick={() => setMenuOpenOn(menuOpen ? null : path)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
            <span className="visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        )}
        <Link className="brand" to={pickerPath()}>
          <Icon name="book" className="brand__mark" />
          <span className="brand__name">
            Interview-<span className="brand__accent">Prepper</span>
          </span>
        </Link>
        {!onPicker && (
          <Link className="topbar__sections" to={pickerPath()}>
            <Icon name="grid" />
            <span>All Sections</span>
          </Link>
        )}
        <ThemeToggle />
      </header>
      {section && (
        <div id="sidebar" className="shell__sidebar" data-open={menuOpen}>
          <Sidebar section={section} currentTopicId={currentTopicId} currentBank={currentBank} />
        </div>
      )}
      <main id="main" className="shell__main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}

/** Hash routing owns `#`, so the skip link moves focus itself. */
function skipToMain(event: React.MouseEvent) {
  event.preventDefault()
  document.getElementById('main')?.focus()
}
