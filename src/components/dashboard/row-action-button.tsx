'use client'

import { Copy, RotateCcw, Send, Trash2, type LucideIcon } from 'lucide-react'
import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

import { FormMessage } from '@/components/forms/form-message'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'
import { idleFormState, type FormState } from '@/lib/form-state'

type ServerAction = (prev: FormState, formData: FormData) => Promise<FormState>

const icons: Record<'resend' | 'reactivate' | 'copy' | 'remove', { icon: LucideIcon; hover: string }> = {
  resend: { icon: Send, hover: 'hover:text-accent' },
  reactivate: { icon: RotateCcw, hover: 'hover:text-success' },
  copy: { icon: Copy, hover: 'hover:text-accent' },
  remove: { icon: Trash2, hover: 'hover:text-error' },
}

type Props = {
  action: ServerAction
  icon: keyof typeof icons
  /** The accessible name and tooltip. Icon-only buttons need one. */
  label: string
  /** Values sent with the form, such as the id of the row. */
  hidden: Record<string, string>
  /** Asks "OK or Cancel" before sending. For actions that are hard to undo. */
  confirm?: string
}

function IconSubmit({ icon, label }: Pick<Props, 'icon' | 'label'>): React.JSX.Element {
  const { pending } = useFormStatus()
  const { icon: glyph, hover } = icons[icon]
  return (
    <button
      type="submit"
      aria-label={label}
      title={label}
      disabled={pending}
      className={cn(
        'text-heading transition-fast cursor-pointer p-2xs disabled:cursor-not-allowed disabled:opacity-60',
        hover,
      )}
    >
      <Icon icon={glyph} size="md" />
    </button>
  )
}

/** An icon-only button that sends one Server Action for one table row. A failure message shows under the icon. */
export function RowActionButton({ action, icon, label, hidden, confirm }: Props): React.JSX.Element {
  const [state, formAction] = useActionState(action, idleFormState)
  return (
    <form
      action={formAction}
      className="flex flex-col gap-xs"
      onSubmit={
        confirm
          ? (event) => {
              if (!window.confirm(confirm)) event.preventDefault()
            }
          : undefined
      }
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <IconSubmit icon={icon} label={label} />
      <FormMessage state={state} />
    </form>
  )
}
