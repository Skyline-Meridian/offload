import { redirect } from 'next/navigation'

import { routes } from '@/lib/routes'

/** Verification now sits on the profile page. This address stays so links in earlier emails and notifications work. */
export default function VerificationPage(): never {
  redirect(routes.verification)
}
