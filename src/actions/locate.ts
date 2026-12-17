'use server'

import { z } from 'zod'

import { messages } from '@/lib/messages'
import type { LocateResult } from '@/lib/locate'
import { getViewer } from '@/server/dal/viewer'
import { canEditOrganisation } from '@/server/policies/organisations'
import { consume } from '@/server/rate-limit'
import { locateAddress } from '@/server/services/organisations/locate'

const text = z.string().trim().max(200)

const addressSchema = z.object({
  addressLine1: text,
  addressLine2: text,
  city: text,
  region: text,
  postcode: z.string().trim().max(20),
  country: z.string().trim().length(2),
})

/** Lookups one person may make per hour. A person fixing an address makes a handful. */
const LOOKUPS_PER_HOUR = 60

/**
 * Finds an organisation address on the map, for the address form. Only a manager who may edit their organisation, or
 * staff who may edit organisations, can use it, so the server key cannot be used by anyone else.
 */
export async function locateAddressAction(input: unknown): Promise<LocateResult> {
  const viewer = await getViewer()
  const allowed =
    viewer !== null &&
    (viewer.permissions.has('organisations.edit') ||
      (viewer.organisation !== null && canEditOrganisation(viewer, viewer.organisation)))
  if (!viewer || !allowed) return { status: 'unavailable', message: messages.notAllowed }
  const parsed = addressSchema.safeParse(input)
  if (!parsed.success) return { status: 'unavailable', message: 'Choose a country and add the address first.' }
  if (parsed.data.addressLine1 === '' && parsed.data.city === '')
    return { status: 'unavailable', message: 'Add the address and the town first.' }
  if (!(await consume(`locate:${viewer.user.id}`, LOOKUPS_PER_HOUR, 3600)).allowed)
    return { status: 'unavailable', message: messages.tooManyRequests }
  return locateAddress(parsed.data)
}
