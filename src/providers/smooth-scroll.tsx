'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

function isScrollLocked() {
  const { body, documentElement } = document
  return (
    body.style.overflow === 'hidden' ||
    documentElement.style.overflow === 'hidden' ||
    body.hasAttribute('data-scroll-locked')
  )
}

export function SmoothScroll() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname.startsWith('/messages')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lenis = new Lenis({
      autoRaf: true,
      allowNestedScroll: true,
      lerp: 0.12,
      virtualScroll: () => !isScrollLocked(),
    })

    return () => lenis.destroy()
  }, [pathname])

  return null
}
