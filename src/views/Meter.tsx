/** A thin progress bar. Decorative: the text beside it always says the same. */
export function Meter({ value, total }: { value: number; total: number }) {
  const percent = total > 0 ? (value / total) * 100 : 0
  return (
    <div className="meter" aria-hidden="true">
      <span className="meter__fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
