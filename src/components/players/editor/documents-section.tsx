'use client'

import { saveCv, saveSocial } from '@/actions/player'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { UploadField } from '@/components/forms/upload-field'
import { SectionCard } from '@/components/players/editor/section-card'
import type { EditorData } from '@/components/players/editor/types'
import { TextField } from '@/components/ui/input'
import { useSection } from '@/hooks/use-section'

const networks: { name: keyof EditorData['social']; label: string }[] = [
  { name: 'instagramUrl', label: 'Instagram' },
  { name: 'youtubeUrl', label: 'YouTube' },
  { name: 'linkedinUrl', label: 'LinkedIn' },
  { name: 'facebookUrl', label: 'Facebook' },
  { name: 'xUrl', label: 'X' },
]

export function SocialSection({ data }: { data: EditorData['social'] }): React.JSX.Element {
  const { state, formAction, errors } = useSection(saveSocial)
  return (
    <SectionCard id="social" title="Social media">
      <form action={formAction} className="flex flex-col gap-md" noValidate>
        <FormMessage state={state} />
        {networks.map((n) => (
          <TextField
            key={n.name}
            name={n.name}
            label={n.label}
            defaultValue={data[n.name]}
            errors={errors(n.name)}
            hint="A handle or a link."
          />
        ))}
        <SubmitButton className="self-start">Save</SubmitButton>
      </form>
    </SectionCard>
  )
}

/** The CV. The identity document is on the verification panel beside the profile. */
export function DocumentsSection({ cvFileId }: { cvFileId: string }): React.JSX.Element {
  const cv = useSection(saveCv)
  return (
    <SectionCard id="documents" title="Documents">
      <form action={cv.formAction} className="flex flex-col gap-sm">
        <FormMessage state={cv.state} />
        <UploadField
          name="cvFileId"
          label="CV"
          purpose="CV"
          defaultFileId={cvFileId}
          hint="PDF, up to 10 MB."
          errors={cv.errors('cvFileId')}
        />
        <SubmitButton className="self-start" size="sm">
          Save CV
        </SubmitButton>
      </form>
    </SectionCard>
  )
}
