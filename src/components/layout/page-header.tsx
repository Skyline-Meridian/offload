import { Container } from '@/components/layout/container'
import { cn } from '@/lib/cn'

type Props = {
  title: string
  /** The small label above the title: who the page is for ("Manager", "Staff", "User") or what it is about. */
  eyebrow: string
  children?: React.ReactNode
  className?: string
}

/** Page title block with a small label above and optional intro text below. */
export function PageHeader({ title, eyebrow, children, className }: Props): React.JSX.Element {
  return (
    <header className={cn('bg-surface py-3xl px-md', className)}>
      <Container className="flex flex-col gap-xs">
        <p className="text-eyebrow">{eyebrow}</p>
        <h1 className="text-h2">{title}</h1>
        {children ? <div className="text-body">{children}</div> : null}
      </Container>
    </header>
  )
}
