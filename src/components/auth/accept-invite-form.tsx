'use client'

import { acceptStaffInvite } from '@/actions/account'
import { FormMessage } from '@/components/forms/form-message'
import { PasswordField } from '@/components/forms/password-field'
import { SubmitButton } from '@/components/forms/submit-button'
import { useCaptchaAction } from '@/hooks/use-captcha-action'

export function AcceptInviteForm({ token }: { token: string }): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(acceptStaffInvite, 'login')
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  return (
    <form action={formAction} className="flex flex-col gap-md" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <PasswordField label="Choose a password" showRules errors={errors?.password} />
      <PasswordField name="confirmPassword" label="Confirm password" errors={errors?.confirmPassword} />
      <SubmitButton>Set password and sign in</SubmitButton>
    </form>
  )
}
