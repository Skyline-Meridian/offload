import { createLucideIcon } from 'lucide-react'

/** A cap, for the number of caps of a player. The icon set has no cap, so it is drawn here in the same style. */
export const CapIcon = createLucideIcon('cap', [
  ['path', { d: 'M4 15a8 8 0 0 1 16 0', key: 'dome' }],
  ['path', { d: 'M2.5 15h19a4 4 0 0 1-4 3.5H9', key: 'brim' }],
  ['path', { d: 'M12 7V5', key: 'button' }],
])
