import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../src/app/App'
import type { Catalogue } from '../src/catalogue/types'
import { fakeCatalogue } from './fakeCatalogue'

interface RenderAppOptions {
  catalogue?: Catalogue
  /** `production` hides Behavioural, as the deployed site does (ADR-0002). */
  mode?: 'development' | 'production'
}

/**
 * Seam 1: mount the whole app at a hash route, e.g. `/system-design/caching`.
 * Tests interact only through roles, labels and visible text.
 */
export function renderApp(route = '/', options: RenderAppOptions = {}) {
  const { catalogue = fakeCatalogue, mode = 'development' } = options
  window.location.hash = route
  const user = userEvent.setup()
  const mount = () => (
    <App catalogue={catalogue} showBehavioural={mode === 'development'} />
  )
  const view = render(mount())
  return {
    user,
    ...view,
    /** Unmount and mount a fresh app, as a reload would. */
    remount() {
      view.unmount()
      return render(mount())
    },
  }
}

/** The sidebar: the navigation that lists the open Section's Topics. */
export const sidebar = () => screen.getByRole('navigation', { name: 'Topics' })
