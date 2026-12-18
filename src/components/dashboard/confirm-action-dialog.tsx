'use client'

import { ArrowRightLeft, CircleX, Trash2, type LucideIcon } from 'lucide-react'
import { useActionState, useEffect, useState } from 'react'
import { Button as AriaButton, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components'

import { FormMessage } from '@/components/forms/form-message'
import { Button, buttonClasses } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/cn'
import { idleFormState, type FormState } from '@/lib/form-state'

type ServerAction = (prev: FormState, formData: FormData) => Promise<FormState>

const icons: Record<'delete' | 'move' | 'close', { icon: LucideIcon; hover: string }> = {
  delete: { icon: Trash2, hover: 'hover:text-error' },
  move: { icon: ArrowRightLeft, hover: 'hover:text-accent' },
  close: { icon: CircleX, hover: 'hover:text-error' },
}

type Props = {
  action: ServerAction
  /** Values sent with the form, such as the id of the row. */
  hidden: Record<string, string>
  icon: keyof typeof icons
  /** The accessible name and tooltip of the icon that opens the dialog. */
  triggerLabel: string
  /** Opens the dialog from a button with this text instead of a bare icon, for use outside a table row. */
  triggerText?: string
  title: string
  description: string
  /** The text of the button that sends the action. */
  confirmLabel: string
  /** `danger` for something that is hard to undo. */
  variant?: 'primary' | 'danger'
  /** When set, the person has to type this text before the button works, and it is sent as `fieldName`. */
  verify?: { value: string; fieldName: string }
}

type BodyProps = Omit<Props, 'triggerLabel' | 'triggerText' | 'icon'> & { close: () => void }

function DialogBody({
  action,
  hidden,
  title,
  description,
  confirmLabel,
  variant = 'danger',
  verify,
  close,
}: BodyProps): React.JSX.Element {
  const [state, formAction, pending] = useActionState(action, idleFormState)
  const [typed, setTyped] = useState('')
  const matches = !verify || typed.trim().toLowerCase() === verify.value.toLowerCase()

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
      {verify ? (
        <TextField
          label={`Type ${verify.value} to confirm`}
          value={typed}
          onChange={setTyped}
          autoComplete="off"
          autoFocus
          name={verify.fieldName}
        />
      ) : null}
      <div className="flex flex-wrap justify-end gap-sm">
        <Button slot="close" type="button" variant="ghost" size="sm">
          Cancel
        </Button>
        <Button type="submit" variant={variant} size="sm" isDisabled={!matches || pending}>
          {pending ? <Spinner label="Saving" /> : null}
          {confirmLabel}
        </Button>
      </div>
    </form>
  )
}

/**
 * An icon in a table row that opens a confirmation dialog instead of a browser alert. With `verify`, the action is
 * only sent after the person types the given text, so a click on the wrong row cannot do it.
 */
export function ConfirmActionDialog({ triggerLabel, triggerText, icon, ...body }: Props): React.JSX.Element {
  const { icon: glyph, hover } = icons[icon]
  return (
    <DialogTrigger>
      <span title={triggerLabel} className="inline-flex">
        {triggerText ? (
          <AriaButton className={buttonClasses({ variant: 'ghost', size: 'sm' })}>{triggerText}</AriaButton>
        ) : (
          <AriaButton
            aria-label={triggerLabel}
            className={cn('text-heading transition-fast cursor-pointer p-2xs', hover)}
          >
            <Icon icon={glyph} size="md" />
          </AriaButton>
        )}
      </span>
      <ModalOverlay isDismissable className="bg-overlay fixed inset-0 z-modal flex items-center justify-center p-md">
        <Modal className="bg-white border-thin border-border shadow-overlay w-full max-w-form p-lg outline-none">
          <Dialog className="outline-none">{({ close }) => <DialogBody {...body} close={close} />}</Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  )
}
