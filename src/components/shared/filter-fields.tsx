import { Checkbox } from '@/components/ui/checkbox'
import type { SelectOption } from '@/components/ui/select'
import { cn } from '@/lib/cn'

/** A filter block with a title above it, as in the WordPress filter column. */
export function FilterGroup({
  title,
  children,
  className,
  titleStyle = 'heading',
}: {
  title: string
  children: React.ReactNode
  className?: string
  /** `label` looks like the label of a text field or a select, so a list of checkboxes sits in line with them. */
  titleStyle?: 'heading' | 'label'
}): React.JSX.Element {
  return (
    <fieldset className={cn('flex min-w-0 flex-col', titleStyle === 'label' ? 'gap-2xs' : 'gap-xs', className)}>
      <legend className={titleStyle === 'label' ? 'text-label mb-2xs' : 'text-h5 mb-xs'}>{title}</legend>
      {children}
    </fieldset>
  )
}

/** A list of checkboxes that send the same name once for each ticked option. Long lists scroll inside the block. */
export function CheckboxFilter({
  name,
  title,
  options,
  selected,
  scroll,
  titleStyle,
}: {
  name: string
  title: string
  options: readonly SelectOption[]
  selected: readonly string[]
  scroll?: boolean
  titleStyle?: 'heading' | 'label'
}): React.JSX.Element {
  return (
    <FilterGroup title={title} titleStyle={titleStyle}>
      <div className={cn('flex flex-col gap-xs', scroll && 'max-h-list overflow-y-auto')}>
        {options.map((option) => (
          <Checkbox
            key={option.value}
            name={name}
            value={option.value}
            defaultSelected={selected.includes(option.value)}
          >
            {option.label}
          </Checkbox>
        ))}
      </div>
    </FilterGroup>
  )
}

/** A collapsible block for the longer filter forms. Open when one of its filters is in use. */
export function FilterSection({
  title,
  open,
  children,
}: {
  title: string
  open?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <details open={open} className="border-border border-t pt-sm">
      <summary className="text-h5 cursor-pointer">{title}</summary>
      <div className="mt-sm flex flex-col gap-md">{children}</div>
    </details>
  )
}
