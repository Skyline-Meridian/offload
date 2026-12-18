'use client'

import { useState } from 'react'

import { OrganisationSelect } from '@/components/forms/organisation-select'
import { TextField } from '@/components/ui/input'

/** The value of the list entry that means "it is not on Offload". It is never sent to the server. */
const NOT_LISTED = '__not-listed'

type Props = {
  /** The field that receives the id of the chosen organisation (empty when a name is typed). */
  idName: string
  /** The field that receives the typed name (only present while "not on Offload" is chosen). */
  textName: string
  label: string
  type: 'CLUB' | 'UNION' | 'INSTITUTION'
  /** What is saved: an organisation on Offload, or a typed name. */
  id?: string
  name?: string
  text?: string
  errors?: readonly string[]
  hint?: string
}

const defaultHint = 'Not in the list? Choose "Not on Offload" and type the name.'

/**
 * Pick one of the organisations registered on Offload from a dropdown or, when it is not there, choose "Not on
 * Offload" and type its name. Only one of the two is sent.
 */
export function OrganisationOrText({
  idName,
  textName,
  label,
  type,
  id = '',
  name = '',
  text = '',
  errors,
  hint = defaultHint,
}: Props): React.JSX.Element {
  const [choice, setChoice] = useState(id || (text ? NOT_LISTED : ''))
  const typing = choice === NOT_LISTED
  return (
    <div className="flex flex-col gap-xs">
      <input type="hidden" name={idName} value={typing ? '' : choice} />
      <OrganisationSelect
        label={label}
        type={type}
        defaultOption={id ? { id, name, city: null } : undefined}
        defaultValue={id ? undefined : text ? NOT_LISTED : undefined}
        extraOptions={[{ value: NOT_LISTED, label: 'Not on Offload (type the name)' }]}
        hint={hint}
        onValueChange={setChoice}
      />
      {typing ? <TextField name={textName} label={`${label} name`} defaultValue={text} errors={errors} /> : null}
    </div>
  )
}
