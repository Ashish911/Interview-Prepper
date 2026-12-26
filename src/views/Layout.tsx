import { useState, type ReactNode } from 'react'
import type { Section } from '../catalogue/types'
import { navigate } from '../routing/hashRoute'
import type { OpenPage } from '../routing/openPage'
import { pickerPath, sectionPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Sidebar } from './Sidebar'
import { Icon } from './Icon'
import { ThemeToggle } from './ThemeToggle'

interface LayoutProps {
  readonly openPage: OpenPage
  /** The Sections the top bar offers, in catalogue order. */
  readonly sections: readonly Section[]
  /** Changes on every route, so the phone menu closes after navigating. */
  readonly path: string
  readonly children: ReactNode
}

export function Layout({ openPage, sections, path, children }: LayoutProps) {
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
            <Icon name={menuOpen ? 'close' : 'sidebar'} />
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
            <Icon name="sidebar" />
            <span className="visually-hidden">{sidebarHidden ? 'Show Topics' : 'Hide Topics'}</span>
          </button>
        )}
        <Link className="brand" to={pickerPath()}>
          <BrandMark />
          <span className="brand__name">Interview-Prepper</span>
        </Link>
        <SectionNav sections={sections} open={section} />
        <ThemeToggle />
      </header>
      {section && (
        <div id="sidebar" className="shell__sidebar" data-open={menuOpen}>
          <Sidebar openPage={{ ...openPage, section }} other={otherSection(sections, section)} />
        </div>
      )}
      <main id="main" className="shell__main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}

/**
 * Every Section at the top of every page, the open one underlined, as in
 * docs/Design: links when there is room, a drop-down when there isn't.
 */
function SectionNav({ sections, open }: { readonly sections: readonly Section[]; readonly open: Section | null }) {
  return (
    <nav className="topbar__sections" aria-label="Choose a Section">
      {sections.map((s) => (
        <Link key={s.id} className="topbar__section" to={sectionPath(s)} aria-current={s.id === open?.id ? 'page' : undefined}>
          {s.title}
        </Link>
      ))}
      <select
        className="topbar__section-select"
        aria-label="Section"
        value={open?.id ?? ''}
        onChange={(event) => {
          const chosen = sections.find((s) => s.id === event.target.value)
          if (chosen) navigate(sectionPath(chosen))
        }}
      >
        {!open && <option value="">Sections</option>}
        {sections.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </select>
    </nav>
  )
}

/** Three stacked slabs, the top one in the accent: the Topics of a Module, one lit. */
function BrandMark() {
  return (
    <svg className="brand__mark" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M15 3L26 9L15 15L4 9Z" fill="var(--accent)" />
      <path d="M4 12.5L15 18.5L26 12.5V15.5L15 21.5L4 15.5Z" fill="currentColor" />
      <path d="M4 19L15 25L26 19V22L15 28L4 22Z" fill="currentColor" />
    </svg>
  )
}

/** A technical Section's sidebar offers the next technical Section across, as docs/Design offers Tech Stack and System Design. */
function otherSection(sections: readonly Section[], section: Section) {
  if (section.kind !== 'technical') return null
  return sections.find((s) => s.kind === 'technical' && s.id !== section.id) ?? null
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
