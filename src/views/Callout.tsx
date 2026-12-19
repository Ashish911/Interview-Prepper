import type { Callout as CalloutData, CalloutKind } from '../catalogue/types'
import { Icon, type IconName } from './Icon'

const LABELS: Record<CalloutKind, { label: string; icon: IconName }> = {
  'key-idea': { label: 'Key idea', icon: 'lightbulb' },
  'watch-out': { label: 'Watch out', icon: 'triangle-alert' },
}

export function Callout({ callout }: { callout: CalloutData }) {
  const { label, icon } = LABELS[callout.kind]
  const id = `callout-${callout.kind}`
  return (
    <aside className={`callout callout--${callout.kind}`} role="note" aria-labelledby={id}>
      <span className="callout__icon">
        <Icon name={icon} />
      </span>
      <div>
        <p id={id} className="callout__label">
          {label}
        </p>
        <p className="callout__text">{callout.text}</p>
      </div>
    </aside>
  )
}
