import type { Module, Section } from '../catalogue/types'
import { Link } from '../routing/Link'
import { modulePath, sectionPath } from '../routing/paths'

export interface BreadcrumbProps {
  readonly section: Section
  /** The Module the page sits in, linked after its Section. */
  readonly module?: Module | null
  /** Plain text after the links, naming the page where that helps, e.g. "Module 03". */
  readonly trail?: string
}

/** Where a page sits in the catalogue, linking back up it. */
export function Breadcrumb({ section, module, trail }: BreadcrumbProps) {
  return (
    <p className="breadcrumb">
      <Link to={sectionPath(section)}>{section.title}</Link>
      {module && (
        <>
          {' / '}
          <Link to={modulePath(section, module)}>{module.title}</Link>
        </>
      )}
      {trail && ` / ${trail}`}
    </p>
  )
}
