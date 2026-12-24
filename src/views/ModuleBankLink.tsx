import { hasQuestions } from '../catalogue/questionBanks'
import type { Module, TechnicalSection } from '../catalogue/types'
import { Link } from '../routing/Link'
import { moduleBankPath } from '../routing/paths'
import { Icon } from './Icon'

/** The way into a Module's pooled Question Bank, when it has any Questions. */
export function ModuleBankLink({
  section,
  module,
  className,
  isOpen = false,
  label = 'Module Question Bank',
}: {
  section: TechnicalSection
  module: Module
  className: string
  /** Whether this bank is the page on screen. */
  isOpen?: boolean
  /** The visible words; it is always announced as "<Module>: Module Question Bank". */
  label?: string
}) {
  if (!hasQuestions(module)) return null
  return (
    <Link
      className={className}
      to={moduleBankPath(section, module)}
      aria-label={`${module.title}: Module Question Bank`}
      aria-current={isOpen ? 'page' : undefined}
    >
      <Icon name="list-checks" />
      {label}
    </Link>
  )
}
