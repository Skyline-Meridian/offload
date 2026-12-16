import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'

type BadgeProps = {
  hasEqp?: boolean
  hasJiff?: boolean
  className?: string
}

/** The qualification badges (EQP, JIFF), shown over the top of a player photo. */
export function PlayerBadges({ hasEqp, hasJiff, className }: BadgeProps): React.JSX.Element | null {
  if (!hasEqp && !hasJiff) return null
  return (
    <ul className={cn('flex flex-wrap gap-2xs', className)}>
      {hasEqp ? (
        <li>
          <Badge variant="accent">EQP</Badge>
        </li>
      ) : null}
      {hasJiff ? (
        <li>
          <Badge variant="accent">JIFF</Badge>
        </li>
      ) : null}
    </ul>
  )
}

type BannerProps = {
  isContractEndingSoon?: boolean
  isRetired?: boolean
}

/** The status banners ("Contract ending soon", "Retired"), shown across the bottom of a player photo. */
export function PlayerStatusBanners({ isContractEndingSoon, isRetired }: BannerProps): React.JSX.Element | null {
  const texts = [isContractEndingSoon ? 'Contract ending soon' : null, isRetired ? 'Retired' : null].filter(
    (t): t is string => t !== null,
  )
  if (texts.length === 0) return null
  return (
    <ul className="flex flex-col">
      {texts.map((text) => (
        <li key={text} className="text-chip bg-warning-surface text-warning px-sm py-xs text-center">
          {text}
        </li>
      ))}
    </ul>
  )
}
