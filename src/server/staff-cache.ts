import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'

/** Every cached query window of the staff lists carries this tag, so a staff action can drop them all at once. */
export const STAFF_LISTS_TAG = 'staff-lists'

/**
 * Call at the top of a function marked `'use cache'` that fetches one query window of a staff list. The window is
 * kept for a short time, so the pages inside it are served without asking the database again, and it is dropped
 * straight away after any staff action.
 */
export function cacheStaffWindow(): void {
  cacheTag(STAFF_LISTS_TAG)
  cacheLife({ stale: 30, revalidate: 15, expire: 60 })
}
