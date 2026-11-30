import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { BrandPlayers } from '@/components/brands/brand-players'
import { SubscriptionRequired } from '@/components/gates'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/button'
import { messages } from '@/lib/messages'
import { loginWithNext, routes } from '@/lib/routes'
import { listBrandPlayers } from '@/server/dal/brand-links'
import { getViewer } from '@/server/dal/viewer'
import { canManageBrandPlayers, isBrandManager } from '@/server/policies/brands'

export const metadata: Metadata = { title: 'Brand players' }

/** The players of a brand. The brand adds them from their profile; they show on the brand page once they accept. */
export default async function BrandPlayersPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.brandPlayers))
  if (!isBrandManager(viewer)) notFound()
  if (!canManageBrandPlayers(viewer)) return <SubscriptionRequired message={messages.playersNeedSubscription} />
  const rows = await listBrandPlayers(viewer.organisation.id)
  return (
    <main>
      <PageHeader title="Brand players" eyebrow="Manager">
        Find a player in the players list and choose “Add to my brand” on her profile. She is asked to accept.
      </PageHeader>
      <Container className="flex flex-col gap-lg py-xl">
        <div>
          <LinkButton href={routes.players}>Find players</LinkButton>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No players yet">Players you add will be listed here.</EmptyState>
        ) : (
          <BrandPlayers rows={rows} />
        )}
      </Container>
    </main>
  )
}
