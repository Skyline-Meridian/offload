import { cn } from '@/lib/cn'
import { FacebookIcon, InstagramIcon, LinkedinIcon, XIcon, YoutubeIcon } from '@/components/ui/brand-icons'

const icons = {
  Facebook: FacebookIcon,
  Instagram: InstagramIcon,
  LinkedIn: LinkedinIcon,
  X: XIcon,
  YouTube: YoutubeIcon,
} as const

type Props = {
  /** The label is one of Facebook, Instagram, LinkedIn, X or YouTube. */
  links: readonly { label: string; url: string }[]
  className?: string
}

/** Social links as round icon buttons. The label is the accessible name and the tooltip. */
export function SocialLinks({ links, className }: Props): React.JSX.Element | null {
  if (links.length === 0) return null
  return (
    <ul className={cn('flex flex-wrap gap-xs', className)}>
      {links.map(({ label, url }) => {
        const Brand = icons[label as keyof typeof icons]
        return (
          <li key={label}>
            <a
              href={url}
              aria-label={label}
              title={label}
              rel="noopener noreferrer"
              target="_blank"
              className="bg-accent text-surface size-badge transition-fast hover:bg-surface hover:text-heading flex items-center justify-center rounded-full"
            >
              {Brand ? <Brand /> : <span className="text-chip">{label}</span>}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
