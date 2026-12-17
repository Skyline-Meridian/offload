'use client'

import { createContext, useActionState, useContext } from 'react'
import type { ComponentProps } from 'react'

import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ButtonSize, ButtonVariant } from '@/components/ui/button'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/cn'
import { idleFormState, type FormState } from '@/lib/form-state'

type ServerAction = (prev: FormState, formData: FormData) => Promise<FormState>

const ErrorsContext = createContext<(name: string) => string[] | undefined>(() => undefined)

type Props = {
  action: ServerAction
  submitLabel: string
  variant?: ButtonVariant
  size?: ButtonSize
  /** Values sent with the form that the person does not edit, such as the id of the item. */
  hidden?: Record<string, string>
  /** Asks "OK or Cancel" before sending. For actions that are hard to undo. */
  confirm?: string
  className?: string
  /** `inline` puts the fields and the button in one wrapping row, for a bar above a table. */
  layout?: 'stack' | 'inline'
  /** Keeps the submit button off while the form cannot be sent (for example a duplicate key). */
  isSubmitDisabled?: boolean
  /** Called after the action succeeded, for a form that keeps some of its own state. */
  onSuccess?: () => void
  children?: React.ReactNode
}

/**
 * A form for one Server Action: shows the result message, passes field errors to the fields inside it,
 * and has one submit button. Used for the many small staff and account forms.
 */
export function ActionForm({
  action,
  submitLabel,
  variant,
  size,
  hidden,
  confirm,
  className,
  layout = 'stack',
  isSubmitDisabled,
  onSuccess,
  children,
}: Props): React.JSX.Element {
  const [state, formAction] = useActionState(
    onSuccess
      ? async (previous: FormState, formData: FormData): Promise<FormState> => {
          const result = await action(previous, formData)
          if (result.status === 'ok') onSuccess()
          return result
        }
      : action,
    idleFormState,
  )
  const errors = (name: string): string[] | undefined =>
    state.status === 'error' ? state.fieldErrors?.[name] : undefined
  const inline = layout === 'inline'
  const fields = (
    <>
      {hidden
        ? Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)
        : null}
      {children}
      <SubmitButton
        variant={variant}
        size={size}
        className={inline ? 'h-control' : 'self-start'}
        isDisabled={isSubmitDisabled}
      >
        {submitLabel}
      </SubmitButton>
    </>
  )
  return (
    <ErrorsContext.Provider value={errors}>
      <form
        action={formAction}
        className={cn('flex flex-col gap-sm', className)}
        noValidate
        onSubmit={
          confirm
            ? (event) => {
                if (!window.confirm(confirm)) event.preventDefault()
              }
            : undefined
        }
      >
        <FormMessage state={state} />
        {inline ? <div className="flex flex-wrap items-end gap-sm">{fields}</div> : fields}
      </form>
    </ErrorsContext.Provider>
  )
}

type TextFieldProps = Omit<ComponentProps<typeof TextField>, 'errors'>

/** A text field inside an `ActionForm`: its server errors appear under it. */
export function FormTextField(props: TextFieldProps): React.JSX.Element {
  const errors = useContext(ErrorsContext)
  return <TextField {...props} errors={errors(props.name ?? '')} />
}

/** A password field inside an `ActionForm`. The rules checklist is only for choosing a new password; set `showRules` on the sign-up and reset forms instead. */
export function FormPasswordField({
  name,
  label,
  autoComplete,
}: {
  name: string
  label: string
  autoComplete: 'new-password' | 'current-password'
}): React.JSX.Element {
  const errors = useContext(ErrorsContext)
  return (
    <TextField name={name} label={label} type="password" autoComplete={autoComplete} isRequired errors={errors(name)} />
  )
}

type SelectProps = Omit<ComponentProps<typeof Select>, 'errors'>

export function FormSelect(props: SelectProps): React.JSX.Element {
  const errors = useContext(ErrorsContext)
  return <Select {...props} errors={errors(props.name)} />
}
