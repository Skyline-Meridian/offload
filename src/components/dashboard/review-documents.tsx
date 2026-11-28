import Image from 'next/image'

import { routes } from '@/lib/routes'
import type { ReviewDocument } from '@/lib/view-models/staff'

/** Documents shown inside the dashboard: images inline, PDFs in a sandboxed frame with no scripts (ADM-6.3). Every opening is audited by the files route. */
export function ReviewDocuments({ documents }: { documents: ReviewDocument[] }): React.JSX.Element {
  if (documents.length === 0) return <p className="text-body">No document was sent.</p>
  return (
    <ul className="flex flex-col gap-md">
      {documents.map((doc) => (
        <li key={doc.fileId} className="flex flex-col gap-xs">
          <h3 className="text-h5">{doc.label}</h3>
          {doc.mimeType === 'application/pdf' ? (
            <iframe
              src={routes.file(doc.fileId)}
              title={doc.label}
              sandbox=""
              className="border-thin border-border aspect-video w-full"
            />
          ) : (
            <div className="border-thin border-border relative aspect-video w-full">
              <Image src={routes.file(doc.fileId)} alt={doc.label} fill unoptimized className="object-contain" />
            </div>
          )}
          <a href={routes.file(doc.fileId)} target="_blank" rel="noreferrer" className="text-link">
            Open in a new tab
          </a>
        </li>
      ))}
    </ul>
  )
}
