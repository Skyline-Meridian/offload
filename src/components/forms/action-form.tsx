'use client'

import { createContext, useActionState, useCallback, useContext, useRef, useState } from 'react'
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
  /**
   * Keeps the submit button off until the form can be sent. `valid`: every required field is filled and correct.
   * `changed`: also at least one field differs from the value it was opened with (for forms that edit something;
   * fields that React controls are not seen as changed).
   */
  guard?: 'valid' | 'changed'
  /** Called after the action succeeded, for a form that keeps some of its own state. */
  onSuccess?: () => void
  children?: React.ReactNode
}

/** True when a field of the form holds something other than the value the form was opened with. */
function hasChangedFields(form: HTMLFormElement): boolean {
  return Array.from(form.elements).some((element) => {
    if (element instanceof HTMLSelectElement)
      return Array.from(element.options).some((o) => o.selected !== o.defaultSelected)
    if (element instanceof HTMLTextAreaElement) return element.value !== element.defaultValue
    if (!(element instanceof HTMLInputElement)) return false
    if (element.type === 'checkbox' || element.type === 'radio') return element.checked !== element.defaultChecked
    if (['hidden', 'submit', 'button', 'reset', 'file'].includes(element.type)) return false
    return element.value !== element.defaultValue
  })
}

/** Whether the submit button should be off for this guard. */
function isGuardOff(form: HTMLFormElement, guard: 'valid' | 'changed'): boolean {
  if (!form.checkValidity()) return true
  return guard === 'changed' && !hasChangedFields(form)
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
  guard,
  onSuccess,
  children,
}: Props): React.JSX.Element {
  const formNode = useRef<HTMLFormElement | null>(null)
  // Off until the form says it is ready, so a form that is opened empty never shows a button that cannot work.
  const [guardOff, setGuardOff] = useState(guard !== undefined)
  const evaluate = useCallback((): void => {
    if (guard && formNode.current) setGuardOff(isGuardOff(formNode.current, guard))
  }, [guard])
  const setForm = useCallback(
    (node: HTMLFormElement | null): void => {
      formNode.current = node
      if (node) evaluate()
    },
    [evaluate],
  )
  const [state, formAction] = useActionState(
    onSuccess || guard
      ? async (previous: FormState, formData: FormData): Promise<FormState> => {
          const result = await action(previous, formData)
          if (result.status === 'ok') onSuccess?.()
          // React puts the fields back to their starting values once the action is done, then the page brings new ones.
          if (guard) window.setTimeout(evaluate, 150)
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
        isDisabled={isSubmitDisabled || guardOff}
      >
        {submitLabel}
      </SubmitButton>
    </>
  )
  return (
    <ErrorsContext.Provider value={errors}>
      <form
        ref={setForm}
        action={formAction}
        className={cn('flex flex-col gap-sm', className)}
        noValidate
        onInput={guard ? evaluate : undefined}
        onChange={guard ? evaluate : undefined}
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
