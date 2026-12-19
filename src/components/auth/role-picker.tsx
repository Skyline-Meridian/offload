'use client'

import Image from 'next/image'

import { cn } from '@/lib/cn'

export type RegistrationRoleOption = { value: string; label: string; image: string }

/** What a person can register as, with the picture shown on its card. */
export const registrationRoleOptions: readonly RegistrationRoleOption[] = [
  { value: 'PLAYER', label: 'Player', image: '/images/register/player.png' },
  { value: 'CLUB', label: 'Club manager', image: '/images/register/club.png' },
  { value: 'UNION', label: 'Union manager', image: '/images/register/union.png' },
  { value: 'INSTITUTION', label: 'College / University manager', image: '/images/register/college.jpg' },
  { value: 'BRAND', label: 'Brand manager', image: '/images/register/brand.png' },
]

type Props = {
  value: string
  onChange: (value: string) => void
  errors?: readonly string[]
}

/** "Registering as": one picture card for each choice, as radio buttons, so the keyboard and screen readers work. */
export function RolePicker({ value, onChange, errors }: Props): React.JSX.Element {
  return (
    <fieldset className="flex flex-col gap-xs">
      <legend className="text-label">
        Registering as<span aria-hidden="true"> *</span>
      </legend>
      <div className="grid grid-cols-2 gap-sm md:grid-cols-3">
        {registrationRoleOptions.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name="registerAs"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                'border-thin border-border bg-white transition-fast flex h-full flex-col gap-xs p-xs',
                'peer-checked:border-accent peer-checked:bg-surface peer-focus-visible:outline-2 hover:border-accent',
              )}
            >
              <span className="relative aspect-video w-full overflow-hidden">
                <Image
                  src={option.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 15rem, 50vw"
                  className="object-cover"
                />
              </span>
              <span className="text-body text-center">{option.label}</span>
            </span>
          </label>
        ))}
      </div>
      {errors?.length ? <p className="text-body text-error">{errors.join(' ')}</p> : null}
    </fieldset>
  )
}
