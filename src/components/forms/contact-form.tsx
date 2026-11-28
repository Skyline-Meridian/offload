'use client'

import { sendContact } from '@/actions/contact'
import { FormMessage } from '@/components/forms/form-message'
import { Honeypot } from '@/components/forms/honeypot'
import { SubmitButton } from '@/components/forms/submit-button'
import { TextField } from '@/components/ui/input'
import { useCaptchaAction } from '@/hooks/use-captcha-action'
import { CONTACT_MESSAGE_MAX } from '@/lib/validation/staff'

export function ContactForm(): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(sendContact, 'contact')
  const errors = state.status === 'error' ? state.fieldErrors : undefined
  return (
    <form action={formAction} className="flex flex-col gap-md" noValidate>
      <FormMessage state={state} />
      <Honeypot />
      <TextField name="name" label="Your name" autoComplete="name" isRequired errors={errors?.name} />
      <TextField name="email" label="Your email" type="email" autoComplete="email" isRequired errors={errors?.email} />
      <TextField name="subject" label="Subject" isRequired errors={errors?.subject} />
      <TextField
        name="message"
        label="Message"
        multiline
        rows={6}
        maxLength={CONTACT_MESSAGE_MAX}
        isRequired
        errors={errors?.message}
        hint={`Up to ${CONTACT_MESSAGE_MAX} characters.`}
      />
      <SubmitButton className="self-start">Send message</SubmitButton>
    </form>
  )
}
