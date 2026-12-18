'use client'

import { apply } from '@/actions/application'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { Alert } from '@/components/ui/alert'
import { TextField } from '@/components/ui/input'
import { useSection } from '@/hooks/use-section'

type Props = {
  offerId: string
  /** What the viewer can do: apply, apply again, see an existing application, or see why they cannot apply. */
  mode: 'apply' | 'applied' | 'reapply' | 'blocked'
  status?: string
  /** Why the form is off. Shown as the tooltip of the disabled button. */
  blockedReason?: string
}

const statusText: Record<string, string> = {
  SUBMITTED: 'Applied',
  SHORTLISTED: 'Applied: shortlisted',
  CONTACTED: 'Applied: contacted',
  REJECTED: 'Applied: not taken forward',
}

/** The apply form. Everyone sees it; when the viewer cannot apply, it is off and the button says why on hover. */
export function ApplyBox({ offerId, mode, status, blockedReason }: Props): React.JSX.Element {
  const { state, formAction, errors } = useSection(apply)
  if (mode === 'applied') return <Alert variant="success">{statusText[status ?? 'SUBMITTED'] ?? 'Applied'}</Alert>
  const blocked = mode === 'blocked'
  return (
    <section className="flex flex-col gap-xs">
      <h2 className="text-h3">Apply</h2>
      <form action={formAction} className="bg-surface flex flex-col gap-sm p-md" noValidate>
        <FormMessage state={state} />
        <input type="hidden" name="offerId" value={offerId} />
        <TextField
          name="note"
          label="Add a note (optional)"
          multiline
          rows={4}
          errors={errors('note')}
          hint="Up to 2,000 characters."
          isDisabled={blocked}
        />
        {/* A disabled button gets no hover events, so the tooltip sits on the wrapper. */}
        <span title={blocked ? blockedReason : undefined} className="self-start">
          <SubmitButton isDisabled={blocked} className={blocked ? 'pointer-events-none' : undefined}>
            {mode === 'reapply' ? 'Apply again' : 'Apply'}
          </SubmitButton>
        </span>
        {blocked && blockedReason ? <p className="sr-only">{blockedReason}</p> : null}
      </form>
    </section>
  )
}
