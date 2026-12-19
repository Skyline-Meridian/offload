import type { MetadataRoute } from 'next'
import { connection } from 'next/server'

import { env } from '@/server/env'

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection()
  const base = env.APP_URL.replace(/\/$/, '')
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard',
          '/api',
          '/messages',
          '/files',
          '/billing',
          '/accept-invite',
          '/accept-terms',
          '/confirm-email',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
