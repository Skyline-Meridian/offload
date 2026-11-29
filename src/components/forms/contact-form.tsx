'use client'

import { sendContact } from '@/actions/contact'
import { FormMessage } from '@/components/forms/form-message'
import { Honeypot } from '@/components/forms/honeypot'
import { SubmitButton } from '@/components/forms/submit-button'
import { TextField } from '@/components/ui/input'
import { useCaptchaAction } from '@/hooks/use-captcha-action'
import { CONTACT_MESSAGE_MAX } from '@/lib/validation/staff'

/** The WordPress contact form: name and phone side by side, then email, message and a centred Send button. */
export function ContactForm(): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(sendContact, 'contact')
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  return (
    <form action={formAction} className="flex flex-col gap-sm" noValidate>
      <FormMessage state={state} />
      <Honeypot />
      <div className="grid gap-sm md:grid-cols-2">
        <TextField name="name" label="Name" placeholder="Name" autoComplete="name" isRequired errors={errors?.name} />
        <TextField
          name="phone"
          label="Phone"
          placeholder="Phone"
          type="tel"
          autoComplete="tel"
          errors={errors?.phone}
        />
      </div>
      <TextField
        name="email"
        label="Email"
        placeholder="Email"
        type="email"
        autoComplete="email"
        isRequired
        errors={errors?.email}
      />
      <TextField
        name="message"
        label="Message"
        placeholder="Message"
        multiline
        rows={5}
        maxLength={CONTACT_MESSAGE_MAX}
        isRequired
        errors={errors?.message}
      />
      <SubmitButton className="self-center">Send</SubmitButton>
    </form>
  )
}
