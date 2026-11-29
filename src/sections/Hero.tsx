import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { restoreKerning } from '../lib/kerning'
import { EASE, prefersReducedMotion } from '../lib/motion'
import './Hero.css'

gsap.registerPlugin(ScrollTrigger)

const WORDMARK = 'LUNEVAR'

export function Hero() {
  const root = useRef<HTMLElement>(null)

  const wordmark = useRef<HTMLHeadingElement>(null)

  // Per-letter masks drop kerning pairs; put them back once the font is ready.
  useLayoutEffect(() => {
    const el = wordmark.current
    if (!el) return
    const masks = Array.from(el.querySelectorAll<HTMLElement>('.hero__mask'))
    let cancelled = false
    document.fonts.ready.then(() => {
      if (!cancelled) restoreKerning(el, masks)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      const intro = gsap.timeline({ defaults: { ease: EASE.out } })
      intro
        .from('.hero__letter', { yPercent: 115, duration: 1.8, stagger: 0.07 })
        .from('.hero__meta', { autoAlpha: 0, y: 12, duration: 1.2, ease: EASE.soft, stagger: 0.1 }, '-=1.1')

      // Scroll out: the wordmark drifts up and opens its tracking as the hero leaves.
      gsap.to('.hero__wordmark', {
        yPercent: -18,
        letterSpacing: '0.04em',
        autoAlpha: 0.15,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="hero" className="hero" aria-label="LUNEVAR">
      <div className="hero__top">
        <p className="label hero__meta">Sparkling botanicals</p>
        <p className="label hero__meta hero__meta--right">Four flavours · After dark</p>
      </div>

      <h1 ref={wordmark} className="display hero__wordmark" aria-label={WORDMARK}>
        {WORDMARK.split('').map((letter, i) => (
          <span key={i} className="hero__mask" aria-hidden="true">
            <span className="hero__letter">{letter}</span>
          </span>
        ))}
      </h1>

      <div className="hero__bottom">
        <p className="label hero__meta">Scroll to pour</p>
        <span className="hero__meta hero__line" aria-hidden="true" />
      </div>
    </section>
  )
}
