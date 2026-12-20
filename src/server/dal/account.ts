import 'server-only'

import { newsletterCooldownSeconds } from '@/lib/format/newsletter'
import type { AccountSettings, NewsletterState } from '@/lib/view-models/account'
import { db } from '@/server/db'

function newsletterStateOf(isOptedIn: boolean, confirmedAt: Date | null): NewsletterState {
  if (isOptedIn) return confirmedAt ? 'subscribed' : 'pending'
  return confirmedAt ? 'unsubscribed' : 'never'
}

export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      pendingEmail: true,
      isNewsletterOptedIn: true,
      newsletterConfirmedAt: true,
      newsletterChangedAt: true,
      isEmailVerified: true,
    },
  })
  if (!user) return null
  return {
    email: user.email,
    pendingEmail: user.pendingEmail,
    newsletterState: newsletterStateOf(user.isNewsletterOptedIn, user.newsletterConfirmedAt),
    newsletterCooldownSeconds: newsletterCooldownSeconds(user.newsletterChangedAt, new Date()),
    isEmailVerified: user.isEmailVerified,
  }
}
