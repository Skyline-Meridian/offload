import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { getViewer } from '@/server/dal/viewer'

/** Anyone who is not staff gets a 404, so the area is not advertised (ADM-4.1). */
async function StaffOnly({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer?.isStaff) notFound()
  return <>{children}</>
}

export default function StaffLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <StaffOnly>{children}</StaffOnly>
    </Suspense>
  )
}
