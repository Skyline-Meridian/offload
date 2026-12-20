'use client'

import {
  cancelChangeEmail,
  cancelNewsletterConfirmationAction,
  changeEmail,
  changePassword,
  deleteMyAccount,
  requestExport,
  resendChangeEmail,
  resendNewsletterConfirmationAction,
  setNewsletterAction,
  signOutEverywhere,
} from '@/actions/account'
import { ResendVerification } from '@/components/auth/resend-verification'
import { ActionForm, FormPasswordField, FormTextField } from '@/components/forms/action-form'
import { PasswordField } from '@/components/forms/password-field'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Card } from '@/components/ui/card'
import { useCountdown } from '@/hooks/use-countdown'
import { formatCountdown } from '@/lib/format/newsletter'
import { idleFormState, type FormState } from '@/lib/form-state'
import { newsletterTexts } from '@/lib/messages'
import type { AccountSettings, NewsletterState } from '@/lib/view-models/account'
import { useActionState, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'

function Section({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <Card as="section" className="gap-md">
      <h2 className="text-h4">{title}</h2>
      {children}
    </Card>
  )
}

function ButtonForm({
  action,
  label,
  variant,
  isDisabled,
}: {
  action: () => Promise<FormState>
  label: string
  variant?: 'ghost' | 'primary' | 'danger'
  isDisabled?: boolean
}): React.JSX.Element {
  const [state, formAction] = useActionState<FormState>(() => action(), idleFormState)
  return (
    <form action={formAction} className="flex flex-col gap-xs">
      <FormMessage state={state} />
      <SubmitButton variant={variant} size="sm" className="self-start" isDisabled={isDisabled}>
        {label}
      </SubmitButton>
    </form>
  )
}

/** A form with one submit button that looks like a link, for a quiet "Cancel" next to a real button. */
function LinkForm({ action, label }: { action: () => Promise<FormState>; label: string }): React.JSX.Element {
  const [state, formAction] = useActionState<FormState>(() => action(), idleFormState)
  return (
    <form action={formAction} className="flex flex-col gap-xs">
      <FormMessage state={state} />
      <AriaButton type="submit" className="text-link cursor-pointer self-start py-xs data-disabled:opacity-60">
        {label}
      </AriaButton>
    </form>
  )
}

/** The address, whether it is verified, and the form to change it. It sits on the profile page. */
export function EmailSection({
  email,
  pendingEmail,
  isEmailVerified,
}: {
  email: string
  pendingEmail: string | null
  isEmailVerified: boolean
}): React.JSX.Element {
  return (
    <Card as="section" className="gap-md">
      <div className="flex flex-wrap items-center gap-sm">
        <h2 className="text-h4">Email</h2>
        <Badge variant={isEmailVerified ? 'success' : 'warning'}>{isEmailVerified ? 'Verified' : 'Not verified'}</Badge>
      </div>
      <p className="text-body break-all">{email}</p>
      {!isEmailVerified ? (
        <>
          <p className="text-body">We sent a link to this address. Use it to verify your account.</p>
          <ResendVerification />
        </>
      ) : null}
      {pendingEmail ? (
        <div className="flex flex-col gap-xs">
          <p className="text-body">We sent a link to {pendingEmail}. Your email changes when you use it.</p>
          <div className="flex flex-wrap gap-sm">
            <ButtonForm action={resendChangeEmail} label="Send the link again" variant="ghost" />
            <ButtonForm action={cancelChangeEmail} label="Cancel the change" variant="ghost" />
          </div>
        </div>
      ) : null}
      <ActionForm action={changeEmail} submitLabel="Change email" guard="valid">
        <FormTextField name="email" label="New email address" type="email" autoComplete="email" isRequired />
        <FormPasswordField name="password" label="Your password" autoComplete="current-password" />
      </ActionForm>
    </Card>
  )
}

export function PasswordSection(): React.JSX.Element {
  return (
    <Section title="Change password">
      <ActionForm action={changePassword} submitLabel="Change password" guard="valid">
        <FormPasswordField name="currentPassword" label="Current password" autoComplete="current-password" />
        <PasswordField name="password" label="New password" showRules />
        <FormPasswordField name="confirmPassword" label="Confirm new password" autoComplete="new-password" />
      </ActionForm>
      <p className="text-hint">Changing your password signs you out on your other devices.</p>
    </Section>
  )
}

export function SessionsSection(): React.JSX.Element {
  return (
    <Section title="Sign out of all devices">
      <p className="text-body">This ends every session, including this one.</p>
      <form action={signOutEverywhere}>
        <SubmitButton variant="ghost" size="sm">
          Sign out everywhere
        </SubmitButton>
      </form>
    </Section>
  )
}

/**
 * The newsletter block. One text for each state (texts in `newsletterTexts`). A person waiting for the confirmation
 * link sees the ticked box disabled and a button to send the email again. After a change the box stays locked for a
 * few minutes, so nobody flips it back and forth; the server checks this too.
 */
export function NewsletterSection({
  state,
  email,
  cooldownSeconds,
  resends,
}: {
  state: NewsletterState
  email: string
  cooldownSeconds: number
  resends: AccountSettings['newsletterResends']
}): React.JSX.Element {
  const secondsLeft = useCountdown(cooldownSeconds)
  const t = newsletterTexts.block
  // The box is controlled here, so Save is on exactly when the box differs from what the account has. The box starts
  // again from the account state whenever the page brings a new one (after a save).
  const subscribed = state === 'subscribed'
  const [checked, setChecked] = useState(subscribed)
  const [shownState, setShownState] = useState(state)
  if (shownState !== state) {
    setShownState(state)
    setChecked(subscribed)
  }
  if (state === 'pending') {
    const used = resends?.used ?? 0
    const limit = resends?.limit ?? 0
    const usedUp = limit > 0 && used >= limit
    return (
      <Section title="Newsletter">
        <p className="text-body">{t.pending(email)}</p>
        <Checkbox name="isNewsletterOptedIn" isSelected isDisabled>
          {t.checkbox}
        </Checkbox>
        <div className="flex flex-wrap items-end gap-md">
          <ButtonForm
            action={resendNewsletterConfirmationAction}
            label={t.resend(used, limit)}
            variant="ghost"
            isDisabled={usedUp}
          />
          <LinkForm action={cancelNewsletterConfirmationAction} label={t.cancel} />
        </div>
        {usedUp && resends ? <p className="text-hint">{t.resendUsedUp(limit, resends.hoursUntilReset)}</p> : null}
      </Section>
    )
  }
  const locked = secondsLeft > 0
  const stateText = { never: t.never, subscribed: t.subscribed, unsubscribed: t.unsubscribed }[state]
  return (
    <Section title="Newsletter">
      <p className="text-body" role={locked ? 'timer' : undefined}>
        {locked ? t.locked(formatCountdown(secondsLeft)) : stateText}
      </p>
      <ActionForm action={setNewsletterAction} submitLabel={t.save} isSubmitDisabled={locked || checked === subscribed}>
        <Checkbox name="isNewsletterOptedIn" isSelected={checked} onChange={setChecked} isDisabled={locked}>
          {t.checkbox}
        </Checkbox>
      </ActionForm>
    </Section>
  )
}

export function ExportSection(): React.JSX.Element {
  return (
    <Section title="Download my data">
      <p className="text-body">
        We will email you a link to a file with your data. The link needs you to be signed in.
      </p>
      <ButtonForm action={requestExport} label="Request my data" variant="ghost" />
    </Section>
  )
}

export function DeleteSection(): React.JSX.Element {
  return (
    <Section title="Delete my account">
      <p className="text-body">
        This removes your profile and files. Messages you sent stay, shown as from a deleted user. This cannot be
        undone. The last verified manager of an organisation, and the last Administrator, cannot delete their account.
      </p>
      <ActionForm
        action={deleteMyAccount}
        submitLabel="Delete my account"
        variant="danger"
        guard="valid"
        confirm="Delete your account for good?"
      >
        <FormPasswordField name="password" label="Your password" autoComplete="current-password" />
        <FormTextField name="confirmation" label="Type DELETE to confirm" autoComplete="off" isRequired />
      </ActionForm>
    </Section>
  )
}
