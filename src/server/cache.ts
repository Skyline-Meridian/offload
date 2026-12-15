import 'server-only'

import { revalidateTag } from 'next/cache'

import { log } from '@/server/log'

function bust(tag: string): void {
  try {
    revalidateTag(tag, 'max')
  } catch {
    // Outside a Next.js request (a script or the worker) there is no page cache to clear.
    log.debug('cache tag not cleared outside a request', { tag })
  }
}

/** The public page of an organisation is cached under this tag. Call after a change is committed. */
export function bustOrganisation(organisationId: string): void {
  bust(`org:${organisationId}`)
  bust(`org-offers:${organisationId}`)
}
