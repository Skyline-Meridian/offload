'use client'

import { useActionState, useState } from 'react'

import { FormMessage } from '@/components/forms/form-message'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { idleFormState, type FormState } from '@/lib/form-state'

type ServerAction = (prev: FormState, formData: FormData) => Promise<FormState>

type Props = {
  requestId: string
  approveAction: ServerAction
  rejectAction: ServerAction
  reasonMax: number
}

/**
 * The decision on a request: one reason field, and Approve and Reject side by side under it. Approving does not need
 * a reason. Rejecting does, because it is sent to the person, so Reject stays off until one is written.
 */
export function DecisionForm({ requestId, approveAction, rejectAction, reasonMax }: Props): React.JSX.Element {
  const [approveState, approve, approving] = useActionState(approveAction, idleFormState)
  const [rejectState, reject, rejecting] = useActionState(rejectAction, idleFormState)
  const [reason, setReason] = useState('')
  const busy = approving || rejecting

  return (
    <form className="flex flex-col gap-sm" noValidate>
      <FormMessage state={approveState} />
      <FormMessage state={rejectState} />
      <input type="hidden" name="requestId" value={requestId} />
      <TextField
        name="reason"
        label="Reason (needed to reject, sent to the person)"
        multiline
        maxLength={reasonMax}
        value={reason}
        onChange={setReason}
        errors={rejectState.status === 'error' ? rejectState.fieldErrors?.reason : undefined}
      />
      <div className="flex flex-wrap gap-sm">
        <Button type="submit" formAction={approve} isDisabled={busy}>
          {approving ? <Spinner label="Saving" /> : null}
          Approve
        </Button>
        <Button type="submit" variant="ghost" formAction={reject} isDisabled={busy || reason.trim() === ''}>
          {rejecting ? <Spinner label="Saving" /> : null}
          Reject
        </Button>
      </div>
    </form>
  )
}
