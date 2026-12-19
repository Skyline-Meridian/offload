import Link from 'next/link'

import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { auditEventLabel } from '@/lib/audit-events'
import { formatDateTime } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import type { AuditRow } from '@/lib/view-models/staff'

/** Audit events, newest first. Used by the audit log and by the timelines on user and organisation pages (ADM-12.3). */
export function AuditTable({ rows, caption }: { rows: AuditRow[]; caption: string }): React.JSX.Element {
  return (
    <StaffTable caption={caption} head={['When', 'Who', 'Event', 'About', 'Details']} empty="No events found">
      {rows.map((e) => (
        <Row key={e.id}>
          <Cell>{formatDateTime(e.createdAt)}</Cell>
          <Cell>
            {e.actorId ? (
              <Link href={routes.staff.user(e.actorId)} className="text-link">
                {e.actorLabel}
              </Link>
            ) : (
              e.actorLabel
            )}
          </Cell>
          <Cell>
            <span title={e.action}>{auditEventLabel(e.action)}</span>
          </Cell>
          <Cell>{e.subjectType}</Cell>
          <Cell>{e.detail}</Cell>
        </Row>
      ))}
    </StaffTable>
  )
}
