'use client'

import { useActionState } from 'react'

import { addToBrand } from '@/actions/brand-link'
import { FormMessage } from '@/components/forms/form-message'
import { Button } from '@/components/ui/button'
import { idleFormState } from '@/lib/form-state'

type Props = {
  playerId: string
  /** Whether the brand has not added the player, has asked her, or she has accepted. */
  linkState: 'none' | 'pending' | 'accepted'
}

/** On a player's profile, for a manager of a brand: add her to the brand, or see where the request stands. */
export function AddToBrand({ playerId, linkState }: Props): React.JSX.Element {
  const [state, formAction, pending] = useActionState(addToBrand, idleFormState)
  if (linkState === 'accepted') return <p className="text-label self-center">In your brand</p>
  if (linkState === 'pending' || state.status === 'ok')
    return <p className="text-label self-center">Waiting for the player to accept</p>
  return (
    <form action={formAction} className="flex flex-col gap-2xs">
      <input type="hidden" name="playerId" value={playerId} />
      <Button type="submit" variant="secondary" isDisabled={pending}>
        Add to my brand
      </Button>
      <FormMessage state={state} />
    </form>
  )
}
