import { motion } from 'motion/react'
import { spring } from './motion'

/** A thin progress bar. Decorative: the text beside it always says the same. */
export function Meter({ value, total }: { value: number; total: number }) {
  const fraction = total > 0 ? value / total : 0
  return (
    // A span, so it can sit inside a button.
    <span className="meter" aria-hidden="true">
      {/* Scaled rather than sized, so filling it never reflows the page. */}
      <motion.span className="meter__fill" initial={false} animate={{ scaleX: fraction }} transition={spring} />
    </span>
  )
}
