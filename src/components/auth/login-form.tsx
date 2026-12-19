'use client'

import Link from 'next/link'

import { login } from '@/actions/auth'
import { FormMessage } from '@/components/forms/form-message'
import { PasswordField } from '@/components/forms/password-field'
import { SubmitButton } from '@/components/forms/submit-button'
import { LinkButton } from '@/components/ui/button'
import { TextField } from '@/components/ui/input'
import { useCaptchaAction } from '@/hooks/use-captcha-action'
import { routes } from '@/lib/routes'

/** The sign-in form and, under it, the way to create an account or reset a password. */
export function LoginForm({ next }: { next?: string }): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(login, 'login')
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  return (
    <>
      <form action={formAction} className="flex flex-col gap-md" noValidate>
        <FormMessage state={state} />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <TextField name="email" label="Email" type="email" autoComplete="email" isRequired errors={errors?.email} />
        <PasswordField label="Password" autoComplete="current-password" revealable errors={errors?.password} />
        <SubmitButton variant="ghost" className="w-full">
          Log in
        </SubmitButton>
      </form>
      <hr className="border-thin border-text-light my-sm" />
      <p className="text-h5 text-center">Don&apos;t have an account?</p>
      <LinkButton href={routes.register} className="w-full">
        Register here
      </LinkButton>
      <p className="text-body mt-sm text-center">
        Forgot your password?{' '}
        <Link href={routes.forgotPassword} className="text-link">
          Reset here
        </Link>
      </p>
    </>
  )
}
