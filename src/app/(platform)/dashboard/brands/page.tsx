import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { PlayerBrands } from '@/components/brands/player-brands'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { loginWithNext, routes } from '@/lib/routes'
import { listPlayerBrands } from '@/server/dal/brand-links'
import { getViewer } from '@/server/dal/viewer'
import { canRespondToBrands } from '@/server/policies/brands'

export const metadata: Metadata = { title: 'Brands' }

/** A player's brands: the requests of brands to accept or decline, and the brands already on her profile. */
export default async function MyBrandsPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.myBrands))
  if (!canRespondToBrands(viewer)) notFound()
  const rows = await listPlayerBrands(viewer.user.id)
  return (
    <main>
      <PageHeader title="Brands" eyebrow="Player">
        A brand can add you to its players. It shows on your profile only after you accept.
      </PageHeader>
      <Container className="py-xl">
        {rows.length === 0 ? (
          <EmptyState title="No brands yet">Turn on “Open to brand partnerships” so brands can find you.</EmptyState>
        ) : (
          <PlayerBrands rows={rows} />
        )}
      </Container>
    </main>
  )
}
