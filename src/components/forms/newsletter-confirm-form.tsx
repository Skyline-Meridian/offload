'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { confirmNewsletter } from '@/actions/newsletter'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { TextField } from '@/components/ui/input'
import { idleFormState } from '@/lib/form-state'
import { routes } from '@/lib/routes'

/** The page the confirmation link opens: what to call you (both optional) and the button that confirms. */
export function NewsletterConfirmForm({ token }: { token: string }): React.JSX.Element {
  const [state, formAction] = useActionState(confirmNewsletter, idleFormState)
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  if (state.status === 'ok') {
    return (
      <div className="flex flex-col gap-md">
        <FormMessage state={state} />
        <Link href={routes.home} className="text-link">
          Back to the home page
        </Link>
      </div>
    )
  }
  return (
    <form action={formAction} className="flex flex-col gap-sm" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <TextField name="firstName" label="First name" autoComplete="given-name" errors={errors?.firstName} />
      <TextField name="lastName" label="Last name" autoComplete="family-name" errors={errors?.lastName} />
      <SubmitButton className="self-start">Confirm subscription</SubmitButton>
    </form>
  )
}
