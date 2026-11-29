type BarProps = {
  narrow?: boolean
}

/** The orange line under the titles of the WordPress pages. */
export function TitleBar({ narrow }: BarProps): React.JSX.Element {
  return <span className={narrow ? 'bg-accent h-2xs w-2xl' : 'bg-accent h-2xs w-4xl'} aria-hidden="true" />
}

type Props = {
  id: string
  bar?: boolean
  children: React.ReactNode
}

/** A centred section title in capitals with the orange line under it. */
export function SectionTitle({ id, bar = true, children }: Props): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-sm text-center">
      <h2 id={id} className="text-title">
        {children}
      </h2>
      {bar ? <TitleBar /> : null}
    </div>
  )
}
