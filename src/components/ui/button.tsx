'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Button as AriaButton } from 'react-aria-components'

import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
export type ButtonSize = 'md' | 'sm'

const base =
  'text-button inline-flex items-center justify-center gap-xs border-strong rounded-none transition-fast cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  // Colours as on offloadagency.com (Elementor kit), with a visible border: a darker edge in the normal state, and
  // the text colour once the colours swap on hover. `ghost` is the site's outline button: orange text and border on
  // white, filled orange on hover.
  primary:
    'bg-accent border-accent-hover text-surface hover:bg-surface hover:text-accent hover:border-accent data-hovered:bg-surface data-hovered:text-accent data-hovered:border-accent',
  secondary:
    'bg-secondary border-secondary-hover text-surface hover:bg-surface hover:text-secondary hover:border-secondary data-hovered:bg-surface data-hovered:text-secondary data-hovered:border-secondary',
  ghost:
    'bg-white border-accent text-accent hover:bg-accent hover:text-surface hover:border-accent-hover data-hovered:bg-accent data-hovered:text-surface data-hovered:border-accent-hover',
  outline:
    'bg-white border-heading text-heading hover:bg-accent hover:text-surface hover:border-accent-hover data-hovered:bg-accent data-hovered:text-surface data-hovered:border-accent-hover',
  danger:
    'bg-error border-error-hover text-white hover:bg-white hover:text-error hover:border-error data-hovered:bg-white data-hovered:text-error data-hovered:border-error',
}

const sizes: Record<ButtonSize, string> = {
  md: 'px-2xl py-sm',
  sm: 'px-lg py-xs',
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}): string {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonProps = Omit<ComponentProps<typeof AriaButton>, 'className'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

export function Button({ variant, size, className, ...rest }: ButtonProps): React.JSX.Element {
  return <AriaButton className={buttonClasses({ variant, size, className })} {...rest} />
}

type LinkButtonProps = Omit<ComponentProps<typeof Link>, 'className'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

/** A link that looks like a button. Use for navigation; use Button for actions. */
export function LinkButton({ variant, size, className, ...rest }: LinkButtonProps): React.JSX.Element {
  return <Link className={buttonClasses({ variant, size, className })} {...rest} />
}
