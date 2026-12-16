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
}: {
  section: TechnicalSection
  module: Module
  className: string
}) {
  if (!hasQuestions(module)) return null
  return (
    <Link
      className={className}
      to={moduleBankPath(section, module)}
      aria-label={`${module.title}: Module Question Bank`}
    >
      <Icon name="list-checks" />
      Module Question Bank
    </Link>
  )
}
