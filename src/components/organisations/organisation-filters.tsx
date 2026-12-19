import { CheckboxFilter } from '@/components/shared/filter-fields'
import { ListingFilterForm } from '@/components/shared/listing-filter-form'
import { Checkbox } from '@/components/ui/checkbox'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import type { OrgTypeKey } from '@/lib/constants'
import type { OrganisationFilters as Filters } from '@/lib/validation/organisation'

type Props = {
  type: OrgTypeKey
  action: string
  /** Values kept while filtering, such as the open tab. */
  keep?: Record<string, string>
  filters: Filters
  countries: SelectOption[]
  leagues: SelectOption[]
  industries: SelectOption[]
}

/**
 * The filter column of a directory: search, sort, has an active offer, then the filter that belongs to the type of
 * organisation (leagues, college or university, industry) and the country. The filters live in the address (a GET
 * form); choosing an option applies it.
 */
export function OrganisationFilters({
  type,
  action,
  keep,
  filters,
  countries,
  leagues,
  industries,
}: Props): React.JSX.Element {
  return (
    <ListingFilterForm action={action} keep={keep}>
      <TextField name="q" label="Search" placeholder="Search…" defaultValue={filters.q} />
      <Select
        name="sort"
        label="Sort by"
        defaultValue={filters.sort}
        options={[
          { value: 'newest', label: 'Newest' },
          { value: 'name', label: 'Name (A to Z)' },
        ]}
      />
      <Checkbox name="hasOffer" value="yes" defaultSelected={filters.hasOffer}>
        Has an active offer
      </Checkbox>
      {type === 'CLUB' || type === 'UNION' ? (
        <CheckboxFilter
          name="leagues"
          title="By Leagues"
          titleStyle="label"
          options={leagues}
          selected={filters.leagues}
          scroll
        />
      ) : null}
      {type === 'INSTITUTION' ? (
        <Select
          name="institutionKind"
          label="Type"
          placeholder="Any"
          defaultValue={filters.institutionKind}
          options={[
            { value: 'COLLEGE', label: 'College' },
            { value: 'UNIVERSITY', label: 'University' },
          ]}
        />
      ) : null}
      {type === 'BRAND' ? (
        <Select
          name="industry"
          label="Industry"
          options={industries}
          placeholder="Any"
          defaultValue={filters.industry}
        />
      ) : null}
      <Select name="country" label="By Country" options={countries} placeholder="Any" defaultValue={filters.country} />
    </ListingFilterForm>
  )
}
