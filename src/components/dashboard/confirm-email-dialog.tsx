'use client'

import { Trash2 } from 'lucide-react'
import { useActionState, useEffect, useState } from 'react'
import { Button as AriaButton, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components'

import { FormMessage } from '@/components/forms/form-message'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { idleFormState, type FormState } from '@/lib/form-state'

type ServerAction = (prev: FormState, formData: FormData) => Promise<FormState>

type Props = {
  action: ServerAction
  /** Values sent with the form, such as the id of the row. */
  hidden: Record<string, string>
  /** The address the person has to type before the button works. */
  email: string
  /** The accessible name and tooltip of the icon that opens the dialog. */
  triggerLabel: string
  title: string
  description: string
  /** The text of the button that sends the action. */
  confirmLabel: string
}

type BodyProps = Omit<Props, 'triggerLabel'> & { close: () => void }

function DialogBody({ action, hidden, email, title, description, confirmLabel, close }: BodyProps): React.JSX.Element {
  const [state, formAction, pending] = useActionState(action, idleFormState)
  const [typed, setTyped] = useState('')
  const matches = typed.trim().toLowerCase() === email.toLowerCase()

  useEffect(() => {
    if (state.status === 'ok') close()
  }, [state, close])

  return (
    <form action={formAction} className="flex flex-col gap-md" noValidate>
      <Heading slot="title" className="text-h4">
        {title}
      </Heading>
      <p className="text-body">{description}</p>
      <FormMessage state={state} />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <TextField
        label={`Type ${email} to confirm`}
        value={typed}
        onChange={setTyped}
        autoComplete="off"
        autoFocus
        name="confirmEmail"
      />
      <div className="flex flex-wrap justify-end gap-sm">
        <Button slot="close" type="button" variant="ghost" size="sm">
          Cancel
        </Button>
        <Button type="submit" variant="danger" size="sm" isDisabled={!matches || pending}>
          {pending ? <Spinner label="Saving" /> : null}
          {confirmLabel}
        </Button>
      </div>
    </form>
  )
}

/**
 * A trash icon that opens a dialog. The action is only sent after the person types the email of the account it
 * affects, so a click on the wrong row cannot do it.
 */
export function ConfirmEmailDialog({ triggerLabel, ...body }: Props): React.JSX.Element {
  return (
    <DialogTrigger>
      <span title={triggerLabel} className="inline-flex">
        <AriaButton
          aria-label={triggerLabel}
          className="text-heading hover:text-error transition-fast cursor-pointer p-2xs"
        >
          <Icon icon={Trash2} size="md" />
        </AriaButton>
      </span>
      <ModalOverlay isDismissable className="bg-overlay fixed inset-0 z-modal flex items-center justify-center p-md">
        <Modal className="bg-white border-thin border-border shadow-overlay w-full max-w-form p-lg outline-none">
          <Dialog className="outline-none">{({ close }) => <DialogBody {...body} close={close} />}</Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  )
}
