import { Tag } from './iso'
import { textWidth } from './wrap'

/** The frame's name, a strong plate at the top right, shared by the diagram visuals. */
export function TitleTag({ text, width, margin, scale }: { text: string; width: number; margin: number; scale: number }) {
  return (
    <Tag
      x={width - ((textWidth(text, 12.33) + 16) * scale) / 2 - margin}
      y={22}
      text={text}
      tone="violet"
      className="tag--strong"
      scale={scale}
    />
  )
}
