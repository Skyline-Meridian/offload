import { redirect } from 'next/navigation'

import { routes } from '@/lib/routes'

/** A new offer is made with the form at the top of the offers page. This address stays so earlier links work. */
export default function NewOfferPage(): never {
  redirect(`${routes.myOffers}?tab=create`)
}
