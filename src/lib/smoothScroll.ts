import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prefersReducedMotion } from './motion'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export function getLenis(): Lenis | null {
  return lenis
}

/**
 * Lenis smooth scroll, driven by the GSAP ticker so ScrollTrigger and
 * Lenis share one clock. Skipped entirely for prefers-reduced-motion
 * (native scrolling, ScrollTrigger still works).
 */
export function useSmoothScroll(): void {
  useEffect(() => {
    if (prefersReducedMotion()) return

    const instance = new Lenis({
      autoRaf: false,
      lerp: 0.085,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
    })
    lenis = instance
    // The loader is still up: hold scrolling until it hands over.
    if (document.documentElement.classList.contains('is-loading')) instance.stop()

    instance.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      lenis = null
    }
  }, [])
}
