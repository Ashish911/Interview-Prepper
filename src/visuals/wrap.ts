/**
 * Breaks text into lines of at most `width` characters at spaces, for SVG text,
 * which never wraps itself. A word longer than a line gets a line of its own.
 * Past `maxLines` the last line ends in an ellipsis.
 */
export function wrap(text: string, width: number, maxLines = 3): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line)
      line = word
    } else {
      line = line ? `${line} ${word}` : word
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(0, width - 1))}…`
  return kept
}

/** Roughly how wide monospace text is, in SVG units, at a font size. */
export const textWidth = (text: string, fontSize: number) => text.length * fontSize * 0.6
