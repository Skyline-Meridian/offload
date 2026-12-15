'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { DomainError } from '@/lib/errors'
import type { FormState } from '@/lib/form-state'
import { messages } from '@/lib/messages'
import { loginWithNext, routes } from '@/lib/routes'
import { runAsUser } from '@/server/context'
import { getViewer } from '@/server/dal/viewer'
import { errorInfo, log } from '@/server/log'
import { canManageBrandPlayers, canRespondToBrands, isBrandManager } from '@/server/policies/brands'
import { addPlayerToBrand, answerBrandRequest, removeBrandLink } from '@/server/services/brand-links'

const id = z.uuid()

/** A brand manager adds a player. The player is asked to accept. */
export async function addToBrand(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.players))
  const playerId = id.safeParse(formData.get('playerId'))
  if (!playerId.success) return { status: 'error', message: messages.genericError }
  if (!isBrandManager(viewer)) return { status: 'error', message: messages.notAllowed }
  if (!canManageBrandPlayers(viewer))
    return { status: 'error', message: 'You need a subscription to add players to your brand.' }
  try {
    await runAsUser(viewer.user.id, viewer.role, () => addPlayerToBrand(viewer, playerId.data))
  } catch (error) {
    if (error instanceof DomainError) return { status: 'error', message: error.message }
    log.error('add to brand failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  revalidatePath(routes.player(playerId.data))
  revalidatePath(routes.brandPlayers)
  return { status: 'ok', message: 'The player has been asked to confirm.' }
}

/** A player accepts or declines the request of a brand. */
export async function answerBrand(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.myBrands))
  const organisationId = id.safeParse(formData.get('organisationId'))
  const decision = formData.get('decision')
  if (!organisationId.success || (decision !== 'accept' && decision !== 'decline'))
    return { status: 'error', message: messages.genericError }
  if (!canRespondToBrands(viewer)) return { status: 'error', message: messages.notAllowed }
  try {
    await runAsUser(viewer.user.id, viewer.role, () =>
      answerBrandRequest(viewer, organisationId.data, decision === 'accept'),
    )
  } catch (error) {
    if (error instanceof DomainError) return { status: 'error', message: error.message }
    log.error('answer brand request failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  revalidatePath(routes.myBrands)
  return { status: 'ok', message: decision === 'accept' ? 'The brand is added to your profile.' : 'Request declined.' }
}

/** A player or a brand manager ends a link (a request or an accepted link). */
export async function removeLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.myBrands))
  const playerId = id.safeParse(formData.get('playerId'))
  const organisationId = id.safeParse(formData.get('organisationId'))
  const allowed = canRespondToBrands(viewer) ? organisationId.success : isBrandManager(viewer) && playerId.success
  if (!allowed) return { status: 'error', message: messages.notAllowed }
  try {
    await runAsUser(viewer.user.id, viewer.role, () =>
      removeBrandLink(viewer, {
        playerId: playerId.success ? playerId.data : undefined,
        organisationId: organisationId.success ? organisationId.data : undefined,
      }),
    )
  } catch (error) {
    if (error instanceof DomainError) return { status: 'error', message: error.message }
    log.error('remove brand link failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  revalidatePath(routes.myBrands)
  revalidatePath(routes.brandPlayers)
  if (playerId.success) revalidatePath(routes.player(playerId.data))
  return { status: 'ok', message: 'Removed.' }
}
