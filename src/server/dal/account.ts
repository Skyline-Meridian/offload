import 'server-only'

import type { AccountSettings } from '@/lib/view-models/account'
import { db } from '@/server/db'

export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  return db.user.findUnique({
    where: { id: userId },
    select: { email: true, pendingEmail: true, isNewsletterOptedIn: true, isEmailVerified: true },
  })
}
