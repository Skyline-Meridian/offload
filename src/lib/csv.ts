const BOM = '\uFEFF'

/** One CSV cell. Quotes when needed, and stops spreadsheets from running a cell that starts like a formula. */
export function csvCell(value: string | number | boolean | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function csvLine(cells: readonly (string | number | boolean | null | undefined)[]): string {
  return `${cells.map(csvCell).join(',')}\r\n`
}

/** UTF-8 with a byte order mark, so Excel opens accented names correctly (ADM-7.6). */
export function withBom(text: string): Buffer {
  return Buffer.from(BOM + text, 'utf8')
}
