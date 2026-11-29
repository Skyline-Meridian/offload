import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** The text style classes of `globals.css`. They set font, size, weight and case, never a colour you merge. */
const textStyles = [
  'nav',
  'title',
  'price',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'subtitle',
  'eyebrow',
  'body',
  'link',
  'accent-label',
  'button',
  'label',
  'hint',
  'chip',
]

// Without this, tailwind-merge takes `text-button` for a text colour and drops it next to `text-white`, and takes
// `border-thin` and `border-strong` (width and style) for a border colour and drops them next to `border-accent`.
const merge = extendTailwindMerge<'text-style' | 'border-weight'>({
  extend: {
    classGroups: {
      'text-style': [{ text: textStyles }],
      'border-weight': [{ border: ['thin', 'strong'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs))
}
