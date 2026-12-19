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
  /** The years offered by "Contract end year" (see `contractYearChoices`). */
  contractYears: number[]
}

const yesNo: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

const ageRange: { key: RangeKey; label: string }[] = [{ key: 'age', label: 'Age' }]

const strengthRanges: { key: RangeKey; label: string }[] = [
  { key: 'height', label: 'Height (cm)' },
  { key: 'weight', label: 'Weight (kg)' },
  { key: 'maxSpeed', label: 'Max speed (m/s)' },
  { key: 'broadJump', label: 'Broad jump (cm)' },
  { key: 'test1200', label: '1200 m test (s)' },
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

function YesNoSelect({
  name,
  label,
  value,
}: {
  name: string
  label: string
  value: boolean | undefined
}): React.JSX.Element {
  return <Select name={name} label={label} options={yesNo} placeholder="Any" defaultValue={yn(value)} />
}

/**
 * The filter column of the players directory. A plain GET form; choosing an option applies it, typed values on Enter.
 * Search, sort, age and current club are always shown; the rest is grouped in sections that open when one of their
 * filters is in use.
 */
export function PlayerFilters({
  filters,
  positions,
  skills,
  qualifications,
  countries,
  contractYears,
}: Props): React.JSX.Element {
  const usedRanges = (keys: RangeKey[]): boolean => keys.some((k) => filters.ranges[k] !== undefined)
  const openStrength = usedRanges(strengthRanges.map((r) => r.key))
  const openCountryAndPosition =
    filters.nationality.length > 0 ||
    filters.eligible.length > 0 ||
    Boolean(filters.primaryPosition) ||
    filters.anyPosition.length > 0
  const openEligibility =
    filters.qualification.length > 0 || filters.capped !== undefined || filters.rugbyCode.length > 0
  const openAcademics = filters.academicInterest !== undefined || filters.graduated !== undefined
  const openAvailability =
    filters.contractYear !== undefined ||
    [filters.retired, filters.keenToRelocate, filters.brandPartnership].some((v) => v !== undefined)
  const openSkills = filters.skills.length > 0
  const years: SelectOption[] = contractYears.map((y) => ({ value: String(y), label: String(y) }))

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
      <RangeFields items={ageRange} filters={filters} />
      <TextField name="club" label="Current club" defaultValue={filters.club} />

      <FilterSection title="Strength and conditioning" open={openStrength}>
        <RangeFields items={strengthRanges} filters={filters} />
      </FilterSection>
      <FilterSection title="Country and position" open={openCountryAndPosition}>
        <Select
          name="nationality"
          label="Nationality"
          options={countries}
          multiple
          defaultValue={filters.nationality}
        />
        <Select
          name="eligible"
          label="Eligible countries"
          options={countries}
          multiple
          defaultValue={filters.eligible}
        />
        <Select
          name="primaryPosition"
          label="Primary position"
          options={positions}
          placeholder="Any"
          defaultValue={filters.primaryPosition}
        />
        <CheckboxFilter
          name="anyPosition"
          title="All positions"
          options={positions}
          selected={filters.anyPosition}
          scroll
        />
      </FilterSection>
      <FilterSection title="Eligibility" open={openEligibility}>
        <CheckboxFilter
          name="qualification"
          title="Player qualification"
          options={qualifications}
          selected={filters.qualification}
        />
        <YesNoSelect name="capped" label="Are you capped?" value={filters.capped} />
        <CheckboxFilter
          name="rugbyCode"
          title="Are you a league or union player?"
          selected={filters.rugbyCode}
          options={[
            { value: 'LEAGUE_ONLY', label: 'League only' },
            { value: 'UNION_ONLY', label: 'Union only' },
            { value: 'BOTH', label: 'Both' },
          ]}
        />
      </FilterSection>
      <FilterSection title="Academics" open={openAcademics}>
        <YesNoSelect name="academicInterest" label="Do you have academic interests?" value={filters.academicInterest} />
        <YesNoSelect name="graduated" label="Have you graduated?" value={filters.graduated} />
      </FilterSection>
      <FilterSection title="Availability" open={openAvailability}>
        <Select
          name="contractYear"
          label="Contract end year"
          options={years}
          placeholder="Any"
          defaultValue={filters.contractYear?.toString()}
        />
        <YesNoSelect name="retired" label="Retired" value={filters.retired} />
        <YesNoSelect name="keenToRelocate" label="Keen to relocate" value={filters.keenToRelocate} />
        <YesNoSelect
          name="brandPartnership"
          label="Interested in brand partnerships?"
          value={filters.brandPartnership}
        />
      </FilterSection>
      <FilterSection title="Skills" open={openSkills}>
        <CheckboxFilter name="skills" title="Skills" options={skills} selected={filters.skills} scroll />
        <Checkbox name="skillsMode" value="all" defaultSelected={filters.skillsMode === 'all'}>
          Player must have all the chosen skills
        </Checkbox>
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
