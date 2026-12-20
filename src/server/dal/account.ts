import 'server-only'

import { RATE_LIMITS } from '@/lib/constants'
import { newsletterCooldownSeconds } from '@/lib/format/newsletter'
import type { AccountSettings, NewsletterState } from '@/lib/view-models/account'
import { db } from '@/server/db'
import { peek } from '@/server/rate-limit'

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
  const newsletterState = newsletterStateOf(user.isNewsletterOptedIn, user.newsletterConfirmedAt)
  const { limit } = RATE_LIMITS.newsletterResendUser
  const resends = newsletterState === 'pending' ? await peek('newsletterResendUser', userId) : null
  return {
    email: user.email,
    pendingEmail: user.pendingEmail,
    newsletterState,
    newsletterCooldownSeconds: newsletterCooldownSeconds(user.newsletterChangedAt, new Date()),
    newsletterResends: resends
      ? {
          used: Math.min(resends.count, limit),
          limit,
          hoursUntilReset: Math.max(1, Math.ceil((resends.retryAfter ?? 0) / 3600)),
        }
      : null,
    isEmailVerified: user.isEmailVerified,
  }
}
