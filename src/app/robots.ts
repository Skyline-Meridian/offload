import type { MetadataRoute } from 'next'

import { env } from '@/server/env'

export default function robots(): MetadataRoute.Robots {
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
