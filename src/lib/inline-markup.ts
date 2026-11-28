export type InlinePart = { kind: 'text' | 'bold'; text: string } | { kind: 'link'; text: string; href: string }

const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g

/** Splits a line with `**bold**` and `[text](https://link)` into parts. Nothing else is interpreted, so content can never inject markup. */
export function parseInline(line: string): InlinePart[] {
  const parts: InlinePart[] = []
  let last = 0
  for (const match of line.matchAll(pattern)) {
    if (match.index > last) parts.push({ kind: 'text', text: line.slice(last, match.index) })
    if (match[1] !== undefined) parts.push({ kind: 'bold', text: match[1] })
    else parts.push({ kind: 'link', text: match[2]!, href: match[3]! })
    last = match.index + match[0].length
  }
  if (last < line.length) parts.push({ kind: 'text', text: line.slice(last) })
  return parts
}
