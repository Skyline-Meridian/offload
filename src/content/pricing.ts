import { Building2, GraduationCap, ListChecks, Network, Search, Ticket, UserPen, type LucideIcon } from 'lucide-react'

import type { OrgTypeKey } from '@/lib/constants'

/** The plan cards of the WordPress pricing page: their text, in the order of the page (GEN-6.3). */

export type PricingTone = 'playersTone' | 'clubsTone' | 'unionsTone' | 'brandsTone' | 'universitiesTone'

export type PricingCard = {
  id: string
  title: string
  tagline: string
  /** The plan type that sets the price. Null for the free player card. */
  organisationType: OrgTypeKey | null
  tone: PricingTone
  features: { label: string; icon: LucideIcon }[]
}

export const pricingIntro = {
  title: 'Pricing Plans',
  text: 'It cost less than your monthly coffee budget - Seriously!',
  note: "For queries on price, please e-mail ella.amory@offloadagency.com or reach out in the 'contact' section.",
} as const

export const pricingCards: readonly PricingCard[] = [
  {
    id: 'players',
    title: 'For Players',
    tagline: 'Connect with clubs',
    organisationType: null,
    tone: 'playersTone',
    features: [
      { label: 'Create your profile', icon: UserPen },
      { label: 'Highlight your skills', icon: ListChecks },
      { label: 'Connect with Clubs', icon: Building2 },
    ],
  },
  {
    id: 'clubs',
    title: 'For Clubs',
    tagline: 'Find more players',
    organisationType: 'CLUB',
    tone: 'clubsTone',
    features: [
      { label: 'Create your profile', icon: UserPen },
      { label: 'Manage club with multiple users', icon: Building2 },
      { label: 'Find Players', icon: Search },
    ],
  },
  {
    id: 'unions',
    title: 'For Unions',
    tagline: 'Create a network',
    organisationType: 'UNION',
    tone: 'unionsTone',
    features: [
      { label: 'Manage Union profile', icon: UserPen },
      { label: 'Create a network', icon: Network },
      { label: 'Find Players', icon: Search },
    ],
  },
  {
    id: 'brands',
    title: 'For Brands',
    tagline: 'Post your offers',
    organisationType: 'BRAND',
    tone: 'brandsTone',
    features: [
      { label: 'Manage Brand profile', icon: UserPen },
      { label: 'Sponsor Events', icon: Ticket },
      { label: 'Find Talents', icon: Search },
    ],
  },
  {
    id: 'universities',
    title: 'For Universities',
    tagline: 'Post your offers',
    organisationType: 'INSTITUTION',
    tone: 'universitiesTone',
    features: [
      { label: 'Manage uninversity profile', icon: UserPen },
      { label: 'Offer scholarships', icon: GraduationCap },
      { label: 'Find Players', icon: Search },
    ],
  },
]
