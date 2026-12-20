import 'server-only'

import type { AccountSettings } from '@/lib/view-models/account'
import { db } from '@/server/db'

export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      pendingEmail: true,
      isNewsletterOptedIn: true,
      newsletterConfirmedAt: true,
      isEmailVerified: true,
    },
  })
  if (!user) return null
  return {
    email: user.email,
    pendingEmail: user.pendingEmail,
    isNewsletterOptedIn: user.isNewsletterOptedIn,
    isNewsletterPending: user.isNewsletterOptedIn && !user.newsletterConfirmedAt,
    isEmailVerified: user.isEmailVerified,
  }
}
