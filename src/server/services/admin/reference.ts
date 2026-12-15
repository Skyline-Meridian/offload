import 'server-only'

import type { z } from 'zod'

import { DomainError } from '@/lib/errors'
import type { ReferenceList, referenceItemSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { listReference } from '@/server/dal/staff-reference'
import { db } from '@/server/db'

/** Adds an entry or changes label, sort order and active state. Retiring an entry only sets `isActive` to false. */
export async function saveReferenceItem(
  list: ReferenceList,
  input: z.output<typeof referenceItemSchema>,
  isNew: boolean,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const { id, label, sortOrder, isActive } = input
    const existing = (await listReference(list)).some((r) => r.id === id)
    if (isNew && existing) throw new DomainError('exists', 'An entry with this id already exists.')
    if (!isNew && !existing) throw new DomainError('not-found', 'This entry was not found.')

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
        create: { id, name: label, sortOrder, isActive, country: input.country ?? null },
        update: { name: label, sortOrder, isActive, country: input.country ?? null },
      })
    } else {
      await tx.industry.upsert({
        where: { id },
        create: { id, label, sortOrder, isActive },
        update: { label, sortOrder, isActive },
      })
    }
    await audit(tx, {
      action: 'reference.saved',
      subjectType: 'Reference',
      subjectId: `${list}:${id}`,
      data: { list, isActive, isNew },
    })
  })
}
