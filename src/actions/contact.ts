'use server'

import { headers } from 'next/headers'

import type { FormState } from '@/lib/form-state'
import { messages } from '@/lib/messages'
import { contactSchema } from '@/lib/validation/staff'
import { verifyRecaptcha } from '@/server/integrations/recaptcha'
import { errorInfo, log } from '@/server/log'
import { hit } from '@/server/rate-limit'
import { clientIp } from '@/server/request'
import { sendContactMessage } from '@/server/services/contact'
import { parseForm } from '@/server/staff-action'

/** The public contact form (ADM-13.4): honeypot, reCAPTCHA (action `contact`) and a rate limit, then one email to support. */
export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(contactSchema, formData)
  if (!parsed.ok) return parsed.state
  const thanks: FormState = { status: 'ok', message: 'Thank you. We have your message and will reply by email.' }

  // A bot that fills the hidden field is told it worked.
  if (parsed.data.website) return thanks

  const requestHeaders = await headers()
  if (!(await hit('contactIp', clientIp(requestHeaders))).allowed)
    return { status: 'error', message: messages.tooManyRequests }
  if (!(await verifyRecaptcha(parsed.data.captchaToken, 'contact')))
    return { status: 'error', message: 'We could not check that you are a person. Please try again.' }

  try {
    await sendContactMessage(parsed.data)
  } catch (error) {
    log.error('contact message failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  return thanks
}
