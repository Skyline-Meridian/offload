import { z } from 'zod'

import { emailSchema } from '@/lib/validation/auth'
import { optionalText } from '@/lib/validation/fields'

/** The footer form: an email address, a hidden honeypot field and the reCAPTCHA token. */
export const newsletterSignupSchema = z.object({
  email: emailSchema,
  website: z.string().optional(),
  captchaToken: z.string().optional(),
})

/** The confirmation page asks what to call the person. Both names are optional. */
export const newsletterConfirmSchema = z.object({
  token: z.string().min(20).max(200),
  firstName: optionalText(100),
  lastName: optionalText(100),
})
