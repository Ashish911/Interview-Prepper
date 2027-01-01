import type { Section } from '../catalogue/types'
import { pickerPath, sectionPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'

export function NotFound({ section }: { section: Section | null }) {
  return (
    <DeadEnd section={section} eyebrow="404" title="Not found">
      There’s no Topic or Step at this address. It may have moved, or the link may be mistyped.
    </DeadEnd>
  )
}

/** A page that threw while drawing, in place of the blank screen it would leave. */
export function PageFailed({ section }: { section: Section | null }) {
  return (
    <DeadEnd section={section} eyebrow="Error" title="This page failed to draw">
      Something on it broke. Try another page, or reload this one.
    </DeadEnd>
  )
}

interface DeadEndProps {
  readonly section: Section | null
  readonly eyebrow: string
  readonly title: string
  readonly children: string
}

/** A dead end, with the ways back: the Section it was in, and all Sections. */
function DeadEnd({ section, eyebrow, title, children }: DeadEndProps) {
  return (
    <div className="page page--narrow not-found">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{children}</p>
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
