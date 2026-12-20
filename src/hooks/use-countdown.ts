'use client'

import { useEffect, useState } from 'react'

/**
 * Counts down whole seconds from the number the server gave. The count restarts when the server gives a new number
 * (after a change was saved and the page refreshed). Measured against the clock, so a busy tab does not fall behind.
 */
export function useCountdown(seconds: number): number {
  const [remaining, setRemaining] = useState(seconds)
  const [startedFrom, setStartedFrom] = useState(seconds)
  if (startedFrom !== seconds) {
    setStartedFrom(seconds)
    setRemaining(seconds)
  }
  useEffect(() => {
    if (seconds <= 0) return
    const deadline = Date.now() + seconds * 1000
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [seconds])
  return remaining
}
