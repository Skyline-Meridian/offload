import 'server-only'

import { randomUUID } from 'node:crypto'

import { csvLine, withBom } from '@/lib/csv'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { routes } from '@/lib/routes'
import { parseUserFilters } from '@/lib/validation/staff-filters'
import { userWhere } from '@/server/dal/staff-users'
import { db } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { notify } from '@/server/notify'
import { buildZip, type ZipEntry } from '@/server/services/exports/zip'
import { storage } from '@/server/storage'

const EXPORT_DIR = 'private/exports'

async function saveExport(ownerId: string, extension: 'zip' | 'csv', mimeType: string, data: Buffer): Promise<string> {
  const id = randomUUID()
  const key = `${EXPORT_DIR}/${id}.${extension}`
  await storage.write('content', key, data, mimeType)
  await db.file.create({
    data: { id, purpose: 'EXPORT', status: 'READY', bucket: 'content', key, mimeType, sizeBytes: data.length, ownerId },
  })
  return id
}

const extensionOf = (mime: string): string =>
  ({ 'application/pdf': 'pdf', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' })[mime] ?? 'bin'

/** The user's data as JSON, plus their files, in one zip (GEN-9.2). The user gets a link by email. */
export async function buildUserDataExport(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      status: true,
      dateOfBirth: true,
      nationalities: true,
      personalPhone: true,
      bio: true,
      documentStatus: true,
      termsVersion: true,
      termsAcceptedAt: true,
      isNewsletterOptedIn: true,
      createdAt: true,
      playerProfile: {
        include: {
          countries: true,
          ageGroups: true,
          qualifications: true,
          skills: true,
          clubHistory: true,
          achievements: true,
          featuredVideos: true,
        },
      },
      memberships: {
        select: { status: true, source: true, createdAt: true, organisation: { select: { name: true, type: true } } },
      },
      notifications: { select: { type: true, subjectName: true, createdAt: true, readAt: true } },
      consents: { select: { categories: true, policyVersion: true, createdAt: true } },
    },
  })
  if (!user || user.status === 'DELETED') return

  const [applications, parties, files] = await Promise.all([
    db.application.findMany({
      where: { player: { userId } },
      select: {
        status: true,
        note: true,
        createdAt: true,
        offer: { select: { title: true, organisation: { select: { name: true } } } },
      },
    }),
    db.conversationParty.findMany({
      where: { userId },
      select: {
        conversation: {
          select: {
            id: true,
            createdAt: true,
            messages: { orderBy: { createdAt: 'asc' }, select: { senderUserId: true, body: true, createdAt: true } },
          },
        },
      },
    }),
    db.file.findMany({
      where: { ownerId: userId, status: 'READY', purpose: { in: ['PROFILE_PICTURE', 'IDENTITY_DOCUMENT', 'CV'] } },
      select: { id: true, purpose: true, bucket: true, key: true, variants: true, mimeType: true },
    }),
  ])
  const conversations = parties.map((p) => ({
    id: p.conversation.id,
    startedAt: p.conversation.createdAt,
    messages: p.conversation.messages.map((m) => ({
      from: m.senderUserId === userId ? 'you' : 'the other person',
      body: m.body,
      sentAt: m.createdAt,
    })),
  }))

  const entries: ZipEntry[] = [
    {
      name: 'data.json',
      data: Buffer.from(JSON.stringify({ exportedAt: new Date(), user, applications, conversations }, null, 2), 'utf8'),
    },
  ]
  for (const file of files) {
    try {
      const bucket = file.bucket === 'content' ? 'content' : 'uploads'
      const hasVariants = file.variants.length > 0
      const data = await storage.read(bucket, hasVariants ? `${file.key}/${file.variants.at(-1)}.webp` : file.key)
      entries.push({
        name: `files/${file.purpose.toLowerCase()}-${file.id}.${extensionOf(hasVariants ? 'image/webp' : file.mimeType)}`,
        data,
      })
    } catch {
      // A missing stored file is left out; the data export is still complete.
    }
  }

  const id = await saveExport(userId, 'zip', 'application/zip', buildZip(entries))
  await db.$transaction((tx) =>
    sendEmail(tx, {
      type: 'account.export-ready',
      to: user.email,
      userId,
      variables: { firstName: user.firstName ?? 'there', link: `${env.APP_URL}${routes.file(id)}` },
    }),
  )
}

const csvHeader = ['Name', 'Role', 'Organisation type', 'Email', 'Verification', 'Newsletter']

/** The users list as a CSV file with the same filters the staff member had on screen (ADM-7.6). */
export async function buildUsersCsv(requestedById: string, filters: Record<string, string>): Promise<void> {
  const where = userWhere(parseUserFilters(filters))
  let text = csvLine(csvHeader)
  let cursor: string | undefined
  for (;;) {
    const rows = await db.user.findMany({
      where,
      orderBy: { id: 'asc' },
      take: 1000,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        documentStatus: true,
        isNewsletterOptedIn: true,
        memberships: {
          where: { status: { in: ['PENDING', 'ACTIVE'] } },
          take: 1,
          select: { organisation: { select: { type: true } } },
        },
      },
    })
    for (const r of rows) {
      const type = r.memberships[0]?.organisation.type
      text += csvLine([
        [r.firstName, r.lastName].filter(Boolean).join(' '),
        r.role,
        type ? ORG_TYPE_LABELS[type as OrgTypeKey] : '',
        r.email,
        r.documentStatus,
        r.isNewsletterOptedIn ? 'Yes' : 'No',
      ])
    }
    if (rows.length < 1000) break
    cursor = rows.at(-1)?.id
  }
  const id = await saveExport(requestedById, 'csv', 'text/csv', withBom(text))
  await db.$transaction((tx) =>
    notify(tx, {
      userIds: [requestedById],
      type: 'export.ready',
      linkPath: routes.file(id),
      subjectName: 'Users export',
    }),
  )
}
