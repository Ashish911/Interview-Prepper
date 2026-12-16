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
  currentBank,
}: {
  section: TechnicalSection
  module: Module
  className: string
  /** The path of the Question Bank being shown, if any. */
  currentBank?: string
}) {
  if (!hasQuestions(module)) return null
  const to = moduleBankPath(section, module)
  return (
    <Link
      className={className}
      to={to}
      aria-label={`${module.title}: Module Question Bank`}
      aria-current={currentBank === to ? 'page' : undefined}
    >
      <Icon name="list-checks" />
      Module Question Bank
    </Link>
  )
}
