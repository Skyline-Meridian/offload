// Registers the outbox handlers and email checks that live outside src/server/outbox-handlers.ts.
// Imported once by worker/index.ts. Add one import per module that has handlers.
import { registerHandler } from '@/server/outbox-handlers'
import { buildUserDataExport, buildUsersCsv } from '@/server/services/exports'
import { registerMessageEmailGuard } from '@/server/services/messaging/email-guard'
import { processFile } from '@/server/services/files/process'

registerHandler('image.process', async ({ fileId }) => processFile(fileId))
registerHandler('export.user-data', async ({ userId }) => buildUserDataExport(userId))
registerHandler('export.users-csv', async ({ requestedById, filters }) => buildUsersCsv(requestedById, filters))
registerMessageEmailGuard()
