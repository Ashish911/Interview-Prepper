import { useState, type ReactNode } from 'react'
import type { OpenPage } from '../routing/openPage'
import { pickerPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Sidebar } from './Sidebar'
import { Icon } from './Icon'
import { ThemeToggle } from './ThemeToggle'

interface LayoutProps {
  readonly openPage: OpenPage
  /** Changes on every route, so the phone menu closes after navigating. */
  readonly path: string
  readonly children: ReactNode
}

export function Layout({ openPage, path, children }: LayoutProps) {
  const { section } = openPage
  // The phone menu is open for the page it was opened on, so navigating closes it.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === path
  // On a wide screen the sidebar can be folded away for the visit, giving the page the full width.
  const [sidebarHidden, setSidebarHidden] = useState(false)

  return (
    <div className={shellClass(Boolean(section), sidebarHidden)}>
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
        {section && (
          <button
            type="button"
            className="pop-button topbar__collapse"
            aria-expanded={!sidebarHidden}
            aria-controls="sidebar"
            title={sidebarHidden ? 'Show Topics' : 'Hide Topics'}
            onClick={() => setSidebarHidden(!sidebarHidden)}
          >
            <Icon name={sidebarHidden ? 'panel-left-open' : 'panel-left-close'} />
            <span className="visually-hidden">{sidebarHidden ? 'Show Topics' : 'Hide Topics'}</span>
          </button>
        )}
        <Link className="brand" to={pickerPath()}>
          <Icon name="book" className="brand__mark" />
          <span className="brand__name">
            Interview-<span className="brand__accent">Prepper</span>
          </span>
        </Link>
        {!openPage.isPicker && (
          <Link className="topbar__sections" to={pickerPath()}>
            <Icon name="grid" />
            <span>All Sections</span>
          </Link>
        )}
        <ThemeToggle />
      </header>
      {section && (
        <div id="sidebar" className="shell__sidebar" data-open={menuOpen}>
          <Sidebar openPage={{ ...openPage, section }} />
        </div>
      )}
      <main id="main" className="shell__main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}

function shellClass(withSidebar: boolean, sidebarHidden: boolean) {
  if (!withSidebar) return 'shell'
  return sidebarHidden ? 'shell shell--with-sidebar shell--sidebar-hidden' : 'shell shell--with-sidebar'
}

/** Hash routing owns `#`, so the skip link moves focus itself. */
function skipToMain(event: React.MouseEvent) {
  event.preventDefault()
  document.getElementById('main')?.focus()
}
