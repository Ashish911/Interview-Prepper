import type { ReactNode } from 'react'

/**
 * Inline emphasis for Step explanations: `**bold**` and `` `code` ``, nothing
 * more. Topic content is typed data, not markdown (ADR-0001); this only keeps
 * key terms and identifiers readable.
 */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const pattern = /\*\*(.+?)\*\*|`([^`]+)`/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    const [, bold, code] = match
    parts.push(
      bold !== undefined ? <strong key={match.index}>{bold}</strong> : <code key={match.index}>{code}</code>,
    )
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}
