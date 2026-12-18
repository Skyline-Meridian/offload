'use client'

import Link from 'next/link'
import { useState } from 'react'

import { changeDiscountLimitsAction, createDiscountAction } from '@/actions/staff-billing'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { MultiSelect } from '@/components/ui/multi-select'
import { TextField } from '@/components/ui/input'

type Option = { value: string; label: string }

type Props = {
  /** The codes that are in use now, in capitals. A new code cannot reuse one. */
  activeCodes: readonly string[]
  plans: readonly Option[]
  durations: readonly Option[]
  /** The code being edited. Only its limits can change. */
  editing?: {
    id: string
    code: string
    percentOff: string
    lasts: string
    plans: string
    expiresAt: string
    maxRedemptions: string
  }
  /** Where "Cancel" goes while editing. */
  cancelHref: string
}

const CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/

/** The form above the discount codes: make a new code, or change the limits of the code being edited. */
export function DiscountForm({ activeCodes, plans, durations, editing, cancelHref }: Props): React.JSX.Element {
  const [code, setCode] = useState('')
  const [duration, setDuration] = useState(durations[0]?.value ?? 'ONCE')
  const taken = !editing && activeCodes.includes(code)
  const badCode = !editing && code !== '' && !CODE_PATTERN.test(code)
  const codeError = taken
    ? `The code ${code} is already in use. Choose another.`
    : badCode
      ? 'Use 3 to 30 letters, numbers, hyphens or underscores.'
      : undefined

  return (
    <>
      <ActionForm
        key={editing?.id ?? 'new'}
        action={editing ? changeDiscountLimitsAction : createDiscountAction}
        submitLabel={editing ? 'Change the limits' : 'Create the code'}
        guard={editing ? 'changed' : 'valid'}
        layout="inline"
        hidden={editing ? { discountId: editing.id } : undefined}
        isSubmitDisabled={!editing && (taken || badCode)}
        onSuccess={editing ? undefined : () => setCode('')}
      >
        {editing ? (
          <>
            <TextField label="Code" value={editing.code} isReadOnly className="min-w-menu flex-1" />
            <TextField label="Percent off" value={editing.percentOff} isReadOnly className="min-w-4xl flex-1" />
            <TextField label="How long it lasts" value={editing.lasts} isReadOnly className="min-w-menu flex-1" />
            <TextField label="Plans" value={editing.plans} isReadOnly className="min-w-menu flex-1" />
          </>
        ) : (
          <>
            <FormTextField
              name="code"
              label="Code"
              value={code}
              onChange={(value) => setCode(value.toUpperCase())}
              isRequired
              isInvalid={Boolean(codeError)}
              autoComplete="off"
              className="min-w-menu flex-1"
            />
            <FormTextField
              name="percentOff"
              label="Percent off"
              type="number"
              isRequired
              className="min-w-4xl flex-1"
            />
            <FormSelect
              name="duration"
              label="How long it lasts"
              options={durations}
              onValueChange={setDuration}
              className="min-w-menu flex-1"
            />
            {duration === 'REPEATING' ? (
              <FormTextField
                name="durationMonths"
                label="Months"
                type="number"
                isRequired
                className="min-w-4xl flex-1"
              />
            ) : null}
            <MultiSelect
              name="planIds"
              label="Plans"
              placeholder="Every plan"
              options={plans}
              className="min-w-menu flex-1"
            />
          </>
        )}
        <FormTextField
          name="expiresAt"
          label="Last day (optional)"
          type="date"
          defaultValue={editing?.expiresAt ?? ''}
          className="min-w-menu flex-1"
        />
        <FormTextField
          name="maxRedemptions"
          label="Most uses (optional)"
          type="number"
          defaultValue={editing?.maxRedemptions ?? ''}
          className="min-w-4xl flex-1"
        />
      </ActionForm>
      {editing ? (
        <Link href={cancelHref} className="text-link self-start">
          Cancel
        </Link>
      ) : codeError ? (
        <p role="alert" className="text-body text-error">
          {codeError}
        </p>
      ) : (
        <p className="text-hint">Letters, numbers, hyphens and underscores. Shown in capitals.</p>
      )}
    </>
  )
}
