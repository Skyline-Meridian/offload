'use client'

import { saveManagerIdentity } from '@/actions/organisation'
import { IdentitySection } from '@/components/players/editor/identity-section'
import type { EditorData, EditorReference } from '@/components/players/editor/types'

type Props = {
  identity: EditorData['identity']
  reference: EditorReference
}

/** A manager's own details. The identity document and email status sit beside it, in the verification panel. */
export function ManagerProfile({ identity, reference }: Props): React.JSX.Element {
  return <IdentitySection data={identity} reference={reference} action={saveManagerIdentity} />
}
