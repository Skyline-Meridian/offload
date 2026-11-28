import 'server-only'

import { db } from '@/server/db'

export type AccountSettings = {
  email: string
  pendingEmail: string | null
  isNewsletterOptedIn: boolean
  isEmailVerified: boolean
}

export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  return db.user.findUnique({
    where: { id: userId },
    select: { email: true, pendingEmail: true, isNewsletterOptedIn: true, isEmailVerified: true },
  })
}
