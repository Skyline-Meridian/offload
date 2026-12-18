'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

type Props = {
  /** The cards. Each child must be an `li`. */
  children: React.ReactNode
  /** What the carousel holds, for screen readers and the button names, for example "players". */
  label: string
}

/**
 * A row of cards that scrolls sideways, with previous and next buttons. The buttons only show when there is more
 * than fits. The scrolling itself is native (see `carousel-track` in globals.css).
 */
export function CardCarousel({ children, label }: Props): React.JSX.Element {
  const track = useRef<HTMLUListElement>(null)
  const [canPrevious, setCanPrevious] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const update = useCallback((): void => {
    const element = track.current
    if (!element) return
    setCanPrevious(element.scrollLeft > 1)
    setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const element = track.current
    if (!element) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [update, children])

  function move(direction: 1 | -1): void {
    const element = track.current
    const first = element?.firstElementChild
    if (!element || !(first instanceof HTMLElement)) return
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0
    element.scrollBy({ left: direction * (first.offsetWidth + gap), behavior: 'smooth' })
  }

  return (
    <div className="flex flex-col gap-md" role="region" aria-roledescription="carousel" aria-label={label}>
      <ul ref={track} onScroll={update} className="carousel-track">
        {children}
      </ul>
      {canPrevious || canNext ? (
        <div className="flex items-center justify-center gap-sm">
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Previous ${label}`}
            isDisabled={!canPrevious}
            onPress={() => move(-1)}
          >
            <Icon icon={ChevronLeft} size="sm" />
          </Button>
          <Button variant="ghost" size="sm" aria-label={`Next ${label}`} isDisabled={!canNext} onPress={() => move(1)}>
            <Icon icon={ChevronRight} size="sm" />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
