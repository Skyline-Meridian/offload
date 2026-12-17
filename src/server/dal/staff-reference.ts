import 'server-only'

import type { ReferenceList } from '@/lib/validation/staff'
import { db } from '@/server/db'

export type ReferenceItem = { id: string; label: string; sortOrder: number; isActive: boolean; country: string | null }

/** The countries a league can belong to, by name. */
export async function listCountries(): Promise<{ code: string; name: string }[]> {
  return db.country.findMany({ orderBy: { name: 'asc' }, select: { code: true, name: true } })
}

/** The six reference lists share one shape: label, sort order and active (ADM-11.1). */
export async function listReference(list: ReferenceList): Promise<ReferenceItem[]> {
  const order = [{ sortOrder: 'asc' as const }, { id: 'asc' as const }]
  switch (list) {
    case 'positions':
      return (await db.position.findMany({ orderBy: order })).map((r) => ({
        id: r.id,
        label: r.label,
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        country: null,
      }))
    case 'soft-skills':
    case 'game-skills':
      return (
        await db.skill.findMany({ where: { kind: list === 'soft-skills' ? 'SOFT' : 'GAME' }, orderBy: order })
      ).map((r) => ({
        id: r.id,
        label: r.label,
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        country: null,
      }))
    case 'qualifications':
      return (await db.qualification.findMany({ orderBy: order })).map((r) => ({
        id: r.id,
        label: r.label,
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        country: null,
      }))
    case 'leagues':
      return (await db.league.findMany({ orderBy: order })).map((r) => ({
        id: r.id,
        label: r.name,
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        country: r.country,
      }))
    case 'industries':
      return (await db.industry.findMany({ orderBy: order })).map((r) => ({
        id: r.id,
        label: r.label,
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        country: null,
      }))
  }
}
