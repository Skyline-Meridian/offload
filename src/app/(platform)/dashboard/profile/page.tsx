import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { StaffProfileForm } from '@/components/dashboard/staff-profile-form'
import { VerificationPanel } from '@/components/dashboard/verification-panel'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { toEditorData } from '@/components/players/editor/editor-data'
import { PlayerEditor } from '@/components/players/editor/player-editor'
import { ManagerProfile } from '@/components/organisations/manager-profile'
import { toDateInputValue } from '@/lib/format/date'
import { getManagerIdentity } from '@/server/dal/organisations'
import { loginWithNext, routes } from '@/lib/routes'
import { getOwnPlayerProfile, getPlayerReferenceData } from '@/server/dal/players'
import { getViewer, type Viewer } from '@/server/dal/viewer'
import { completenessFor } from '@/server/services/players/completeness'

export const metadata: Metadata = { title: 'My profile' }

async function ManagerProfilePage({ userId }: { userId: string }): Promise<React.JSX.Element> {
  const [user, reference] = await Promise.all([getManagerIdentity(userId), getPlayerReferenceData()])
  if (!user) notFound()
  return (
    <main>
      <PageHeader title="My profile" eyebrow="Manager" />
      <Container className="grid items-start gap-lg py-xl lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ManagerProfile
            identity={{
              firstName: user.firstName ?? '',
              lastName: user.lastName ?? '',
              dateOfBirth: toDateInputValue(user.dateOfBirth),
              nationalities: user.nationalities,
              personalPhone: user.personalPhone ?? '',
              bio: user.bio ?? '',
              profilePictureId: user.profilePictureId ?? '',
            }}
            reference={{
              positions: [],
              skills: [],
              qualifications: [],
              countries: reference.countries.map((c) => ({ value: c.code, label: c.name })),
            }}
          />
        </div>
        <div className="lg:col-span-1">
          <VerificationPanel
            kind="MANAGER"
            documentStatus={user.documentStatus}
            isEmailVerified={user.isEmailVerified}
          />
        </div>
      </Container>
    </main>
  )
}

async function StaffProfilePage({ viewer }: { viewer: Viewer }): Promise<React.JSX.Element> {
  const user = await getManagerIdentity(viewer.user.id)
  if (!user) notFound()
  return (
    <main>
      <PageHeader title="My profile" eyebrow={viewer.role === 'ADMINISTRATOR' ? 'Administrator' : 'Offload admin'} />
      <Container size="narrow" className="py-xl">
        <StaffProfileForm
          data={{
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            personalPhone: user.personalPhone ?? '',
            profilePictureId: user.profilePictureId ?? '',
          }}
        />
      </Container>
    </main>
  )
}

export default async function ProfilePage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(`${routes.dashboard}/profile`))
  if (viewer.isStaff) return <StaffProfilePage viewer={viewer} />
  if (viewer.role === 'MANAGER') return <ManagerProfilePage userId={viewer.user.id} />
  if (viewer.role !== 'PLAYER') notFound()

  const [profile, reference] = await Promise.all([getOwnPlayerProfile(viewer.user.id), getPlayerReferenceData()])
  if (!profile) notFound()
  const completeness = await completenessFor(profile)
  const editorData = toEditorData({ ...profile, user: profile.user })

  return (
    <main>
      <PageHeader title="My profile" eyebrow="Player">
        <label className="flex flex-col gap-2xs">
          <span className="text-body">Your profile is {completeness.percent}% complete</span>
          <progress value={completeness.percent} max={100} className="w-full" />
        </label>
      </PageHeader>
      <Container className="grid items-start gap-lg py-xl lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PlayerEditor
            data={editorData}
            reference={{
              positions: reference.positions.map((p) => ({ value: p.id, label: p.label })),
              skills: reference.skills.map((s) => ({ value: s.id, label: s.label, kind: s.kind })),
              qualifications: reference.qualifications.map((q) => ({ value: q.id, label: q.label })),
              countries: reference.countries.map((c) => ({ value: c.code, label: c.name })),
            }}
          />
        </div>
        <div className="lg:col-span-1">
          <VerificationPanel
            kind="PLAYER"
            documentStatus={editorData.documentStatus}
            isEmailVerified={editorData.isEmailVerified}
          />
        </div>
      </Container>
    </main>
  )
}
