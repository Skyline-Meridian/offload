import { CheckboxFilter } from '@/components/shared/filter-fields'
import { ListingFilterForm } from '@/components/shared/listing-filter-form'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { routes } from '@/lib/routes'
import type { OfferFilters as Filters } from '@/lib/validation/offer'

type Props = {
  filters: Filters
  positions: SelectOption[]
  skills: SelectOption[]
  /** Values kept while filtering: the chosen "offered by" tab and a single organisation. */
  keep?: Record<string, string>
}

/** The filter column of the offers listing. Who offers is chosen with the tabs above the results. */
export function OfferFilters({ filters, positions, skills, keep }: Props): React.JSX.Element {
  return (
    <ListingFilterForm action={routes.offers} keep={keep}>
      <TextField name="q" label="Search" placeholder="Search…" defaultValue={filters.q} />
      <Select
        name="paid"
        label="Paid or unpaid"
        placeholder="Any"
        defaultValue={filters.paid}
        options={[
          { value: 'PAID', label: 'Paid' },
          { value: 'UNPAID', label: 'Unpaid' },
        ]}
      />
      <div className="grid grid-cols-2 gap-xs">
        <TextField name="from" label="Published from" type="date" defaultValue={filters.from} />
        <TextField name="to" label="Published to" type="date" defaultValue={filters.to} />
      </div>
      <CheckboxFilter name="positions" title="By Position" options={positions} selected={filters.positions} scroll />
      <CheckboxFilter name="skills" title="By Skills Required" options={skills} selected={filters.skills} scroll />
    </ListingFilterForm>
  )
}
