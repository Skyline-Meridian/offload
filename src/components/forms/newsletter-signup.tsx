'use client'

import Link from 'next/link'

import { subscribeFromFooter } from '@/actions/newsletter'
import { FormMessage } from '@/components/forms/form-message'
import { Honeypot } from '@/components/forms/honeypot'
import { SubmitButton } from '@/components/forms/submit-button'
import { TextField } from '@/components/ui/input'
import { useCaptchaAction } from '@/hooks/use-captcha-action'
import { routes } from '@/lib/routes'

/** The newsletter form in the footer: one email field. An email with a confirmation link follows. */
export function NewsletterSignup(): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(subscribeFromFooter, 'newsletter')
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  return (
    <form action={formAction} className="flex flex-col gap-sm" noValidate>
      {state.status === 'ok' && state.message ? (
        // On the dark footer the thank-you is plain white text, without the green box of the other forms.
        <p role="status" className="text-body text-white">
          {state.message}
        </p>
      ) : (
        <FormMessage state={state} />
      )}
      <Honeypot />
      <TextField
        name="email"
        label="Email"
        placeholder="Your email address"
        type="email"
        autoComplete="email"
        isRequired
        errors={errors?.email}
      />
      <SubmitButton className="self-start">Subscribe</SubmitButton>
      <p className="text-hint text-white">
        We will send you a link to confirm. You can unsubscribe at any time. See our{' '}
        <Link href={routes.privacy} className="text-accent underline">
          privacy policy
        </Link>
        .
      </p>
    </form>
  )
}
