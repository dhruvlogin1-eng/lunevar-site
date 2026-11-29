import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { markSiteReady } from '../lib/siteReady'
import { getLenis } from '../lib/smoothScroll'
import { PHONE_QUERY, REDUCED_MOTION_QUERY } from '../lib/useMediaQuery'
import './Loader.css'

const MIN_MS = 900 // never just flash
const MAX_MS = 9000 // never hold the site hostage

/** What the first screen actually needs, phone versions on phones. */
function criticalAssets(phone: boolean) {
  const m = phone ? '-m' : ''
  return {
    fonts: [
      '400 100px "Bodoni Moda Variable"',
      'italic 400 100px "Bodoni Moda Variable"',
      '400 16px "Manrope Variable"',
      '600 16px "Manrope Variable"',
    ],
    images: [
      `/assets/photos/bottle-blood-orange${m}.webp`,
      '/assets/cutouts/rosemary.webp',
      '/assets/cutouts/blood-orange-slice.webp',
      '/assets/cutouts/blood-orange-half.webp',
      `/assets/photos/world-blood-orange${m}.webp`,
    ],
  }
}

function loadImage(src: string): Promise<void> {
  return new Promise((done) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = img.onerror = () => done()
    img.src = src
  })
}

/**
 * Branded loader: the wordmark and a thin line in the flavour colour that
 * fills with real asset progress, then hands over to the hero intro.
 */
export function Loader() {
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLSpanElement>(null)
  const mark = useRef<HTMLParagraphElement>(null)
  const pct = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches
    const { fonts, images } = criticalAssets(window.matchMedia(PHONE_QUERY).matches)
    const total = fonts.length + images.length
    let loaded = 0
    let finished = false
    const started = performance.now()

    gsap.set(line.current, { scaleX: 0, transformOrigin: '0% 50%' })
    gsap.set(mark.current, { autoAlpha: 0, y: 14 })
    const fill = gsap.quickTo(line.current, 'scaleX', { duration: 0.7, ease: 'power3.out' })

    const tick = () => {
      loaded += 1
      fill(loaded / total)
      const value = String(Math.round((loaded / total) * 100))
      if (pct.current) pct.current.textContent = value
      root.current?.setAttribute('aria-valuenow', value)
    }

    // Show the wordmark only once Bodoni is in, so it never flashes a fallback.
    document.fonts
      .load(fonts[0])
      .catch(() => undefined)
      .then(() => gsap.to(mark.current, { autoAlpha: 1, y: 0, duration: reduced ? 0.01 : 1.1, ease: 'expo.out' }))

    const finish = () => {
      if (finished) return
      finished = true
      const wait = Math.max(0, MIN_MS - (performance.now() - started)) / 1000
      gsap
        .timeline({ delay: wait })
        .to(line.current, { scaleX: 1, duration: reduced ? 0.01 : 0.5, ease: 'power3.out' })
        .to([mark.current, line.current?.parentElement ?? null, pct.current], {
          autoAlpha: 0,
          y: -18,
          duration: reduced ? 0.01 : 0.9,
          stagger: 0.06,
          ease: 'expo.inOut',
        })
        .to(root.current, { autoAlpha: 0, duration: reduced ? 0.01 : 0.6, ease: 'power3.out' }, '-=0.3')
        .add(() => {
          document.documentElement.classList.remove('is-loading')
          getLenis()?.start()
          ScrollTrigger.refresh()
          markSiteReady()
          setGone(true)
        })
    }

    Promise.all([
      ...fonts.map((f) => document.fonts.load(f).catch(() => undefined).then(tick)),
      ...images.map((src) => loadImage(src).then(tick)),
    ]).then(finish)
    const bail = window.setTimeout(finish, MAX_MS)
    return () => window.clearTimeout(bail)
  }, [])

  if (gone) return null
  return (
    <div ref={root} className="loader" role="progressbar" aria-label="Loading LUNEVAR" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <p ref={mark} className="display loader__mark">
        LUNEVAR
      </p>
      <span className="loader__track" aria-hidden="true">
        <span ref={line} className="loader__line" />
      </span>
      <span className="label loader__pct" aria-hidden="true">
        <span ref={pct}>0</span>
      </span>
    </div>
  )
}
