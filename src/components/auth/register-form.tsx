'use client'

import Link from 'next/link'
import { useRef, useState, useTransition } from 'react'

import { register } from '@/actions/auth'
import { RolePicker, registrationRoleOptions } from '@/components/auth/role-picker'
import { FormMessage } from '@/components/forms/form-message'
import { Honeypot } from '@/components/forms/honeypot'
import { PasswordField } from '@/components/forms/password-field'
import { Stepper } from '@/components/forms/stepper'
import { SubmitButton } from '@/components/forms/submit-button'
import { NewOrganisationFields } from '@/components/organisations/new-organisation-fields'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { useCaptchaAction } from '@/hooks/use-captcha-action'
import { cn } from '@/lib/cn'
import { newsletterTexts } from '@/lib/messages'
import { routes } from '@/lib/routes'

type StepId = 'role' | 'personal' | 'professional' | 'account'

const stepLabels: Record<StepId, string> = {
  role: 'Register as',
  personal: 'Personal details',
  professional: 'Professional details',
  account: 'Create account',
}

/** The step that holds a field, so a server error can take the person back to it. */
function stepOfField(field: string): StepId {
  if (field === 'registerAs') return 'role'
  if (field.startsWith('org') || field === 'organisationId') return 'professional'
  if (['password', 'confirmPassword', 'acceptTerms', 'isNewsletterOptedIn'].includes(field)) return 'account'
  return 'personal'
}

type Props = {
  countries: SelectOption[]
  industries: SelectOption[]
  defaultRole?: string
}

/**
 * The registration form in steps: how the person registers, their personal details, their organisation (managers
 * only, so players have one step less) and the password. All steps stay in one form, so everything is sent together
 * at the end; the steps only show and hide.
 */
export function RegisterForm({ countries, industries, defaultRole }: Props): React.JSX.Element {
  const [state, formAction] = useCaptchaAction(register, 'register')
  const [sending, startSending] = useTransition()
  const [role, setRole] = useState(
    registrationRoleOptions.some((o) => o.value === defaultRole) ? (defaultRole ?? '') : '',
  )
  const [step, setStep] = useState<StepId>('role')
  // Claiming an organisation needs one to be chosen before the person can go on.
  const [organisationReady, setOrganisationReady] = useState(true)
  const [seen, setSeen] = useState(state)
  const form = useRef<HTMLFormElement>(null)
  const errors = state.status === 'error' ? state.fieldErrors : undefined

  const isManager = ['CLUB', 'UNION', 'INSTITUTION', 'BRAND'].includes(role)
  // Before a choice is made the long form is shown, so the person sees what is coming.
  const order: StepId[] =
    role === 'PLAYER' ? ['role', 'personal', 'account'] : ['role', 'personal', 'professional', 'account']
  const index = order.indexOf(step)
  const last = index === order.length - 1

  // A server answer with field errors takes the person to the first step that has one.
  if (state !== seen) {
    setSeen(state)
    if (state.status === 'error' && state.fieldErrors) {
      const first = order.find((id) => Object.keys(state.fieldErrors ?? {}).some((field) => stepOfField(field) === id))
      if (first) setStep(first)
    }
  }

  /** Checks the fields of the current step in the browser and shows the first problem. */
  const currentStepIsValid = (): boolean => {
    const section = form.current?.querySelector(`[data-step="${step}"]`)
    if (!section) return true
    for (const field of section.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input, select, textarea',
    )) {
      if (!field.checkValidity()) {
        field.reportValidity()
        return false
      }
    }
    return true
  }

  const blocked = (step === 'role' && !role) || (step === 'professional' && !organisationReady)

  const next = (): void => {
    if (blocked) return
    if (!currentStepIsValid()) return
    const target = order[index + 1]
    if (target) setStep(target)
  }

  const submit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    // Enter in a field of an earlier step goes to the next step, as the Next button does.
    if (!last) return next()
    if (!currentStepIsValid()) return
    const data = new FormData(event.currentTarget)
    // Sent from here, not as the form's action, so React does not clear the fields when the server finds a problem.
    startSending(() => formAction(data))
  }

  const panel = (id: StepId): string => cn('flex flex-col gap-md', step !== id && 'hidden')

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-lg" noValidate>
      <Stepper steps={order.map((id) => ({ id, label: stepLabels[id] }))} current={index} />
      <FormMessage state={state} />
      <Honeypot />

      <div data-step="role" className={panel('role')}>
        <RolePicker value={role} onChange={setRole} errors={errors?.registerAs} />
      </div>

      <div data-step="personal" className={panel('personal')}>
        <div className="grid gap-md md:grid-cols-2">
          <TextField
            name="firstName"
            label="First name"
            autoComplete="given-name"
            isRequired
            errors={errors?.firstName}
          />
          <TextField
            name="lastName"
            label="Last name"
            autoComplete="family-name"
            isRequired
            errors={errors?.lastName}
          />
          <TextField name="email" label="Email" type="email" autoComplete="email" isRequired errors={errors?.email} />
          <TextField
            name="dateOfBirth"
            label="Date of birth"
            type="date"
            autoComplete="bday"
            isRequired
            errors={errors?.dateOfBirth}
          />
        </div>
        <Select
          name="nationalities"
          label="Nationality"
          options={countries}
          multiple
          required
          controlClassName="h-control-tall"
          hint="Hold Ctrl (Cmd on a Mac) to choose more than one."
          errors={errors?.nationalities}
        />
      </div>

      {isManager ? (
        <div data-step="professional" className={panel('professional')}>
          <NewOrganisationFields
            key={role}
            type={role as 'CLUB' | 'UNION' | 'INSTITUTION' | 'BRAND'}
            countries={countries}
            industries={industries}
            prefix="org"
            onReadyChange={setOrganisationReady}
            errors={(name) => errors?.[name]}
          />
        </div>
      ) : null}

      <div data-step="account" className={panel('account')}>
        <PasswordField label="Password" showRules revealable errors={errors?.password} />
        <PasswordField name="confirmPassword" label="Confirm password" revealable errors={errors?.confirmPassword} />
        <Checkbox name="isNewsletterOptedIn">{newsletterTexts.registerCheckbox}</Checkbox>
        <div className="flex flex-col gap-2xs">
          <Checkbox name="acceptTerms" isRequired isInvalid={Boolean(errors?.acceptTerms)}>
            I accept the{' '}
            <Link href={routes.terms} className="text-link" target="_blank">
              terms and conditions
            </Link>
          </Checkbox>
          {errors?.acceptTerms ? <p className="text-body text-error">{errors.acceptTerms.join(' ')}</p> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-sm">
        {index > 0 ? (
          <Button variant="outline" onPress={() => setStep(order[index - 1] ?? 'role')}>
            Back
          </Button>
        ) : (
          <span />
        )}
        {last ? (
          <SubmitButton isDisabled={sending}>{sending ? 'Creating account…' : 'Create account'}</SubmitButton>
        ) : (
          <Button onPress={next} isDisabled={blocked}>
            Next
          </Button>
        )}
      </div>

      <p className="text-body text-center">
        Already registered?{' '}
        <Link href={routes.login} className="text-link">
          Log in
        </Link>
      </p>
    </form>
  )
}
