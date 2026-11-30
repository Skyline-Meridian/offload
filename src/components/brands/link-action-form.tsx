'use client'

import { useActionState } from 'react'

import { FormMessage } from '@/components/forms/form-message'
import { Button, type ButtonVariant } from '@/components/ui/button'
import { idleFormState, type FormState } from '@/lib/form-state'

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>
  /** Hidden fields sent with the form, such as the player or organisation id. */
  fields: Record<string, string>
  label: string
  variant?: ButtonVariant
}

/** One small button that runs one brand-link action with its hidden fields and shows the result. */
export function LinkActionForm({ action, fields, label, variant = 'ghost' }: Props): React.JSX.Element {
  const [state, formAction, pending] = useActionState(action, idleFormState)
  return (
    <form action={formAction} className="flex flex-col gap-2xs">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" size="sm" variant={variant} isDisabled={pending}>
        {label}
      </Button>
      <FormMessage state={state} />
    </form>
  )
}
