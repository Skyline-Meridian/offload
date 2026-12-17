'use client'

import { useEffect } from 'react'

/**
 * Asks for another page of a staff list in the background, so the server has that page's data ready when the person
 * gets there. Nothing is shown and the answer is not used.
 */
export function PrefetchPage({ href }: { href: string }): null {
  useEffect(() => {
    const controller = new AbortController()
    fetch(href, { credentials: 'same-origin', signal: controller.signal, priority: 'low' }).catch(() => undefined)
    return () => controller.abort()
  }, [href])
  return null
}
