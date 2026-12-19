import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/auth/login-form'
import { Alert } from '@/components/ui/alert'
import { AuthHeroPage } from '@/components/layout/auth-hero-page'
import { routes, safeNextPath } from '@/lib/routes'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Log in' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  const next = typeof params.next === 'string' ? safeNextPath(params.next, '') : ''
  if (await getViewer()) redirect(next || routes.dashboard)
  return (
    <AuthHeroPage>
      <h1 className="text-h2">Login to Offload</h1>
      {params.reset ? (
        <Alert variant="success">Your password has been changed. Log in with your new password.</Alert>
      ) : null}
      <LoginForm next={next || undefined} />
    </AuthHeroPage>
  )
}
