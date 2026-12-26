import { useState } from 'react'

interface ResetButtonProps {
  readonly className: string
  readonly label: string
  /** What the button says once armed, e.g. "Press again to clear Caching". */
  readonly confirm: string
  readonly onReset: () => void
}

/** A reset that asks twice: the first press arms it, the second clears. */
export function ResetButton({ className, label, confirm, onReset }: ResetButtonProps) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (!armed) return setArmed(true)
        onReset()
        setArmed(false)
      }}
    >
      {armed ? confirm : label}
    </button>
  )
}
