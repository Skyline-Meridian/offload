import { LOGO_OUTLINE_PATHS, LOGO_OUTLINE_VIEWBOX } from '@/components/ui/logo-outline-paths'
import { cn } from '@/lib/cn'

/**
 * Shown while a page is loading (the `loading.tsx` files and the platform layout). The outline of the logo draws
 * itself letter by letter. It stays invisible for the first moments, so a page that loads quickly never flashes it,
 * and with reduced motion it is a still outline. The styles are the `page-loader` utility in globals.css.
 */
export function PageLoader({
  label = 'Loading',
  className,
}: {
  label?: string
  className?: string
}): React.JSX.Element {
  return (
    <div role="status" className={cn('flex justify-center py-4xl', className)}>
      <svg viewBox={LOGO_OUTLINE_VIEWBOX} className="page-loader" aria-hidden="true" focusable="false">
        {LOGO_OUTLINE_PATHS.map((d) => (
          <path key={d} d={d} pathLength={1} />
        ))}
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  )
}
