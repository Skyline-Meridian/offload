import 'server-only'

import type { z } from 'zod'

import { DomainError } from '@/lib/errors'
import type { ReferenceList, referenceItemSchema, referenceListSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { listReference } from '@/server/dal/staff-reference'
import { db, type Tx } from '@/server/db'

type ItemValues = { id: string; label: string; sortOrder: number; isActive: boolean; country?: string | null }

/** Writes one entry of any of the six lists. Retiring an entry only sets `isActive` to false. */
async function writeItem(tx: Tx, list: ReferenceList, item: ItemValues): Promise<void> {
  const { id, label, sortOrder, isActive } = item
  if (list === 'positions') {
    await tx.position.upsert({
      where: { id },
      create: { id, label, sortOrder, isActive },
      update: { label, sortOrder, isActive },
    })
  } else if (list === 'soft-skills' || list === 'game-skills') {
    const kind = list === 'soft-skills' ? 'SOFT' : 'GAME'
    await tx.skill.upsert({
      where: { id },
      create: { id, label, sortOrder, isActive, kind },
      update: { label, sortOrder, isActive },
    })
  } else if (list === 'qualifications') {
    await tx.qualification.upsert({
      where: { id },
      create: { id, label, sortOrder, isActive },
      update: { label, sortOrder, isActive },
    })
  } else if (list === 'leagues') {
    await tx.league.upsert({
      where: { id },
      create: { id, name: label, sortOrder, isActive, country: item.country ?? null },
      update: { name: label, sortOrder, isActive, country: item.country ?? null },
    })
  } else {
    await tx.industry.upsert({
      where: { id },
      create: { id, label, sortOrder, isActive },
      update: { label, sortOrder, isActive },
    })
  }
}

/** Adds an entry or changes label, sort order and active state. */
export async function saveReferenceItem(
  list: ReferenceList,
  input: z.output<typeof referenceItemSchema>,
  isNew: boolean,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const { id, isActive } = input
    const existing = (await listReference(list)).some((r) => r.id === id)
    if (isNew && existing) throw new DomainError('exists', 'An entry with this id already exists.')
    if (!isNew && !existing) throw new DomainError('not-found', 'This entry was not found.')
    await writeItem(tx, list, { ...input, country: input.country ?? null })
    await audit(tx, {
      action: 'reference.saved',
      subjectType: 'Reference',
      subjectId: `${list}:${id}`,
      data: { list, isActive, isNew },
    })
  })
}

/**
 * Saves a whole list at once: the order of the active entries, then the order of the retired ones, with the new
 * entries added. Only rows that changed are written. Nothing is deleted.
 */
export async function saveReferenceList(
  list: ReferenceList,
  input: z.output<typeof referenceListSchema>,
): Promise<void> {
  const existing = new Map((await listReference(list)).map((row) => [row.id, row]))
  const ordered = [
    ...input.active.map((item) => ({ ...item, isActive: true })),
    ...input.inactive.map((item) => ({ ...item, isActive: false })),
  ]
  await db.$transaction(async (tx) => {
    let added = 0
    let changed = 0
    for (const [index, item] of ordered.entries()) {
      const row = existing.get(item.id)
      if (item.isNew && row) throw new DomainError('exists', `An entry with the id "${item.id}" already exists.`)
      if (!item.isNew && !row) throw new DomainError('not-found', 'An entry was removed meanwhile. Reload the page.')
      const values: ItemValues = {
        id: item.id,
        label: item.label,
        sortOrder: (index + 1) * 10,
        isActive: item.isActive,
        country: list === 'leagues' ? (item.country ?? null) : null,
      }
      if (row) {
        const same =
          row.label === values.label &&
          row.sortOrder === values.sortOrder &&
          row.isActive === values.isActive &&
          row.country === values.country
        if (same) continue
        changed += 1
      } else {
        added += 1
      }
      await writeItem(tx, list, values)
    }
    await audit(tx, {
      action: 'reference.saved',
      subjectType: 'Reference',
      subjectId: list,
      data: { list, added, changed },
    })
  })
}
