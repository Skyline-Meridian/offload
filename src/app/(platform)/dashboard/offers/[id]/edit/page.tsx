import { redirect } from 'next/navigation'

import { routes } from '@/lib/routes'

/** Offers are edited in the form at the top of the offers page. This address stays so earlier links work. */
export default async function EditOfferPage({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  const { id } = await params
  redirect(/^[0-9a-f-]{36}$/i.test(id) ? `${routes.myOffers}?edit=${id}` : routes.myOffers)
}
