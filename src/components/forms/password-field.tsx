'use client'

import { Check, Circle, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from 'react-aria-components'

import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/input'
import { cn } from '@/lib/cn'
import { passwordRules } from '@/lib/password-rules'

type Props = {
  name?: string
  label?: string
  errors?: readonly string[]
  /** Show which rules are met while typing (GEN-2.3). */
  showRules?: boolean
  autoComplete?: 'new-password' | 'current-password'
  /** An eye button inside the field that shows or hides what is typed. */
  revealable?: boolean
}

export function PasswordField({
  name = 'password',
  label = 'Password',
  errors,
  showRules = false,
  autoComplete = 'new-password',
  revealable = false,
}: Props): React.JSX.Element {
  const [value, setValue] = useState('')
  const [shown, setShown] = useState(false)
  return (
    <div className="flex flex-col gap-xs">
      <TextField
        name={name}
        label={label}
        type={shown ? 'text' : 'password'}
        autoComplete={autoComplete}
        isRequired
        errors={errors}
        value={value}
        onChange={setValue}
        endAdornment={
          revealable ? (
            <Button
              aria-label={shown ? 'Hide password' : 'Show password'}
              aria-pressed={shown}
              onPress={() => setShown((current) => !current)}
              className="text-text-light hover:text-heading cursor-pointer p-2xs"
            >
              <Icon icon={shown ? EyeOff : Eye} size="sm" />
            </Button>
          ) : undefined
        }
      />
      {showRules ? (
        <ul className="flex flex-col gap-2xs" aria-label="Password rules">
          {passwordRules.map((rule) => {
            const met = rule.test(value)
            return (
              <li key={rule.id} className={cn('text-hint flex items-center gap-2xs', met && 'text-success')}>
                <Icon icon={met ? Check : Circle} size="sm" />
                {rule.label}
                <span className="sr-only">{met ? ' (met)' : ' (not met yet)'}</span>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
