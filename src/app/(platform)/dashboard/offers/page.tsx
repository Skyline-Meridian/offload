import { Eye, Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { closeOfferAction, copyOfferAction, deleteOfferAction } from '@/actions/offer'
import { ConfirmActionDialog } from '@/components/dashboard/confirm-action-dialog'
import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { RowActionButton } from '@/components/dashboard/row-action-button'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { TabNav } from '@/components/dashboard/tab-nav'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { OfferForm } from '@/components/offers/offer-form'
import { groundAddress } from '@/components/organisations/editor/editor-data'
import { Alert } from '@/components/ui/alert'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { formatDate } from '@/lib/format/date'
import { pageNumber, pageOfList } from '@/lib/pagination'
import { loginWithNext, routes } from '@/lib/routes'
import type { ManagerOfferRow, OfferEditorData } from '@/lib/view-models/offers'
import { getOfferForEdit, getOfferReferenceData, listOrganisationOffers } from '@/server/dal/offers'
import { getViewer } from '@/server/dal/viewer'
import { db } from '@/server/db'
import { canEditOffer, canManageOffers } from '@/server/policies/offers'

export const metadata: Metadata = { title: 'My offers' }

const statusBadge: Record<ManagerOfferRow['status'], { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: 'Draft', variant: 'neutral' },
  PENDING: { label: 'Pending', variant: 'warning' },
  PUBLISHED: { label: 'Published', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'neutral' },
  EXPIRED: { label: 'Expired', variant: 'neutral' },
}

const statusOptions = Object.entries(statusBadge).map(([value, { label }]) => ({ value, label }))

const iconLink = 'text-heading hover:text-accent transition-fast p-2xs'

const text = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined

/**
 * Two tabs: the organisation's offers in a table with filters, and a form to create an offer. The pencil of a row opens
 * that offer in the form, on the second tab, through `?tab=create&edit=<id>`.
 */
export default async function MyOffersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.myOffers))
  if (!canManageOffers(viewer)) {
    return (
      <main>
        <PageHeader title="My offers" eyebrow="Manager" />
        <Container size="narrow" className="py-xl">
          <Alert variant="warning">You can create offers once your organisation is approved and published.</Alert>
        </Container>
      </main>
    )
  }
  const params = await searchParams
  const organisationId = viewer.organisation.id
  const requested = text(params.edit)
  const tab = params.tab === 'create' || requested ? 'create' : 'offers'

  const q = text(params.q)
  const status = statusOptions.find((s) => s.value === params.status)?.value
  const [offers, found] = await Promise.all([
    listOrganisationOffers(organisationId),
    requested && /^[0-9a-f-]{36}$/i.test(requested) ? getOfferForEdit(organisationId, requested) : null,
  ])
  const editing = found && canEditOffer(viewer, { organisationId, status: found.status }) ? found : undefined
  const tabs = [
    { key: 'offers', label: 'Offers' },
    { key: 'create', label: editing ? 'Edit offer' : 'Create an offer' },
  ]

  return (
    <main>
      <PageHeader title="My offers" eyebrow="Manager" />
      <Container className="flex flex-col gap-md py-xl">
        <TabNav label="Offers" basePath={routes.myOffers} tabs={tabs} active={tab} />
        {tab === 'create' ? (
          <CreateTab organisationId={organisationId} editing={editing} offerCount={offers.length} />
        ) : (
          <OffersTab
            offers={offers}
            q={q}
            status={status}
            page={pageNumber(typeof params.page === 'string' ? params.page : undefined)}
          />
        )}
      </Container>
    </main>
  )
}

async function CreateTab({
  organisationId,
  editing,
  offerCount,
}: {
  organisationId: string
  editing: OfferEditorData | undefined
  offerCount: number
}): Promise<React.JSX.Element> {
  const [reference, countries, organisation] = await Promise.all([
    getOfferReferenceData(),
    db.country.findMany({ orderBy: { name: 'asc' }, select: { code: true, name: true } }),
    db.organisation.findUniqueOrThrow({
      where: { id: organisationId },
      select: {
        mapAddress: true,
        placeId: true,
        latitude: true,
        longitude: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        region: true,
        postcode: true,
        country: true,
      },
    }),
  ])
  // The location starts as the offer's own, or as the organisation's address with its pin for a new offer.
  const address = groundAddress(
    editing
      ? {
          text: editing.location.text,
          placeId: editing.location.placeId,
          line1: editing.location.line1,
          line2: editing.location.line2,
          city: editing.location.city,
          region: editing.location.region,
          postcode: editing.location.postcode,
          country: editing.location.country,
          latitude: editing.location.latitude,
          longitude: editing.location.longitude,
        }
      : {
          text: organisation.mapAddress,
          placeId: organisation.placeId,
          line1: organisation.addressLine1,
          line2: organisation.addressLine2,
          city: organisation.city,
          region: organisation.region,
          postcode: organisation.postcode,
          country: organisation.country,
          latitude: organisation.latitude,
          longitude: organisation.longitude,
        },
    organisation.country,
  )
  return (
    <Card as="section">
      <h2 className="text-h4">{editing ? `Edit ${editing.title || 'the draft'}` : 'Create an offer'}</h2>
      <OfferForm
        // A new form after an offer is added, so the last one is not left in the fields.
        key={editing?.id ?? `new-${offerCount}`}
        offer={editing}
        positions={reference.positions.map((p) => ({ value: p.id, label: p.label }))}
        skills={reference.skills.map((s) => ({ value: s.id, label: s.label }))}
        countries={countries.map((c) => ({ value: c.code, label: c.name }))}
        address={address}
      />
      {editing ? (
        <Link href={routes.myOffers} className="text-link self-start">
          Cancel
        </Link>
      ) : null}
    </Card>
  )
}

function OffersTab({
  offers,
  q,
  status,
  page,
}: {
  offers: ManagerOfferRow[]
  q: string | undefined
  status: string | undefined
  page: number
}): React.JSX.Element {
  const filtered = offers.filter(
    (offer) => (!status || offer.status === status) && (!q || offer.title.toLowerCase().includes(q.toLowerCase())),
  )
  const list = pageOfList(filtered, page)
  const filtering = Boolean(q || status)
  return (
    <>
      <FilterForm basePath={routes.myOffers}>
        <TextField name="q" label="Search by title" defaultValue={q ?? ''} />
        <Select
          name="status"
          label="Status"
          options={statusOptions}
          placeholder="Any status"
          defaultValue={status}
          className="min-w-menu"
        />
      </FilterForm>

      <StaffTable
        caption="Your offers"
        head={['Offer', 'Status', 'Published', 'Expires', 'Applications', 'Actions']}
        empty={
          filtering
            ? 'No offers match these filters'
            : 'No offers yet. Use the Create an offer tab to add your first offer.'
        }
      >
        {list.rows.map((offer) => (
          <Row key={offer.id}>
            <Cell>
              {offer.title}
              {offer.closedByStaff ? (
                <>
                  {' '}
                  <Badge variant="error">Closed by Offload</Badge>
                  {offer.closedReason ? <span className="text-hint block">Reason: {offer.closedReason}</span> : null}
                </>
              ) : null}
            </Cell>
            <Cell>
              <Badge variant={statusBadge[offer.status].variant}>{statusBadge[offer.status].label}</Badge>
            </Cell>
            <Cell>{offer.publishedAt ? formatDate(offer.publishedAt) : '–'}</Cell>
            <Cell>{offer.expiresAt ? formatDate(offer.expiresAt) : '–'}</Cell>
            <Cell>
              {offer.applicationCount > 0 ? (
                <Link href={`${routes.applications}?offerId=${offer.id}`} className="text-link">
                  {offer.applicationCount}
                </Link>
              ) : (
                offer.applicationCount
              )}
            </Cell>
            <Cell>
              <div className="flex items-start gap-2xs">
                {['DRAFT', 'PENDING', 'PUBLISHED'].includes(offer.status) ? (
                  <Link
                    href={routes.editOffer(offer.id)}
                    aria-label={`Edit ${offer.title}`}
                    title={`Edit ${offer.title}`}
                    className={iconLink}
                  >
                    <Icon icon={Pencil} size="md" />
                  </Link>
                ) : null}
                {offer.status === 'PUBLISHED' ? (
                  <>
                    <Link
                      href={routes.offer(offer.id)}
                      aria-label={`View ${offer.title}`}
                      title={`View ${offer.title}`}
                      className={iconLink}
                    >
                      <Icon icon={Eye} size="md" />
                    </Link>
                    <ConfirmActionDialog
                      action={closeOfferAction}
                      hidden={{ offerId: offer.id }}
                      icon="close"
                      triggerLabel={`Close ${offer.title}`}
                      title="Close this offer?"
                      description="Players can no longer apply. The applications you already have stay."
                      confirmLabel="Close the offer"
                    />
                  </>
                ) : null}
                {offer.canCopy ? (
                  <RowActionButton
                    action={copyOfferAction}
                    icon="copy"
                    label={`Copy ${offer.title}`}
                    hidden={{ offerId: offer.id }}
                  />
                ) : null}
                {offer.applicationCount === 0 ? (
                  <ConfirmActionDialog
                    action={deleteOfferAction}
                    hidden={{ offerId: offer.id }}
                    icon="delete"
                    triggerLabel={`Delete ${offer.title}`}
                    title="Delete this offer?"
                    description="The offer is removed for good."
                    confirmLabel="Delete"
                  />
                ) : null}
              </div>
            </Cell>
          </Row>
        ))}
      </StaffTable>
      {list.total > 0 ? (
        <Pager
          basePath={routes.myOffers}
          params={{ q, status }}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      ) : null}
    </>
  )
}
