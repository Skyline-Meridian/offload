'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState } from 'react'

import { TestimonialCard } from '@/components/content/testimonial-card'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

type Testimonial = { name: string; role: string; quote: string; image: string }

/**
 * The testimonials. On a large screen all of them are side by side. On a small screen one is shown at a time and
 * the others are a swipe, a button or a dot away. The slides scroll natively (scroll snapping), so it works by touch,
 * trackpad and keyboard; the buttons and dots only move that scroll.
 */
export function TestimonialCarousel({ items }: { items: readonly Testimonial[] }): React.JSX.Element {
  const list = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)

  function show(index: number): void {
    const slide = list.current?.children[index]
    if (list.current && slide instanceof HTMLElement)
      list.current.scrollTo({ left: slide.offsetLeft, behavior: 'smooth' })
  }

  function updateActive(): void {
    const element = list.current
    if (!element) return
    let nearest = 0
    let distance = Infinity
    Array.from(element.children).forEach((child, index) => {
      if (!(child instanceof HTMLElement)) return
      const d = Math.abs(child.offsetLeft - element.scrollLeft)
      if (d < distance) {
        distance = d
        nearest = index
      }
    })
    setActive(nearest)
  }

  return (
    <div className="flex flex-col gap-md" role="region" aria-roledescription="carousel" aria-label="Testimonials">
      <ul
        ref={list}
        onScroll={updateActive}
        className="no-scrollbar relative flex snap-x items-start lg:items-stretch snap-mandatory gap-md overflow-x-auto lg:grid lg:grid-cols-3 lg:overflow-visible"
      >
        {items.map((t, index) => (
          <li
            key={t.name}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${items.length}`}
            className="w-full shrink-0 snap-start lg:w-auto lg:shrink"
          >
            <TestimonialCard quote={t.quote} name={t.name} role={t.role} image={t.image} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-center gap-sm lg:hidden">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Previous testimonial"
          isDisabled={active === 0}
          onPress={() => show(active - 1)}
        >
          <Icon icon={ChevronLeft} size="sm" />
        </Button>
        <ul className="flex items-center gap-xs">
          {items.map((t, index) => (
            <li key={t.name}>
              <button
                type="button"
                aria-label={`Show testimonial ${index + 1}`}
                aria-current={index === active ? 'true' : undefined}
                onClick={() => show(index)}
                className={cn(
                  'size-xs transition-fast cursor-pointer rounded-full',
                  index === active ? 'bg-accent' : 'bg-text-light',
                )}
              />
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Next testimonial"
          isDisabled={active === items.length - 1}
          onPress={() => show(active + 1)}
        >
          <Icon icon={ChevronRight} size="sm" />
        </Button>
      </div>
    </div>
  )
}
