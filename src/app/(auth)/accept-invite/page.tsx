import type { Metadata } from 'next'

import { AcceptInviteForm } from '@/components/auth/accept-invite-form'
import { AuthPage } from '@/components/layout/auth-page'
import { Alert } from '@/components/ui/alert'
import { checkInvite } from '@/server/services/accounts/staff'

export const metadata: Metadata = { title: 'Accept invitation' }

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''
  const invite = token ? await checkInvite(token) : { ok: false as const }
  if (!invite.ok) {
    return (
      <AuthPage title="Invitation">
        <Alert variant="error">
          This invitation is invalid or has expired. Ask an Administrator to send a new one.
        </Alert>
      </AuthPage>
    )
  }
  return (
    <AuthPage title={`Welcome${invite.firstName ? `, ${invite.firstName}` : ''}`}>
      <p className="text-body">Choose a password to finish setting up your Offload staff account.</p>
      <AcceptInviteForm token={token} />
    </AuthPage>
  )
}
