import type { Metadata } from 'next'

import { publishTermsAction, saveSettingsAction } from '@/actions/staff'
import { ActionForm, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Card } from '@/components/ui/card'
import { MultiSelect } from '@/components/ui/multi-select'
import { formatDate } from '@/lib/format/date'
import { listStaffAccounts } from '@/server/dal/staff-accounts'
import { requirePermission } from '@/server/policies/staff'
import { SUMMARY_RECIPIENTS_KEY } from '@/server/services/admin/settings'
import { getSetting } from '@/server/settings'

export const metadata: Metadata = { title: 'Site settings' }

export default async function StaffSettingsPage(): Promise<React.JSX.Element> {
  await requirePermission('settings.manage')
  const [fromName, fromAddress, supportEmail, termsVersion, termsUpdatedAt, chosenRecipients, staff] =
    await Promise.all([
      getSetting<string>('email.fromName'),
      getSetting<string>('email.fromAddress'),
      getSetting<string>('support.email'),
      getSetting<string>('terms.version'),
      getSetting<string>('terms.updatedAt'),
      getSetting<string[]>(SUMMARY_RECIPIENTS_KEY),
      listStaffAccounts(),
    ])
  // Everyone who can sign in as staff can be chosen. Until a choice is saved, everyone gets the summary.
  const recipientOptions = staff
    .filter((member) => member.status === 'ACTIVE')
    .map((member) => ({
      value: member.id,
      label: `${member.name} · ${member.role === 'ADMINISTRATOR' ? 'Administrator' : 'Offload Admin'} · ${member.email}`,
    }))
  const selectedRecipients = Array.isArray(chosenRecipients)
    ? chosenRecipients.filter((id) => recipientOptions.some((option) => option.value === id))
    : recipientOptions.map((option) => option.value)
  return (
    <main>
      <PageHeader title="Site settings" eyebrow="Administrators" />
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <Card as="section">
          <h2 className="text-h4">Email settings</h2>
          <ActionForm action={saveSettingsAction} submitLabel="Save" guard="valid">
            <FormTextField name="emailFromName" label="Sender name" defaultValue={fromName ?? ''} isRequired />
            <FormTextField
              name="emailFromAddress"
              label="Sender address"
              type="email"
              defaultValue={fromAddress ?? ''}
              isRequired
            />
            <FormTextField
              name="supportEmail"
              label="Support address (contact form messages go here)"
              type="email"
              defaultValue={supportEmail ?? ''}
              isRequired
            />
            <MultiSelect
              name="summaryRecipients"
              label="Who gets the daily summary email"
              options={recipientOptions}
              defaultValue={selectedRecipients}
              placeholder="Nobody"
            />
            <p className="text-hint">
              The summary goes out at 08:00 when something is waiting for review. Only active staff are listed. A person
              who becomes staff later is not added automatically; choose them here. Clear the list to stop the summary.
            </p>
          </ActionForm>
        </Card>
        <Card as="section">
          <h2 className="text-h4">Terms and conditions</h2>
          <p className="text-body">
            Current version: {termsVersion ?? 'none'}
            {termsUpdatedAt ? `, set on ${formatDate(new Date(termsUpdatedAt))}` : ''}. A new version shows everyone a
            banner until they accept it.
          </p>
          <ActionForm
            action={publishTermsAction}
            submitLabel="Publish new version"
            guard="valid"
            confirm="Ask everyone to accept the new terms?"
          >
            <FormTextField name="version" label="New version" isRequired />
          </ActionForm>
        </Card>
      </Container>
    </main>
  )
}
