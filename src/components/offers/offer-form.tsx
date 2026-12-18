'use client'

import { saveOffer } from '@/actions/offer'
import { FormMessage } from '@/components/forms/form-message'
import { FullAddressField, OFFER_ADDRESS_NAMES } from '@/components/forms/full-address-field'
import { RichTextEditor } from '@/components/forms/rich-text-editor'
import { SubmitButton } from '@/components/forms/submit-button'
import type { AddressData } from '@/components/organisations/editor/types'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { useSection } from '@/hooks/use-section'
import type { OfferEditorData } from '@/lib/view-models/offers'

type Props = {
  offer?: OfferEditorData
  positions: SelectOption[]
  skills: SelectOption[]
  countries: SelectOption[]
  /** The location to start with: the offer's own, or the organisation's address for a new offer. */
  address: AddressData
}

/** Two buttons: "Save draft" and "Publish". A published offer has one: "Save changes". */
export function OfferForm({ offer, positions, skills, countries, address }: Props): React.JSX.Element {
  const { state, formAction, errors } = useSection(saveOffer)
  const isPublished = offer?.status === 'PUBLISHED'
  return (
    <form action={formAction} className="flex flex-col gap-md" noValidate>
      <FormMessage state={state} />
      {offer ? <input type="hidden" name="offerId" value={offer.id} /> : null}
      <div className="grid gap-md md:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={offer?.title} isRequired errors={errors('title')} />
        <Select
          name="paid"
          label="Paid or unpaid"
          placeholder="Choose…"
          required
          defaultValue={offer?.paid}
          options={[
            { value: 'PAID', label: 'Paid' },
            { value: 'UNPAID', label: 'Unpaid' },
          ]}
          errors={errors('paid')}
        />
      </div>
      <RichTextEditor
        name="description"
        label="Description"
        defaultValue={offer?.description}
        errors={errors('description')}
        hint="Up to 5,000 characters."
      />
      <div className="grid items-start gap-md md:grid-cols-2">
        <Select
          name="positionIds"
          label="Positions"
          options={positions}
          multiple
          controlClassName="h-control-tall"
          defaultValue={offer?.positionIds}
          hint="Hold Ctrl (Cmd on a Mac) to choose more than one."
        />
        <Select
          name="skillIds"
          label="Skills"
          options={skills}
          multiple
          controlClassName="h-control-tall"
          defaultValue={offer?.skillIds}
        />
      </div>
      <FullAddressField
        value={address}
        countries={countries}
        label="Location"
        names={OFFER_ADDRESS_NAMES}
        errors={errors}
      />
      <div className="flex flex-wrap gap-sm">
        {isPublished ? (
          <SubmitButton name="intent" value="update">
            Save changes
          </SubmitButton>
        ) : (
          <>
            <SubmitButton variant="ghost" name="intent" value="draft">
              Save draft
            </SubmitButton>
            <SubmitButton name="intent" value="publish">
              Publish
            </SubmitButton>
          </>
        )}
      </div>
    </form>
  )
}
