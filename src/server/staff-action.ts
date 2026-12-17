import 'server-only'

import { revalidatePath, updateTag } from 'next/cache'
import { z } from 'zod'

import { DomainError } from '@/lib/errors'
import { formToObject, type FormState } from '@/lib/form-state'
import type { Permission } from '@/lib/permissions'
import { messages } from '@/lib/messages'
import { runAsUser } from '@/server/context'
import { getViewer, type Viewer } from '@/server/dal/viewer'
import { errorInfo, log } from '@/server/log'
import { STAFF_LISTS_TAG } from '@/server/staff-cache'

function fieldErrorsOf(error: z.ZodError): FormState {
  const flat = z.flattenError(error)
  const message = flat.formErrors[0]
  return { status: 'error', message, fieldErrors: flat.fieldErrors as Record<string, string[] | undefined> }
}

/** Parses form data with a schema. Returns the data or the error state to give back to the form. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  formData: FormData,
  extra: Record<string, unknown> = {},
): { ok: true; data: z.output<S> } | { ok: false; state: FormState } {
  const parsed = schema.safeParse({ ...formToObject(formData), ...extra })
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, state: fieldErrorsOf(parsed.error) }
}

/**
 * Runs a staff action: checks the permission, runs the work as that user (so the audit event and the
 * created-by columns carry them), and turns known failures into messages for the form.
 */
export async function runStaff(
  permission: Permission,
  work: (viewer: Viewer) => Promise<void>,
  done: string = messages.saved,
): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer || !viewer.permissions.has(permission)) return { status: 'error', message: messages.notAllowed }
  return runAs(viewer, work, done)
}

/** The same for actions open to every signed-in user (account settings). */
export async function runUser(
  work: (viewer: Viewer) => Promise<void>,
  done: string = messages.saved,
): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) return { status: 'error', message: messages.notAllowed }
  return runAs(viewer, work, done)
}

async function runAs(viewer: Viewer, work: (viewer: Viewer) => Promise<void>, done: string): Promise<FormState> {
  try {
    await runAsUser(viewer.user.id, viewer.role, () => work(viewer))
  } catch (error) {
    if (error instanceof DomainError) return { status: 'error', message: error.message }
    if (error instanceof z.ZodError) return fieldErrorsOf(error)
    log.error('action failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  revalidatePath('/dashboard', 'layout')
  // The staff lists keep their query results for a short time. After an action they must show the change at once.
  updateTag(STAFF_LISTS_TAG)
  return { status: 'ok', message: done }
}
