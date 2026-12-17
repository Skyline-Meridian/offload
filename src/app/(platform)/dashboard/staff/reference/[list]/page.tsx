import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { saveReferenceAction } from '@/actions/staff'
import { ActionForm, FormTextField } from '@/components/forms/action-form'
import { ReferenceListEditor } from '@/components/dashboard/reference-list-editor'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/cn'
import { routes } from '@/lib/routes'
import { referenceLists, referenceTitles, type ReferenceList } from '@/lib/validation/staff'
import { listCountries, listReference } from '@/server/dal/staff-reference'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Reference data' }

export default async function ReferencePage({
  params,
}: {
  params: Promise<{ list: string }>
}): Promise<React.JSX.Element> {
  await requirePermission('reference.manage')
  const { list } = await params
  if (!(referenceLists as readonly string[]).includes(list)) notFound()
  const key = list as ReferenceList
  const [items, countries] = await Promise.all([listReference(key), key === 'leagues' ? listCountries() : []])
  return (
    <main>
      <PageHeader title="Reference data" eyebrow="Staff">
        Retiring an entry hides it from new choices. People who already chose it keep it.
      </PageHeader>
      <Container className="flex flex-col gap-md py-xl">
        <nav aria-label="Lists">
          <ul className="flex flex-wrap gap-md">
            {referenceLists.map((l) => (
              <li key={l}>
                <Link
                  href={routes.staff.reference(l)}
                  aria-current={l === key ? 'page' : undefined}
                  className={cn('text-button', l === key ? 'text-accent' : 'text-heading')}
                >
                  {referenceTitles[l]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {key === 'leagues' ? (
          <ReferenceListEditor
            list={key}
            noun="league"
            countries={countries}
            active={items
              .filter((item) => item.isActive)
              .map((item) => ({ id: item.id, label: item.label, country: item.country ?? '', isNew: false }))}
            inactive={items
              .filter((item) => !item.isActive)
              .map((item) => ({ id: item.id, label: item.label, country: item.country ?? '', isNew: false }))}
          />
        ) : null}

        {key === 'leagues' ? null : (
          <>
            <Card as="section">
              <h2 className="text-h4">Add to {referenceTitles[key].toLowerCase()}</h2>
              <ActionForm
                action={saveReferenceAction}
                submitLabel="Add"
                hidden={{ list: key, isNew: 'true' }}
                className="md:flex-row md:items-end"
              >
                <FormTextField name="id" label="Id (lower case, no spaces)" isRequired />
                <FormTextField name="label" label="Label" isRequired />
                <FormTextField
                  name="sortOrder"
                  label="Sort order"
                  type="number"
                  defaultValue={String((items.at(-1)?.sortOrder ?? 0) + 10)}
                  isRequired
                />
                <Checkbox name="isActive" defaultSelected>
                  Active
                </Checkbox>
              </ActionForm>
            </Card>

            <ul className="flex flex-col gap-sm">
              {items.map((item) => (
                <li key={item.id}>
                  <Card>
                    <ActionForm
                      action={saveReferenceAction}
                      submitLabel="Save"
                      size="sm"
                      hidden={{ list: key, isNew: 'false', id: item.id }}
                      className="md:flex-row md:items-end"
                    >
                      <FormTextField name="label" label={`Label (${item.id})`} defaultValue={item.label} isRequired />
                      <FormTextField
                        name="sortOrder"
                        label="Sort order"
                        type="number"
                        defaultValue={String(item.sortOrder)}
                        isRequired
                      />
                      <Checkbox name="isActive" defaultSelected={item.isActive}>
                        Active
                      </Checkbox>
                    </ActionForm>
                  </Card>
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </main>
  )
}
