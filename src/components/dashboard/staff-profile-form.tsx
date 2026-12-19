'use client'

import { saveOwnProfile } from '@/actions/account'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { UploadField } from '@/components/forms/upload-field'
import { SectionCard } from '@/components/players/editor/section-card'
import { TextField } from '@/components/ui/input'
import { useSection } from '@/hooks/use-section'

type Props = {
  data: { firstName: string; lastName: string; personalPhone: string; profilePictureId: string }
}

/** A staff member's own profile: name, phone and picture. */
export function StaffProfileForm({ data }: Props): React.JSX.Element {
  const { state, formAction, errors } = useSection(saveOwnProfile)
  return (
    <SectionCard id="identity" title="About you">
      <form action={formAction} className="flex flex-col gap-md" noValidate>
        <FormMessage state={state} />
        <div className="grid gap-md md:grid-cols-2">
          <TextField
            name="firstName"
            label="First name"
            defaultValue={data.firstName}
            isRequired
            errors={errors('firstName')}
          />
          <TextField
            name="lastName"
            label="Last name"
            defaultValue={data.lastName}
            isRequired
            errors={errors('lastName')}
          />
        </div>
        <TextField
          name="personalPhone"
          label="Phone number"
          type="tel"
          defaultValue={data.personalPhone}
          errors={errors('personalPhone')}
        />
        <UploadField
          name="profilePictureId"
          label="Profile picture"
          purpose="PROFILE_PICTURE"
          defaultFileId={data.profilePictureId}
          hint="JPEG, PNG, WebP, HEIC or AVIF, up to 2 MB."
          errors={errors('profilePictureId')}
        />
        <SubmitButton className="self-start">Save</SubmitButton>
      </form>
    </SectionCard>
  )
}
