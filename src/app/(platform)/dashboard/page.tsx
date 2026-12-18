import { Activity, Briefcase, Building2, Inbox, Users, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { RegistrationsChart } from '@/components/dashboard/registrations-chart'
import { StartChecklist } from '@/components/dashboard/start-checklist'
import { StatGroup } from '@/components/dashboard/stat-group'
import { ResendVerification } from '@/components/auth/resend-verification'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Alert } from '@/components/ui/alert'
import type { OrgTypeKey } from '@/lib/constants'
import { startChecklist } from '@/lib/dashboard-start'
import { formatMoney } from '@/lib/format/money'
import { loginWithNext, routes } from '@/lib/routes'
import { getOrganisationStats } from '@/server/dal/organisation-stats'
import { billingStats } from '@/server/dal/staff-billing'
import { getStaffStats } from '@/server/dal/staff-stats'
import { getOwnPlayerProfile } from '@/server/dal/players'
import { getViewer, type Viewer } from '@/server/dal/viewer'
import { completenessFor } from '@/server/services/players/completeness'

export const metadata: Metadata = { title: 'Dashboard' }

async function StaffStart(): Promise<React.JSX.Element> {
  const [stats, billing] = await Promise.all([getStaffStats(), billingStats()])
  return (
    <main>
      <PageHeader title="Statistics" eyebrow="Staff" />
      <Container className="flex flex-col gap-xl py-xl">
        <StatGroup title="People" stats={stats.users} icon={Users} tone="accent" />
        <StatGroup title="Organisations" stats={stats.organisations} icon={Building2} tone="secondary" />
        <StatGroup title="Activity" stats={stats.activity} icon={Activity} tone="success" />
        <StatGroup
          title="Billing"
          icon={Wallet}
          tone="warning"
          stats={[
            { label: 'Monthly recurring revenue', value: formatMoney(billing.mrrPence), href: routes.staff.billing },
            {
              label: 'Failed payments in the last 30 days',
              value: billing.failedLast30,
              href: `${routes.staff.billing}?status=PAST_DUE`,
            },
            {
              label: 'Renewals in the next 30 days',
              value: billing.renewalsNext30,
              href: `${routes.staff.billing}?status=ACTIVE`,
            },
            ...billing.perPlan.map((p) => ({ label: p.plan, value: p.count, href: routes.staff.billing })),
          ]}
        />
        <RegistrationsChart data={stats.registrations} />
      </Container>
    </main>
  )
}

async function MemberStart({ viewer }: { viewer: Viewer }): Promise<React.JSX.Element> {
  let profilePercent: number | null = null
  if (viewer.role === 'PLAYER') {
    const profile = await getOwnPlayerProfile(viewer.user.id)
    if (profile) profilePercent = (await completenessFor(profile)).percent
  }
  const items = startChecklist({
    role: viewer.role,
    isEmailVerified: viewer.user.isEmailVerified,
    documentStatus: viewer.user.documentStatus,
    membershipStatus: viewer.membership?.status ?? null,
    organisationStatus: viewer.organisation?.status ?? null,
    hasSubscription: viewer.entitlements.subscription,
    profilePercent,
  })
  const emailAlert = !viewer.user.isEmailVerified ? (
    <Alert variant="warning">
      <p className="text-body">
        Please verify your email. Until you do, you cannot send documents for review, appear in directories, send
        messages or apply to offers.
      </p>
      <ResendVerification />
    </Alert>
  ) : null
  const title = `Welcome, ${viewer.user.firstName ?? 'there'}`

  // A manager of an organisation also sees how it is doing, beside the list of what is left to set up.
  if (viewer.role === 'MANAGER' && viewer.membership?.status === 'ACTIVE' && viewer.organisation) {
    const stats = await getOrganisationStats(viewer.organisation.id, viewer.organisation.type as OrgTypeKey)
    return (
      <main>
        <PageHeader title={title} eyebrow={`Manager, ${viewer.organisation.name}`} />
        <Container className="flex flex-col gap-lg py-xl">
          {emailAlert}
          <div className="grid items-start gap-lg lg:grid-cols-3">
            <div className="flex flex-col gap-lg lg:col-span-2">
              <StatGroup
                title={viewer.organisation.type === 'BRAND' ? 'Players linked to you' : 'Players'}
                stats={stats.players}
                icon={Users}
                tone="accent"
                columns={2}
              />
              <StatGroup title="Offers" stats={stats.offers} icon={Briefcase} tone="secondary" columns={2} />
              <StatGroup title="Applications" stats={stats.applications} icon={Inbox} tone="success" columns={2} />
            </div>
            <StartChecklist items={items} />
          </div>
        </Container>
      </main>
    )
  }

  return (
    <main>
      <PageHeader title={title} eyebrow={viewer.role === 'PLAYER' ? 'Player' : 'Manager'} />
      <Container size="narrow" className="flex flex-col gap-lg py-xl">
        {emailAlert}
        <StartChecklist items={items} />
      </Container>
    </main>
  )
}

export default async function DashboardPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.dashboard))
  if (viewer.permissions.has('stats.view')) return <StaffStart />
  return <MemberStart viewer={viewer} />
}
