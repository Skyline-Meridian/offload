import 'server-only'

import { billing } from '@/server/jobs/billing'
import { billingReconciliation } from '@/server/jobs/billing-reconciliation'
import { billingRetention } from '@/server/jobs/billing-retention'
import { cleanup } from '@/server/jobs/cleanup'
import { newsletterSync } from '@/server/jobs/newsletter-sync'
import { offerExpiry } from '@/server/jobs/offer-expiry'
import { staffSummary } from '@/server/jobs/staff-summary'
import { unverifiedAccounts } from '@/server/jobs/unverified-accounts'

export type Job = () => Promise<Record<string, number | string | boolean>>

/** Every scheduled job the web app can run. Each one works from the current state, so running it twice is safe. */
export const jobs: Record<string, Job> = {
  cleanup,
  'newsletter-sync': newsletterSync,
  'offer-expiry': offerExpiry,
  'staff-summary': staffSummary,
  'unverified-accounts': unverifiedAccounts,
  billing,
  'billing-reconciliation': billingReconciliation,
  'billing-retention': billingRetention,
}

export function isJobName(name: string): boolean {
  return Object.hasOwn(jobs, name)
}
