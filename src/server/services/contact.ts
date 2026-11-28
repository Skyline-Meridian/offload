import 'server-only'

import type { z } from 'zod'

import type { contactSchema } from '@/lib/validation/staff'
import { db } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { getSetting } from '@/server/settings'

/** The contact form queues one email to the support address, with the sender as reply-to. Nothing is stored (ADM-13.4). */
export async function sendContactMessage(input: z.output<typeof contactSchema>): Promise<void> {
  const to = (await getSetting<string>('support.email')) || env.EMAIL_FROM_ADDRESS
  if (!to) throw new Error('No support address is configured')
  await db.$transaction((tx) =>
    sendEmail(tx, {
      type: 'contact.received',
      to,
      replyTo: input.email,
      variables: { senderName: input.name, subject: input.subject, message: input.message },
    }),
  )
}
