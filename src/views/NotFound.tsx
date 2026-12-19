import type { Section } from '../catalogue/types'
import { pickerPath, sectionPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'

export function NotFound({ section }: { section: Section | null }) {
  return (
    <div className="page page--narrow not-found">
      <p className="eyebrow">404</p>
      <h1>Not found</h1>
      <p>There’s no Topic or Step at this address. It may have moved, or the link may be mistyped.</p>
      <div className="button-row">
        {section && (
          <Link className="pop-button pop-button--primary" to={sectionPath(section)}>
            <Icon name="arrow-left" />
            Back to {section.title}
          </Link>
        )}
        <Link className="pop-button" to={pickerPath()}>
          <Icon name="grid" />
          All Sections
        </Link>
      </div>
    </div>
  )
}
