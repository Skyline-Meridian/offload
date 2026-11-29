'use client'

import { useState } from 'react'

import { subscribeToPlan } from '@/actions/billing'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { LinkButton } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { pricingCards, pricingIntro, type PricingCard, type PricingTone } from '@/content/pricing'
import { useSection } from '@/hooks/use-section'
import { cn } from '@/lib/cn'
import { loginWithNext, routes } from '@/lib/routes'
import type { PlanCardData } from '@/lib/view-models/billing'

export type BuyState = { allowed: true } | { allowed: false; reason: string; showLogin?: boolean }

/** The colours of each card: the head, the price, and the button (which keeps the Button look in that colour). */
const tones: Record<PricingTone, { head: string; price: string; button: string }> = {
  playersTone: {
    head: 'bg-accent-hover',
    price: 'text-accent-hover',
    button: 'bg-accent-hover border-accent-hover hover:text-accent-hover hover:border-accent-hover',
  },
  clubsTone: {
    head: 'bg-heading',
    price: 'text-heading',
    button: 'bg-heading border-heading hover:text-heading hover:border-heading',
  },
  unionsTone: {
    head: 'bg-secondary-hover',
    price: 'text-secondary-hover',
    button: 'bg-secondary-hover border-secondary-hover hover:text-secondary-hover hover:border-secondary-hover',
  },
  brandsTone: {
    head: 'bg-accent',
    price: 'text-accent',
    button: '',
  },
  universitiesTone: {
    head: 'bg-secondary',
    price: 'text-secondary',
    button: 'bg-secondary border-secondary-hover hover:text-secondary hover:border-secondary',
  },
}

function poundsOnly(pence: number): string {
  return `£${pence % 100 === 0 ? pence / 100 : (pence / 100).toFixed(2)}`
}

function CardShell({
  card,
  price,
  unit,
  children,
}: {
  card: PricingCard
  price: string
  unit: string
  children: React.ReactNode
}): React.JSX.Element {
  const tone = tones[card.tone]
  return (
    <li className="bg-surface rounded-pill flex flex-col overflow-hidden">
      <div className={cn('on-dark flex flex-col items-center gap-2xs px-md py-md text-center', tone.head)}>
        <h3 className="text-h2">{card.title}</h3>
        <p className="text-body">{card.tagline}</p>
      </div>
      <div className="flex flex-1 flex-col items-center gap-md px-lg py-lg">
        <div className="flex flex-col items-center gap-2xs text-center">
          <p className={cn('text-price', tone.price)}>{price}</p>
          <p className="text-body">{unit}</p>
        </div>
        <ul className="w-full">
          {card.features.map((feature) => (
            <li
              key={feature.label}
              className="border-border flex items-center gap-xs border-b px-xs py-xs last:border-b-0"
            >
              <Icon icon={feature.icon} size="sm" className="text-text-light" />
              <span className="text-hint">{feature.label}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col items-center gap-xs">{children}</div>
      </div>
    </li>
  )
}

function PaidCard({
  card,
  plan,
  state,
}: {
  card: PricingCard
  plan: PlanCardData
  state: BuyState
}): React.JSX.Element {
  const { state: result, formAction } = useSection(subscribeToPlan)
  const tone = tones[card.tone]
  return (
    <CardShell
      card={card}
      price={poundsOnly(plan.amountPence)}
      unit={plan.interval === 'MONTH' ? 'Per Month' : 'Per Year'}
    >
      {state.allowed ? (
        <form action={formAction} className="flex flex-col items-center gap-xs">
          <FormMessage state={result} />
          <input type="hidden" name="planId" value={plan.id} />
          <SubmitButton className={tone.button}>Subscribe now</SubmitButton>
        </form>
      ) : state.showLogin ? (
        <LinkButton href={loginWithNext(routes.pricing)} className={tone.button}>
          Subscribe now
        </LinkButton>
      ) : (
        <p className="text-hint text-center">{state.reason}</p>
      )}
    </CardShell>
  )
}

type Props = {
  plans: PlanCardData[]
  /** Buy state of each plan for the person looking at the page. */
  states: Record<string, BuyState>
}

/** The pricing page body, as on WordPress: the monthly / yearly switch and one card for each kind of member. */
export function PricingTable({ plans, states }: Props): React.JSX.Element {
  const [interval, setInterval] = useState<'MONTH' | 'YEAR'>('MONTH')
  const choices = [
    { value: 'MONTH', label: 'Monthly' },
    { value: 'YEAR', label: 'Yearly' },
  ] as const
  return (
    <div className="flex flex-col items-center gap-lg">
      <div className="flex flex-col items-center gap-2xs text-center">
        <h2 className="text-h2">{pricingIntro.title}</h2>
        <p className="text-body">{pricingIntro.text}</p>
      </div>
      <div
        className="border-thin border-text-light rounded-full flex gap-2xs p-2xs"
        role="group"
        aria-label="Billing period"
      >
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            aria-pressed={interval === choice.value}
            onClick={() => setInterval(choice.value)}
            className={cn(
              'text-h4 transition-fast cursor-pointer rounded-full px-xl py-2xs',
              interval === choice.value ? 'bg-accent text-surface' : 'bg-transparent text-accent',
            )}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <ul className="grid w-full gap-md md:grid-cols-2 lg:grid-cols-3">
        {pricingCards.map((card) => {
          if (card.organisationType === null) {
            return (
              <CardShell key={card.id} card={card} price="£FREE" unit="Forever">
                <LinkButton href={routes.register} className={tones[card.tone].button}>
                  Join Offload now
                </LinkButton>
              </CardShell>
            )
          }
          const plan = plans.find((p) => p.organisationType === card.organisationType && p.interval === interval)
          if (!plan) return null
          return (
            <PaidCard key={card.id} card={card} plan={plan} state={states[plan.id] ?? { allowed: false, reason: '' }} />
          )
        })}
      </ul>
      <p className="text-hint self-start">{pricingIntro.note}</p>
    </div>
  )
}
