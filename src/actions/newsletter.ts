'use server'

import { headers } from 'next/headers'

import type { FormState } from '@/lib/form-state'
import { messages } from '@/lib/messages'
import { newsletterConfirmSchema, newsletterSignupSchema } from '@/lib/validation/newsletter'
import { verifyRecaptcha } from '@/server/integrations/recaptcha'
import { errorInfo, log } from '@/server/log'
import { hit } from '@/server/rate-limit'
import { clientIp } from '@/server/request'
import { confirmNewsletterLink, requestGuestSubscription } from '@/server/services/newsletter/guests'
import { parseForm } from '@/server/staff-action'

/**
 * The newsletter form in the footer: honeypot, reCAPTCHA (action `newsletter`) and a rate limit, then one email with
 * a confirmation link. The answer is the same for every address, so the form never tells who is already subscribed.
 */
export async function subscribeFromFooter(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(newsletterSignupSchema, formData)
  if (!parsed.ok) return parsed.state
  const thanks: FormState = {
    status: 'ok',
    message: 'Thank you. Check your inbox and click the link in our email to confirm.',
  }

  // A bot that fills the hidden field is told it worked.
  if (parsed.data.website) return thanks

  const requestHeaders = await headers()
  if (!(await hit('newsletterIp', clientIp(requestHeaders))).allowed)
    return { status: 'error', message: messages.tooManyRequests }
  if (!(await verifyRecaptcha(parsed.data.captchaToken, 'newsletter')))
    return { status: 'error', message: 'We could not check that you are a person. Please try again.' }

  try {
    await requestGuestSubscription(parsed.data.email)
  } catch (error) {
    log.error('newsletter sign-up failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  return thanks
}

/** The button on the confirmation page: confirms the subscription and saves the optional names. */
export async function confirmNewsletter(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(newsletterConfirmSchema, formData)
  if (!parsed.ok) return parsed.state
  try {
    const result = await confirmNewsletterLink(parsed.data)
    if (!result)
      return {
        status: 'error',
        message:
          'This link has expired or was already used. Sign up again in the footer, or tick the box in your account.',
      }
    return { status: 'ok', message: 'You are subscribed. Thank you.' }
  } catch (error) {
    log.error('newsletter confirmation failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
}
