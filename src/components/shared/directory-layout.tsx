import { Container } from '@/components/layout/container'
import { FilterPanel } from '@/components/shared/filter-panel'

/** A listing page body as on the WordPress archives: the filters in a column on the left, the results on the right. */
export function DirectoryLayout({
  filters,
  children,
}: {
  filters: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Container className="flex flex-col gap-lg py-xl lg:flex-row">
      <FilterPanel>{filters}</FilterPanel>
      <div className="flex min-w-0 flex-1 flex-col gap-md">{children}</div>
    </Container>
  )
}
