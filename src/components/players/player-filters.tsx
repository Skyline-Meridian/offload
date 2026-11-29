import Link from 'next/link'

import { CheckboxFilter, FilterSection } from '@/components/shared/filter-fields'
import { ListingFilterForm } from '@/components/shared/listing-filter-form'
import { Checkbox } from '@/components/ui/checkbox'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { routes } from '@/lib/routes'
import type { PlayerFilters as Filters, RangeKey } from '@/lib/validation/player'

type Props = {
  filters: Filters
  positions: SelectOption[]
  skills: SelectOption[]
  qualifications: SelectOption[]
  countries: SelectOption[]
}

const yesNo: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

const bodyRanges: { key: RangeKey; label: string }[] = [
  { key: 'age', label: 'Age' },
  { key: 'height', label: 'Height (cm)' },
  { key: 'weight', label: 'Weight (kg)' },
]

const performanceRanges: { key: RangeKey; label: string }[] = [
  { key: 'maxSpeed', label: 'Max speed (m/s)' },
  { key: 'broadJump', label: 'Broad jump (cm)' },
  { key: 'test1200', label: '1200 m time (s)' },
  { key: 'cmj', label: 'CMJ (cm)' },
  { key: 'bench1rm', label: 'Bench press 1RM (kg)' },
  { key: 'squat1rm', label: 'Squat 1RM (kg)' },
]

function yn(value: boolean | undefined): string | undefined {
  return value === undefined ? undefined : value ? 'yes' : 'no'
}

function RangeFields({
  items,
  filters,
}: {
  items: { key: RangeKey; label: string }[]
  filters: Filters
}): React.JSX.Element {
  return (
    <>
      {items.map(({ key, label }) => (
        <fieldset key={key} className="flex flex-col gap-2xs">
          <legend className="text-label">{label}</legend>
          <div className="grid grid-cols-2 gap-xs">
            <TextField
              name={`${key}Min`}
              label="From"
              type="number"
              defaultValue={filters.ranges[key]?.min?.toString()}
            />
            <TextField
              name={`${key}Max`}
              label="To"
              type="number"
              defaultValue={filters.ranges[key]?.max?.toString()}
            />
          </div>
        </fieldset>
      ))}
    </>
  )
}

/** The filter column of the players directory. A plain GET form; choosing an option applies it, typed values on Enter. */
export function PlayerFilters({ filters, positions, skills, qualifications, countries }: Props): React.JSX.Element {
  const usedRanges = (keys: RangeKey[]): boolean => keys.some((k) => filters.ranges[k] !== undefined)
  const openPlaying =
    Boolean(filters.primaryPosition || filters.club) || filters.anyPosition.length > 0 || filters.rugbyCode.length > 0
  const openEligibility =
    filters.nationality.length > 0 ||
    filters.eligible.length > 0 ||
    filters.qualification.length > 0 ||
    filters.capped !== undefined
  const openSkills = filters.skills.length > 0
  const openAvailability =
    Boolean(filters.contractFrom || filters.contractTo) ||
    [filters.keenToRelocate, filters.retired, filters.brandPartnership].some((v) => v !== undefined)

  return (
    <ListingFilterForm action={routes.players}>
      <TextField name="q" label="Search" placeholder="Search…" defaultValue={filters.q} />
      <Select
        name="sort"
        label="Sort by"
        defaultValue={filters.sort}
        options={[
          { value: 'newest', label: 'Newest first' },
          { value: 'oldest', label: 'Oldest first' },
        ]}
      />
      <FilterSection title="Position and code" open={openPlaying}>
        <Select
          name="primaryPosition"
          label="Primary position"
          options={positions}
          placeholder="Any"
          defaultValue={filters.primaryPosition}
        />
        <CheckboxFilter
          name="anyPosition"
          title="Any position"
          options={positions}
          selected={filters.anyPosition}
          scroll
        />
        <CheckboxFilter
          name="rugbyCode"
          title="League or union"
          selected={filters.rugbyCode}
          options={[
            { value: 'LEAGUE_ONLY', label: 'League only' },
            { value: 'UNION_ONLY', label: 'Union only' },
            { value: 'BOTH', label: 'Both' },
          ]}
        />
        <TextField name="club" label="Current club" defaultValue={filters.club} />
      </FilterSection>
      <FilterSection title="Eligibility" open={openEligibility}>
        <Select
          name="nationality"
          label="Nationality"
          options={countries}
          multiple
          defaultValue={filters.nationality}
        />
        <Select
          name="eligible"
          label="Eligible to play for"
          options={countries}
          multiple
          defaultValue={filters.eligible}
        />
        <Select name="capped" label="Capped" options={yesNo} placeholder="Any" defaultValue={yn(filters.capped)} />
        <CheckboxFilter
          name="qualification"
          title="Qualification"
          options={qualifications}
          selected={filters.qualification}
        />
      </FilterSection>
      <FilterSection title="Age, height and weight" open={usedRanges(bodyRanges.map((r) => r.key))}>
        <RangeFields items={bodyRanges} filters={filters} />
      </FilterSection>
      <FilterSection title="Strength and conditioning" open={usedRanges(performanceRanges.map((r) => r.key))}>
        <RangeFields items={performanceRanges} filters={filters} />
      </FilterSection>
      <FilterSection title="Skills" open={openSkills}>
        <CheckboxFilter name="skills" title="Skills" options={skills} selected={filters.skills} scroll />
        <Checkbox name="skillsMode" value="all" defaultSelected={filters.skillsMode === 'all'}>
          Player must have all the chosen skills
        </Checkbox>
      </FilterSection>
      <FilterSection title="Availability" open={openAvailability}>
        <TextField name="contractFrom" label="Contract ends from" type="date" defaultValue={filters.contractFrom} />
        <TextField name="contractTo" label="Contract ends to" type="date" defaultValue={filters.contractTo} />
        <Select
          name="keenToRelocate"
          label="Keen to relocate"
          options={yesNo}
          placeholder="Any"
          defaultValue={yn(filters.keenToRelocate)}
        />
        <Select name="retired" label="Retired" options={yesNo} placeholder="Any" defaultValue={yn(filters.retired)} />
        <Select
          name="brandPartnership"
          label="Open to brand partnerships"
          options={yesNo}
          placeholder="Any"
          defaultValue={yn(filters.brandPartnership)}
        />
      </FilterSection>
    </ListingFilterForm>
  )
}

export function NoPlayers(): React.JSX.Element {
  return (
    <div className="bg-surface flex flex-col items-center gap-sm p-xl text-center">
      <p className="text-h4">No players match your filters</p>
      <Link href={routes.players} className="text-link">
        Clear filters
      </Link>
    </div>
  )
}
