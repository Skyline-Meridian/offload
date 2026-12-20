// Builds the 29 SMTP2GO email templates and creates or updates them through the SMTP2GO API.
// One layout, one definition per email type. The template ids are chosen here and must match `src/server/email/types.ts`.
//
//   node scripts/email/sync-templates.mjs --preview              write HTML previews to .local-storage/email-preview/
//   node scripts/email/sync-templates.mjs [--env-file .env.prod]  create or update the templates in SMTP2GO
//
// The API key (SMTP2GO_API_KEY) is read from the env file and never printed.
import fs from 'node:fs'
import path from 'node:path'

const SITE = 'https://offloadagency.com'
const COLOURS = {
  accent: '#da6a2a',
  accentSurface: '#fbeee6',
  heading: '#2b2a29',
  text: '#5b5f64',
  light: '#959fa8',
  surface: '#f3f4f7',
  border: '#e2e6e8',
}
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

const BILLING_SAMPLE = {
  firstName: 'Alex',
  organisationName: 'Harlequins Women',
  planName: 'Clubs Annual',
  amount: '£400.00',
  date: '15 April 2027',
  link: `${SITE}/dashboard/subscription`,
}

/**
 * Each definition: id (SMTP2GO template id, 5 to 24 characters), subject, eyebrow, title, body (paragraphs, HTML with
 * {{variables}}), rows ([label, variable] pairs shown as a small table), quote (a variable shown as a text block),
 * button ([label, variable]), note (small print under the button), greeting (false to leave out "Hi {{firstName}},").
 */
const templates = {
  'auth.verify-email': {
    id: 'ol_verify_email',
    name: 'Auth: verify email',
    subject: 'Confirm your email address',
    preheader: 'One step left to finish setting up your Offload account.',
    eyebrow: 'Welcome to Offload',
    title: 'Confirm your email address',
    body: ['Thanks for joining Offload. Confirm your email address to finish setting up your account.'],
    button: ['Confirm email address', 'link'],
    note: "If you didn't create an Offload account, you can ignore this email.",
    sample: { firstName: 'Alex', link: `${SITE}/confirm-email?token=example` },
  },
  'auth.reset-password': {
    id: 'ol_reset_password',
    name: 'Auth: reset password',
    subject: 'Reset your Offload password',
    preheader: 'Choose a new password for your Offload account.',
    eyebrow: 'Account security',
    title: 'Reset your password',
    body: [
      'We received a request to reset the password for your Offload account. Use the button below to choose a new one.',
    ],
    button: ['Choose a new password', 'link'],
    note: "If you didn't ask for this, you can ignore this email. Your password won't change.",
    sample: { firstName: 'Alex', link: `${SITE}/reset-password?token=example` },
  },
  'auth.change-email': {
    id: 'ol_change_email',
    name: 'Auth: change email',
    subject: 'Confirm your new email address',
    preheader: 'Confirm this address to use it for your Offload account.',
    eyebrow: 'Account security',
    title: 'Confirm your new email address',
    body: ['You asked to use this email address for your Offload account. Confirm it to finish the change.'],
    button: ['Confirm new email address', 'link'],
    note: "If this wasn't you, ignore this email and your account email stays the same.",
    sample: { firstName: 'Alex', link: `${SITE}/confirm-email?token=example` },
  },
  'auth.staff-invite': {
    id: 'ol_staff_invite',
    name: 'Auth: staff invite',
    subject: "You've been invited to the Offload team",
    preheader: 'Set your password and sign in.',
    eyebrow: 'Offload team',
    title: "You're invited to join Offload",
    body: [
      "You've been invited to join Offload as a member of staff. Use the button below to set your password and sign in.",
    ],
    button: ['Accept invitation', 'link'],
    note: "If you weren't expecting this invitation, you can ignore this email.",
    sample: { firstName: 'Alex', link: `${SITE}/accept-invite?token=example` },
  },
  'newsletter.confirm': {
    id: 'ol_newsletter_confirm',
    name: 'Newsletter: confirm subscription',
    subject: 'Confirm your Offload newsletter subscription',
    preheader: 'One click to start receiving the Offload newsletter.',
    eyebrow: 'Offload newsletter',
    title: 'Confirm your subscription',
    greeting: false,
    body: [
      'Thanks for your interest in the Offload newsletter. Confirm your email address to start receiving news and other exciting information about women’s rugby from around the world.',
    ],
    button: ['Confirm subscription', 'link'],
    note: "If you didn't ask for this, you can ignore this email and you won't be subscribed.",
    sample: { link: `${SITE}/newsletter/confirm?token=example` },
  },
  'message.new': {
    id: 'ol_message_new',
    name: 'Message: new message',
    subject: '{{senderName}} sent you a message on Offload',
    preheader: 'Sign in to read and reply.',
    eyebrow: 'Messages',
    title: 'You have a new message',
    body: ['<strong>{{senderName}}</strong> sent you a message on Offload. Sign in to read it and reply.'],
    button: ['Read message', 'link'],
    note: "Messages are private, so the text isn't included in this email.",
    sample: { firstName: 'Alex', senderName: 'Jordan Smith', link: `${SITE}/messages` },
  },
  'contact.received': {
    id: 'ol_contact_received',
    name: 'Contact: message received',
    subject: 'New contact message: {{subject}}',
    preheader: 'A message from the contact form.',
    eyebrow: 'Contact form',
    title: 'New message from {{senderName}}',
    greeting: false,
    body: [],
    rows: [['Subject', 'subject']],
    quote: 'message',
    note: 'Reply to this email to answer {{senderName}} directly.',
    sample: {
      senderName: 'Jordan Smith',
      subject: 'A question about pricing',
      message: 'Hello,\n\nDo you offer a discount for a university team?\n\nThanks',
    },
  },
  'verification.decided': {
    id: 'ol_verification',
    name: 'Verification: decision',
    subject: 'Your Offload verification: {{outcome}}',
    preheader: 'There is an update on your verification request.',
    eyebrow: 'Verification',
    title: 'Verification update',
    body: ['Your verification request for <strong>{{subjectName}}</strong> was <strong>{{outcome}}</strong>.'],
    quote: 'reason',
    quoteLabel: 'A note from our team',
    button: ['View details', 'link'],
    sample: {
      firstName: 'Alex',
      subjectName: 'Harlequins Women',
      outcome: 'approved',
      reason: 'Thanks for sending clear documents.',
      link: `${SITE}/dashboard`,
    },
  },
  'staff.pending': {
    id: 'ol_staff_pending',
    name: 'Staff: items to review',
    subject: 'Offload: items are waiting for review',
    preheader: 'New items need a decision.',
    eyebrow: 'Staff',
    title: 'Items waiting for review',
    body: ['New items are waiting for a decision:'],
    quote: 'summary',
    button: ['Open the review queue', 'link'],
    sample: {
      firstName: 'Alex',
      summary: '2 identity documents\n1 organisation',
      link: `${SITE}/dashboard/staff/verify-users`,
    },
  },
  'staff.summary': {
    id: 'ol_staff_summary',
    name: 'Staff: summary',
    subject: 'Your Offload summary',
    preheader: "What's waiting for review.",
    eyebrow: 'Staff',
    title: 'Your Offload summary',
    body: ["Here is what's waiting for review:"],
    quote: 'summary',
    button: ['Open the dashboard', 'link'],
    sample: {
      firstName: 'Alex',
      summary: '3 identity documents\n2 organisations\n1 new coach',
      link: `${SITE}/dashboard/staff`,
    },
  },
  'account.export-ready': {
    id: 'ol_export_ready',
    name: 'Account: data export ready',
    subject: 'Your Offload data export is ready',
    preheader: 'Download your data.',
    eyebrow: 'Your data',
    title: 'Your data export is ready',
    body: [
      'The export of your Offload data is ready to download.',
      'The file contains personal data, so please keep it somewhere safe.',
    ],
    button: ['Download my data', 'link'],
    sample: { firstName: 'Alex', link: `${SITE}/dashboard/settings` },
  },
  'account.unverified-reminder': {
    id: 'ol_unverified',
    name: 'Account: unverified reminder',
    subject: 'Verify your Offload account: {{daysLeft}} days left',
    preheader: 'Unverified accounts are deleted after a while.',
    eyebrow: 'Account',
    title: 'Your account needs verifying',
    body: [
      "Your Offload account hasn't been verified yet. If it isn't verified within <strong>{{daysLeft}} days</strong>, it will be deleted together with its data.",
      'Verifying takes a couple of minutes: confirm your email address or upload your identity document.',
    ],
    button: ['Verify my account', 'link'],
    sample: { firstName: 'Alex', daysLeft: '30', link: `${SITE}/dashboard/profile#verification` },
  },

  'billing.subscription-started': {
    id: 'ol_bill_started',
    name: 'Billing: subscription started',
    subject: 'Your {{planName}} subscription is active',
    preheader: 'Thanks for subscribing to Offload.',
    eyebrow: 'Subscription',
    title: 'Welcome aboard',
    body: [
      'Thanks for subscribing. <strong>{{organisationName}}</strong> now has the <strong>{{planName}}</strong> plan.',
    ],
    rows: [
      ['Plan', 'planName'],
      ['Price', 'amount'],
      ['Next payment', 'date'],
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.trial-started': {
    id: 'ol_bill_trial_start',
    name: 'Billing: free trial started',
    subject: 'Your free trial of {{planName}} has started',
    preheader: 'Your free trial is running.',
    eyebrow: 'Free trial',
    title: 'Your free trial has started',
    body: ['<strong>{{organisationName}}</strong> has a free trial of the <strong>{{planName}}</strong> plan.'],
    rows: [
      ['Plan', 'planName'],
      ['Trial ends', 'date'],
    ],
    button: ['View subscription', 'link'],
    note: 'Subscribe before the trial ends to keep your access.',
    sample: BILLING_SAMPLE,
  },
  'billing.receipt': {
    id: 'ol_bill_receipt',
    name: 'Billing: payment receipt',
    subject: 'Payment received: {{amount}}',
    preheader: 'Thanks for your payment.',
    eyebrow: 'Receipt',
    title: 'Thanks for your payment',
    body: ["We've received your payment for <strong>{{organisationName}}</strong>."],
    rows: [
      ['Plan', 'planName'],
      ['Amount', 'amount'],
      ['Paid on', 'date'],
    ],
    button: ['View receipt', 'link'],
    sample: { ...BILLING_SAMPLE, link: `${SITE}/billing/invoices/example` },
  },
  'billing.trial-ending': {
    id: 'ol_bill_trial_end',
    name: 'Billing: free trial ending',
    subject: 'Your free trial ends on {{date}}',
    preheader: 'Choose a plan to keep your access.',
    eyebrow: 'Free trial',
    title: 'Your free trial is ending soon',
    body: [
      'The free trial of <strong>{{planName}}</strong> for <strong>{{organisationName}}</strong> ends on <strong>{{date}}</strong>.',
      'Choose a plan before then to keep seeing players and managing offers and applications.',
    ],
    button: ['Choose a plan', 'link'],
    sample: { ...BILLING_SAMPLE, link: `${SITE}/pricing` },
  },
  'billing.renewal-near': {
    id: 'ol_bill_renewal',
    name: 'Billing: renewal reminder',
    subject: 'Your subscription renews on {{date}}',
    preheader: 'No action needed.',
    eyebrow: 'Subscription',
    title: 'Your subscription renews soon',
    body: [
      "Your <strong>{{planName}}</strong> subscription for <strong>{{organisationName}}</strong> renews on <strong>{{date}}</strong>. We'll charge the card we have on file, so there is nothing you need to do.",
    ],
    rows: [
      ['Plan', 'planName'],
      ['Amount', 'amount'],
      ['Renews on', 'date'],
    ],
    button: ['Manage subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.payment-failed': {
    id: 'ol_bill_failed',
    name: 'Billing: payment failed',
    subject: "We couldn't take your payment",
    preheader: 'Please update your payment method.',
    eyebrow: 'Action needed',
    title: "We couldn't take your payment",
    body: [
      "We couldn't take the payment for the <strong>{{planName}}</strong> plan for <strong>{{organisationName}}</strong>. Please update your payment method.",
      "We'll try the payment again, and you keep your access for 7 days while we do.",
    ],
    button: ['Update payment method', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.payment-recovered': {
    id: 'ol_bill_recovered',
    name: 'Billing: payment recovered',
    subject: "Payment received, you're all set",
    preheader: 'Your access continues as normal.',
    eyebrow: 'Subscription',
    title: "Payment received, you're all set",
    body: [
      'Thanks. Your payment for <strong>{{organisationName}}</strong> went through, and your access continues as normal.',
    ],
    rows: [['Plan', 'planName']],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.access-stopped': {
    id: 'ol_bill_access_stop',
    name: 'Billing: access stopped',
    subject: 'Your Offload access has stopped',
    preheader: "We couldn't take payment.",
    eyebrow: 'Action needed',
    title: 'Your access has stopped',
    body: [
      "We couldn't collect the payment for <strong>{{organisationName}}</strong>, so access to players, offers and applications stopped on <strong>{{date}}</strong>.",
      'Update your payment method to get your access back.',
    ],
    button: ['Update payment method', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.cancelled': {
    id: 'ol_bill_cancelled',
    name: 'Billing: subscription cancelled',
    subject: 'Your subscription has been cancelled',
    preheader: 'You keep your access until the end of the period.',
    eyebrow: 'Subscription',
    title: 'Your subscription is cancelled',
    body: [
      'Your <strong>{{planName}}</strong> subscription for <strong>{{organisationName}}</strong> has been cancelled. You keep your access until <strong>{{date}}</strong>.',
      'Changed your mind? You can undo the cancellation on your subscription page before then.',
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.paused': {
    id: 'ol_bill_paused',
    name: 'Billing: subscription paused',
    subject: 'Your subscription is paused',
    preheader: "You won't be charged while it is paused.",
    eyebrow: 'Subscription',
    title: 'Your subscription is paused',
    body: [
      "Your <strong>{{planName}}</strong> subscription for <strong>{{organisationName}}</strong> is paused. You won't be charged while it is paused, and the time you have left is kept for when it resumes.",
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.resumed': {
    id: 'ol_bill_resumed',
    name: 'Billing: subscription resumed',
    subject: 'Your subscription has resumed',
    preheader: 'Your access is back.',
    eyebrow: 'Subscription',
    title: 'Your subscription has resumed',
    body: [
      'Your <strong>{{planName}}</strong> subscription for <strong>{{organisationName}}</strong> is running again.',
    ],
    rows: [
      ['Plan', 'planName'],
      ['Next payment', 'date'],
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.ended': {
    id: 'ol_bill_ended',
    name: 'Billing: subscription ended',
    subject: 'Your subscription has ended',
    preheader: 'Choose a plan to keep your access.',
    eyebrow: 'Subscription',
    title: 'Your subscription has ended',
    body: [
      'The <strong>{{planName}}</strong> plan for <strong>{{organisationName}}</strong> has ended.',
      'You can choose a plan again at any time to see players and manage offers and applications.',
    ],
    button: ['Choose a plan', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.subscribe-again': {
    id: 'ol_bill_again',
    name: 'Billing: subscribe again',
    subject: 'Come back to Offload',
    preheader: 'See players and manage offers again.',
    eyebrow: 'Offload',
    title: 'Come back to Offload',
    body: [
      'It has been a little while since the <strong>{{planName}}</strong> plan for <strong>{{organisationName}}</strong> ended. Subscribe again to see players, post offers and manage applications.',
    ],
    button: ['See the plans', 'link'],
    sample: { ...BILLING_SAMPLE, link: `${SITE}/pricing` },
  },
  'billing.refund': {
    id: 'ol_bill_refund',
    name: 'Billing: refund',
    subject: 'Your refund of {{amount}}',
    preheader: "We've refunded your payment.",
    eyebrow: 'Refund',
    title: 'Your refund is on its way',
    body: [
      "We've refunded <strong>{{amount}}</strong> for the <strong>{{planName}}</strong> plan for <strong>{{organisationName}}</strong>. It can take a few days to show on your statement, depending on your bank.",
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.plan-changed': {
    id: 'ol_bill_plan_change',
    name: 'Billing: plan changed',
    subject: 'Your plan is now {{planName}}',
    preheader: 'Your subscription has changed.',
    eyebrow: 'Subscription',
    title: 'Your plan has changed',
    body: [
      'The subscription for <strong>{{organisationName}}</strong> is now on the <strong>{{planName}}</strong> plan.',
    ],
    rows: [
      ['Plan', 'planName'],
      ['Price', 'amount'],
    ],
    button: ['View subscription', 'link'],
    sample: BILLING_SAMPLE,
  },
  'billing.staff-payment-failed': {
    id: 'ol_bill_staff_fail',
    name: 'Billing: payment failed (staff)',
    subject: 'Payment failed: {{organisationName}}',
    preheader: 'A subscription payment failed.',
    eyebrow: 'Billing alert',
    title: 'A payment failed',
    body: ['A payment failed for <strong>{{organisationName}}</strong>.'],
    rows: [
      ['Organisation', 'organisationName'],
      ['Plan', 'planName'],
    ],
    button: ['Open subscriptions', 'link'],
    sample: { ...BILLING_SAMPLE, link: `${SITE}/dashboard/staff/billing/subscriptions` },
  },
  'billing.staff-refund': {
    id: 'ol_bill_staff_refund',
    name: 'Billing: refund (staff)',
    subject: 'Refund: {{organisationName}}',
    preheader: 'A refund was recorded.',
    eyebrow: 'Billing alert',
    title: 'A refund was recorded',
    body: ['A refund was recorded for <strong>{{organisationName}}</strong>.'],
    rows: [
      ['Organisation', 'organisationName'],
      ['Plan', 'planName'],
      ['Amount', 'amount'],
    ],
    button: ['Open subscriptions', 'link'],
    sample: { ...BILLING_SAMPLE, link: `${SITE}/dashboard/staff/billing/subscriptions` },
  },
}

// ─── Layout ────────────────────────────────────────────────────────────────

const p = (html) =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:26px;color:${COLOURS.text};">${html}</p>`

function renderHtml(t) {
  const hi = t.greeting === false ? '' : p('Hi {{firstName}},')
  const body = t.body.map(p).join('')
  const rows = t.rows
    ? `{{#if ${t.rows[0][1]}}}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;border:1px solid ${COLOURS.border};border-radius:10px;">${t.rows
        .map(
          ([label, variable], i) =>
            `{{#if ${variable}}}<tr><td style="padding:12px 16px;${i > 0 ? `border-top:1px solid ${COLOURS.border};` : ''}font-family:${FONT};font-size:13px;line-height:20px;color:${COLOURS.light};text-transform:uppercase;letter-spacing:0.06em;" width="40%">${label}</td><td style="padding:12px 16px;${i > 0 ? `border-top:1px solid ${COLOURS.border};` : ''}font-family:${FONT};font-size:16px;line-height:24px;color:${COLOURS.heading};font-weight:600;">{{${variable}}}</td></tr>{{/if}}`,
        )
        .join('')}</table>{{/if}}`
    : ''
  const quote = t.quote
    ? `{{#if ${t.quote}}}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;"><tr><td style="padding:16px 20px;background:${COLOURS.surface};border-left:4px solid ${COLOURS.accent};border-radius:6px;font-family:${FONT};font-size:16px;line-height:26px;color:${COLOURS.heading};white-space:pre-line;">${t.quoteLabel ? `<span style="display:block;font-size:12px;line-height:18px;letter-spacing:0.08em;text-transform:uppercase;color:${COLOURS.light};margin-bottom:6px;">${t.quoteLabel}</span>` : ''}{{${t.quote}}}</td></tr></table>{{/if}}`
    : ''
  const button = t.button
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 8px;"><tr><td align="center" bgcolor="${COLOURS.accent}" style="border-radius:8px;"><a href="{{${t.button[1]}}}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:16px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">${t.button[0]}</a></td></tr></table>
<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:${COLOURS.light};">Button not working? Copy this link into your browser:<br><a href="{{${t.button[1]}}}" style="color:#287fb8;word-break:break-all;">{{${t.button[1]}}}</a></p>`
    : ''
  const note = t.note
    ? `<p style="margin:24px 0 0;padding-top:20px;border-top:1px solid ${COLOURS.border};font-family:${FONT};font-size:14px;line-height:22px;color:${COLOURS.light};">${t.note}</p>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${t.subject}</title>
</head>
<body style="margin:0;padding:0;background:${COLOURS.surface};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${t.preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${COLOURS.surface};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 4px 20px;font-family:'Arial Narrow',${FONT};font-size:30px;line-height:34px;font-weight:900;letter-spacing:0.12em;color:${COLOURS.heading};text-transform:uppercase;">Offload</td></tr>
<tr><td style="background:#ffffff;border-radius:16px;border:1px solid ${COLOURS.border};border-top:4px solid ${COLOURS.accent};padding:40px 40px 36px;">
<p style="margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:18px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${COLOURS.accent};">${t.eyebrow}</p>
<h1 style="margin:0 0 24px;font-family:${FONT};font-size:28px;line-height:34px;font-weight:800;color:${COLOURS.heading};">${t.title}</h1>
${hi}${body}${rows}${quote}${button}${note}
</td></tr>
<tr><td style="padding:24px 8px 0;font-family:${FONT};font-size:13px;line-height:20px;color:${COLOURS.light};text-align:center;">Offload connects women's rugby players with clubs, unions, universities and brands.<br><a href="${SITE}" style="color:${COLOURS.light};">offloadagency.com</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

function renderText(t) {
  const strip = (html) => html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
  const lines = []
  if (t.greeting !== false) lines.push('Hi {{firstName}},', '')
  lines.push(strip(t.title), '')
  for (const paragraph of t.body) lines.push(strip(paragraph), '')
  for (const [label, variable] of t.rows ?? []) lines.push(`{{#if ${variable}}}${label}: {{${variable}}}{{/if}}`)
  if (t.rows) lines.push('')
  if (t.quote) lines.push(`{{#if ${t.quote}}}${t.quoteLabel ? `${t.quoteLabel}:\n` : ''}{{${t.quote}}}{{/if}}`, '')
  if (t.button) lines.push(`${t.button[0]}: {{${t.button[1]}}}`, '')
  if (t.note) lines.push(strip(t.note), '')
  lines.push('Offload, offloadagency.com')
  return lines.join('\n')
}

// A tiny stand-in for Handlebars, for the previews only: {{#if x}}...{{/if}} (not nested) and {{x}}.
function preview(html, variables) {
  const escape = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  let out = html
  for (let guard = 0; guard < 10 && out.includes('{{#if'); guard++) {
    out = out.replace(/\{\{#if (\w+)\}\}((?:(?!\{\{#if)[\s\S])*?)\{\{\/if\}\}/g, (_, name, inner) =>
      variables[name] ? inner : '',
    )
  }
  return out.replace(/\{\{(\w+)\}\}/g, (_, name) => escape(variables[name] ?? ''))
}

// ─── Run ───────────────────────────────────────────────────────────────────

const args = process.argv.slice(2)
const envFile = args.includes('--env-file') ? args[args.indexOf('--env-file') + 1] : '.env.prod'

if (args.includes('--check')) {
  // The ids and variables in this file must match src/server/email/types.ts.
  const source = fs.readFileSync(path.join('src', 'server', 'email', 'types.ts'), 'utf8')
  const billing =
    /const billingVariables = \[([^\]]*)\]/
      .exec(source)?.[1]
      .match(/'(\w+)'/g)
      ?.map((s) => s.slice(1, -1)) ?? []
  const declared = new Map()
  for (const m of source.matchAll(
    /'([a-z.-]+)': \{\s*templateId: '([^']+)',\s*variables: (\[[^\]]*\]|billingVariables)/g,
  )) {
    const names = m[3] === 'billingVariables' ? billing : (m[3].match(/'(\w+)'/g) ?? []).map((s) => s.slice(1, -1))
    declared.set(m[1], { id: m[2], names })
  }
  let problems = 0
  const fail = (message) => {
    problems += 1
    console.error(`  ${message}`)
  }
  for (const [type, t] of Object.entries(templates)) {
    const d = declared.get(type)
    if (!d) {
      fail(`${type}: not in types.ts`)
      continue
    }
    if (d.id !== t.id) fail(`${type}: id ${t.id} here, ${d.id} in types.ts`)
    const text = renderHtml(t) + t.subject + renderText(t)
    const used = new Set([...text.matchAll(/\{\{(?:#if )?(\w+)\}\}/g)].map((m) => m[1]))
    for (const name of used) if (!d.names.includes(name)) fail(`${type}: uses {{${name}}}, which the app does not send`)
    for (const name of Object.keys(t.sample))
      if (!d.names.includes(name)) fail(`${type}: sample has ${name}, not in types.ts`)
  }
  for (const type of declared.keys()) if (!templates[type]) fail(`${type}: in types.ts, no template here`)
  console.log(problems === 0 ? `ok: ${declared.size} email types match` : `${problems} problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
}

if (args.includes('--preview')) {
  const dir = path.join('.local-storage', 'email-preview')
  fs.mkdirSync(dir, { recursive: true })
  for (const [type, t] of Object.entries(templates)) {
    fs.writeFileSync(path.join(dir, `${t.id}.html`), preview(renderHtml(t), t.sample))
    fs.writeFileSync(path.join(dir, `${t.id}.txt`), preview(renderText(t), t.sample))
    if (t.id.length < 5 || t.id.length > 24) throw new Error(`template id length: ${t.id}`)
    if (!type) throw new Error('missing type')
  }
  console.log(`wrote ${Object.keys(templates).length} previews to ${dir}`)
  process.exit(0)
}

const line = fs
  .readFileSync(envFile, 'utf8')
  .split(/\r?\n/)
  .find((l) => l.startsWith('SMTP2GO_API_KEY='))
const key = line
  ?.slice('SMTP2GO_API_KEY='.length)
  .trim()
  .replace(/^["']|["']$/g, '')
if (!key) throw new Error(`SMTP2GO_API_KEY not found in ${envFile}`)

async function call(endpoint, body) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(`https://api.smtp2go.com/v3/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Smtp2go-Api-Key': key },
      body: JSON.stringify(body),
    })
    if (response.status === 429) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)))
      continue
    }
    const json = await response.json().catch(() => null)
    return { ok: response.ok, status: response.status, json }
  }
  return { ok: false, status: 429, json: null }
}

if (args.includes('--send-test')) {
  // Sends the chosen templates, filled with their sample data, to OUTBOUND_REDIRECT_EMAIL only.
  const read = (name) => {
    const l = fs
      .readFileSync(envFile, 'utf8')
      .split(/\r?\n/)
      .find((x) => x.startsWith(`${name}=`))
    return l
      ?.slice(name.length + 1)
      .trim()
      .replace(/^["']|["']$/g, '')
  }
  const to = read('OUTBOUND_REDIRECT_EMAIL')
  const from = read('EMAIL_FROM_ADDRESS')
  const fromName = read('EMAIL_FROM_NAME') || 'Offload'
  if (!to || !from) throw new Error('OUTBOUND_REDIRECT_EMAIL and EMAIL_FROM_ADDRESS are needed in the env file')
  const wanted = args[args.indexOf('--send-test') + 1].split(',')
  for (const t of Object.values(templates)) {
    if (!wanted.includes(t.id)) continue
    const sent = await call('email/send', {
      sender: `${fromName} <${from}>`,
      to: [to],
      template_id: t.id,
      template_data: t.sample,
    })
    console.log(
      `${t.id}: ${sent.ok ? `sent (succeeded ${sent.json?.data?.succeeded ?? '?'}, failed ${sent.json?.data?.failed ?? '?'})` : `FAILED ${sent.status} ${JSON.stringify(sent.json?.data ?? sent.json)}`}`,
    )
  }
  process.exit(0)
}

let created = 0
let updated = 0
for (const [type, t] of Object.entries(templates)) {
  if (t.id.length < 5 || t.id.length > 24) throw new Error(`template id length: ${t.id}`)
  const payload = {
    template_name: t.name,
    subject: t.subject,
    html_body: renderHtml(t),
    text_body: renderText(t),
    template_variables: t.sample,
  }
  const add = await call('template/add', { id: t.id, ...payload })
  if (add.ok) {
    created += 1
    console.log(`created  ${t.id}  (${type})`)
    continue
  }
  const edit = await call('template/edit', { id: t.id, ...payload })
  if (edit.ok) {
    updated += 1
    console.log(`updated  ${t.id}  (${type})`)
    continue
  }
  const denied = [add, edit].some((r) => r.json?.data?.error_code === 'E_ApiResponseCodes.ENDPOINT_PERMISSION_DENIED')
  if (denied) {
    console.error(
      'The SMTP2GO API key is not allowed to manage templates. In SMTP2GO open Sending > API Keys, edit the key and tick the Templates permissions (or make a new key with them).',
    )
    process.exit(1)
  }
  console.error(
    `FAILED   ${t.id}  add: ${add.status} ${JSON.stringify(add.json?.data ?? add.json)}  edit: ${edit.status} ${JSON.stringify(edit.json?.data ?? edit.json)}`,
  )
  process.exitCode = 1
}
console.log(`done: ${created} created, ${updated} updated`)
