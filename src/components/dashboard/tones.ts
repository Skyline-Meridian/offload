export type Tone = 'accent' | 'secondary' | 'success' | 'warning'

/** The colours of a dashboard group: the strip on its cards and the tinted tile behind its icon. */
export const tones: Record<Tone, { strip: string; tile: string }> = {
  accent: { strip: 'bg-accent', tile: 'bg-accent-surface text-accent' },
  secondary: { strip: 'bg-secondary', tile: 'bg-secondary-surface text-secondary' },
  success: { strip: 'bg-success', tile: 'bg-success-surface text-success' },
  warning: { strip: 'bg-warning', tile: 'bg-warning-surface text-warning' },
}
