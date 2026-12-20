/**
 * Every email the platform sends. This list is also the checklist of SMTP2GO templates: the template needs a
 * variable with each name below. The template ids are fixed here and the templates are created (or updated) from
 * `scripts/email/sync-templates.mjs`, which holds the layout and the text of every email. Text written by users
 * (messages, notes, document names) is never a variable.
 */
const billingVariables = ['firstName', 'organisationName', 'planName', 'amount', 'date', 'link'] as const

export const emailTypes = {
  'auth.verify-email': { templateId: 'ol_verify_email', variables: ['firstName', 'link'] },
  'auth.reset-password': { templateId: 'ol_reset_password', variables: ['firstName', 'link'] },
  'auth.change-email': { templateId: 'ol_change_email', variables: ['firstName', 'link'] },
  'auth.staff-invite': { templateId: 'ol_staff_invite', variables: ['firstName', 'link'] },
  // Sent to someone who asked for the newsletter in the footer. The link confirms the subscription.
  'newsletter.confirm': { templateId: 'ol_newsletter_confirm', variables: ['link'] },
  'message.new': { templateId: 'ol_message_new', variables: ['firstName', 'senderName', 'link'] },
  'contact.received': { templateId: 'ol_contact_received', variables: ['senderName', 'subject', 'message'] },
  // outcome: "approved", "not approved" or "withdrawn". reason: the staff member's note, empty when there is none.
  'verification.decided': {
    templateId: 'ol_verification',
    variables: ['firstName', 'subjectName', 'outcome', 'reason', 'link'],
  },
  'staff.pending': { templateId: 'ol_staff_pending', variables: ['firstName', 'summary', 'link'] },
  'staff.summary': { templateId: 'ol_staff_summary', variables: ['firstName', 'summary', 'link'] },
  'account.export-ready': { templateId: 'ol_export_ready', variables: ['firstName', 'link'] },
  'account.unverified-reminder': {
    templateId: 'ol_unverified',
    variables: ['firstName', 'daysLeft', 'link'],
  },
  // Every billing email has the same variables. A template uses the ones that make sense for it; the others are empty.
  'billing.subscription-started': { templateId: 'ol_bill_started', variables: billingVariables },
  'billing.trial-started': { templateId: 'ol_bill_trial_start', variables: billingVariables },
  'billing.receipt': { templateId: 'ol_bill_receipt', variables: billingVariables },
  'billing.trial-ending': { templateId: 'ol_bill_trial_end', variables: billingVariables },
  'billing.renewal-near': { templateId: 'ol_bill_renewal', variables: billingVariables },
  'billing.payment-failed': { templateId: 'ol_bill_failed', variables: billingVariables },
  'billing.payment-recovered': { templateId: 'ol_bill_recovered', variables: billingVariables },
  'billing.access-stopped': { templateId: 'ol_bill_access_stop', variables: billingVariables },
  'billing.cancelled': { templateId: 'ol_bill_cancelled', variables: billingVariables },
  'billing.paused': { templateId: 'ol_bill_paused', variables: billingVariables },
  'billing.resumed': { templateId: 'ol_bill_resumed', variables: billingVariables },
  'billing.ended': { templateId: 'ol_bill_ended', variables: billingVariables },
  'billing.subscribe-again': { templateId: 'ol_bill_again', variables: billingVariables },
  'billing.refund': { templateId: 'ol_bill_refund', variables: billingVariables },
  'billing.plan-changed': { templateId: 'ol_bill_plan_change', variables: billingVariables },
  'billing.staff-payment-failed': { templateId: 'ol_bill_staff_fail', variables: billingVariables },
  'billing.staff-refund': { templateId: 'ol_bill_staff_refund', variables: billingVariables },
} as const

export type EmailType = keyof typeof emailTypes
export type EmailVariables<T extends EmailType> = Record<(typeof emailTypes)[T]['variables'][number], string>

export function emailVariableNames(type: EmailType): readonly string[] {
  return emailTypes[type].variables
}
