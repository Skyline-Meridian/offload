import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ReferenceListEditor } from '@/components/dashboard/reference-list-editor'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { cn } from '@/lib/cn'
import { routes } from '@/lib/routes'
import { referenceLists, referenceNouns, referenceTitles, type ReferenceList } from '@/lib/validation/staff'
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
  const [items, countries] = await Promise.all([listReference(key), key === 'leagues' ? listCountries() : undefined])
  const toEditorItem = (item: (typeof items)[number]) => ({
    id: item.id,
    label: item.label,
    country: item.country ?? '',
    isNew: false,
  })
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

        <ReferenceListEditor
          key={key}
          list={key}
          noun={referenceNouns[key]}
          countries={countries}
          active={items.filter((item) => item.isActive).map(toEditorItem)}
          inactive={items.filter((item) => !item.isActive).map(toEditorItem)}
        />
      </Container>
    </main>
  )
}
