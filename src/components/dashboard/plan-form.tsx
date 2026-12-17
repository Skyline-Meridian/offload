'use client'

import Link from 'next/link'
import { useState } from 'react'

import { addPlanAction, changePlanPriceAction } from '@/actions/staff-billing'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { TextField } from '@/components/ui/input'
import { keyFromText } from '@/lib/key'

type Option = { value: string; label: string }

type Props = {
  /** Keys of every plan, retired ones too, so a new plan cannot reuse one. */
  existingKeys: readonly string[]
  organisationTypes: readonly Option[]
  intervals: readonly Option[]
  /** The plan being edited. Only its price can change. */
  editing?: {
    id: string
    key: string
    name: string
    organisationTypeLabel: string
    intervalLabel: string
    amount: string
  }
  /** Where "Cancel" goes while editing. */
  cancelHref: string
}

const PLAN_KEY_MAX = 40
const PLAN_KEY_MIN = 3

/** The form above the plans: add a plan, or set a new price for the plan being edited. */
export function PlanForm({
  existingKeys,
  organisationTypes,
  intervals,
  editing,
  cancelHref,
}: Props): React.JSX.Element {
  const [name, setName] = useState('')
  const key = editing ? editing.key : keyFromText(name, PLAN_KEY_MAX)
  const taken = !editing && key !== '' && existingKeys.includes(key)
  const tooShort = !editing && name.trim() !== '' && key.length < PLAN_KEY_MIN
  const keyError = taken
    ? `A plan with the key "${key}" already exists. Change the name.`
    : tooShort
      ? 'The name is too short to make a key.'
      : undefined

  return (
    <>
      <ActionForm
        key={editing?.id ?? 'new'}
        action={editing ? changePlanPriceAction : addPlanAction}
        submitLabel={editing ? 'Set the new price' : 'Add the plan'}
        guard={editing ? 'changed' : 'valid'}
        layout="inline"
        hidden={editing ? { planId: editing.id } : undefined}
        isSubmitDisabled={!editing && (key.length < PLAN_KEY_MIN || taken)}
        onSuccess={editing ? undefined : () => setName('')}
      >
        {editing ? (
          <TextField label="Name" value={editing.name} isReadOnly className="min-w-4xl flex-1" />
        ) : (
          <FormTextField
            name="name"
            label="Name"
            value={name}
            onChange={setName}
            isRequired
            autoComplete="off"
            className="min-w-4xl flex-1"
          />
        )}
        <TextField label="Key" value={key} isReadOnly isInvalid={Boolean(keyError)} className="min-w-4xl flex-1" />
        {editing ? (
          <>
            <TextField
              label="Organisation type"
              value={editing.organisationTypeLabel}
              isReadOnly
              className="min-w-4xl flex-1"
            />
            <TextField label="Billed" value={editing.intervalLabel} isReadOnly className="min-w-4xl flex-1" />
          </>
        ) : (
          <>
            <FormSelect
              name="organisationType"
              label="Organisation type"
              options={organisationTypes}
              className="min-w-4xl flex-1"
            />
            <FormSelect name="interval" label="Billed" options={intervals} className="min-w-4xl flex-1" />
          </>
        )}
        <FormTextField
          name="amount"
          label={editing ? 'New price in pounds' : 'Price in pounds'}
          defaultValue={editing?.amount ?? ''}
          isRequired
          autoComplete="off"
          className="min-w-4xl flex-1"
        />
      </ActionForm>
      {editing ? (
        <Link href={cancelHref} className="text-link self-start">
          Cancel
        </Link>
      ) : keyError ? (
        <p role="alert" className="text-body text-error">
          {keyError}
        </p>
      ) : (
        <p className="text-hint">The key is made from the name and cannot be changed later.</p>
      )}
    </>
  )
}
