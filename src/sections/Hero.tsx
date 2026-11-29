import { Suspense, lazy, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { silhouetteMaskUrl } from '../hero/bottleShape'
import { restoreKerning } from '../lib/kerning'
import { siteReady } from '../lib/siteReady'
import { EASE } from '../lib/motion'
import {
  FINE_POINTER_QUERY,
  PHONE_QUERY,
  REDUCED_MOTION_QUERY,
  useMediaQuery,
} from '../lib/useMediaQuery'
import { FLAVOURS } from '../theme/flavours'
import { useFlavour } from '../theme/FlavourContext'
import './Hero.css'

gsap.registerPlugin(ScrollTrigger)

// three.js only ever downloads on desktop with motion allowed.
const HeroBubbles = lazy(() => import('../hero/HeroBubbles'))

const WORDMARK = 'LUNEVAR'
const MASK = silhouetteMaskUrl()
const maskStyle = { maskImage: MASK, WebkitMaskImage: MASK }

const FLOATS = [
  { key: 'far', src: '/assets/cutouts/rosemary.webp', depth: 0.35 },
  { key: 'mid', src: '/assets/cutouts/blood-orange-slice.webp', depth: 0.7 },
  { key: 'near', src: '/assets/cutouts/blood-orange-half.webp', depth: 1.2 },
] as const

export function Hero() {
  const flavour = FLAVOURS['blood-orange'] // the hero is always the Nº 01 bottle
  const { setActiveFlavour } = useFlavour()
  const isPhone = useMediaQuery(PHONE_QUERY)
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const webgl = !isPhone && !reduced

  const root = useRef<HTMLElement>(null)
  const wordmark = useRef<HTMLHeadingElement>(null)
  const photo = useRef<HTMLImageElement>(null)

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

  // Intro: black -> glow blooms -> bottle fades up -> wordmark rises -> line.
  useLayoutEffect(() => {
    if (!root.current || reduced) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true })
      const bubbles = root.current!.querySelector('.hero__bubbles-wrap')
      tl.fromTo('.hero__glow', { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 2.4, ease: EASE.out }, 0.2)
        .fromTo(
          '.hero__bottle',
          { autoAlpha: 0, y: 36, scale: 1.03 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 1.9, ease: EASE.soft },
          0.85,
        )
      if (bubbles) tl.fromTo(bubbles, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.2, ease: EASE.soft }, 1.6)
      tl.fromTo('.hero__letter', { yPercent: 115 }, { yPercent: 0, duration: 1.7, stagger: 0.065, ease: EASE.out }, 1.95)
        .fromTo('.hero__line-inner', { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.12, ease: EASE.out }, 3.0)
        .fromTo('.hero__meta', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, stagger: 0.08, ease: EASE.soft }, 3.2)
        .add(() => {
          // Light sweep across the glass, every few seconds.
          gsap
            .timeline({ repeat: -1, repeatDelay: 4.2 })
            .fromTo(
              '.hero__sweep-band',
              { xPercent: 280, autoAlpha: 0 },
              { xPercent: 640, autoAlpha: 1, duration: 2.6, ease: 'power3.inOut' },
            )
            .to('.hero__sweep-band', { autoAlpha: 0, duration: 0.6, ease: EASE.soft }, '-=0.6')
        }, 2.6)

      // Start once the loader has handed over and the bottle has decoded.
      const img = photo.current
      const decoded = img?.decode ? img.decode().catch(() => undefined) : Promise.resolve()
      let alive = true
      Promise.all([siteReady, decoded]).then(() => {
        if (alive) tl.play()
      })
      return () => {
        alive = false
      }
    }, root)
    return () => ctx.revert()
  }, [reduced])

  // Scrolling back up into the hero brings the page back to blood orange.
  useLayoutEffect(() => {
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: 'bottom center',
      onEnterBack: () => setActiveFlavour(flavour.key),
    })
    return () => st.kill()
  }, [flavour.key, setActiveFlavour])

  // Scroll choreography, breathing glow and mouse tilt.
  useLayoutEffect(() => {
    if (!root.current || reduced) return
    const ctx = gsap.context(() => {
      const scroll = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
      })
      scroll
        .to('.hero__bottle-move', { y: () => -0.07 * window.innerHeight, scale: 0.84 }, 0)
        .to('.hero__wordmark-move', { y: () => -0.035 * window.innerHeight }, 0)
        .to('.hero__ui-fade', { autoAlpha: 0, y: -16, duration: 0.25 }, 0)
        // Cut-outs stay hidden until scrolling starts, then drift in from the edges.
        .fromTo('.hero__float', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14 }, 0.01)
        .fromTo('.hero__float--far', { x: '34vw', y: '-22vh', rotation: 28 }, { x: 0, y: 0, rotation: 0, ease: EASE.soft }, 0)
        .fromTo('.hero__float--mid', { x: '-46vw', y: '12vh', rotation: -140 }, { x: 0, y: 0, rotation: 0, ease: EASE.soft }, 0)
        .fromTo('.hero__float--near', { x: '52vw', y: '34vh', rotation: 38 }, { x: 0, y: 0, rotation: 0, ease: EASE.soft }, 0)

      // Things float: a slow idle drift on every cut-out.
      gsap.utils.toArray<HTMLElement>('.hero__float-drift').forEach((el, i) => {
        gsap.to(el, {
          y: i % 2 ? 12 : -12,
          rotation: i % 2 ? -3 : 3,
          duration: 4.5 + i * 1.3,
          ease: 'power3.inOut',
          yoyo: true,
          repeat: -1,
        })
      })

      if (isPhone) return // phones: static glow, no tilt

      gsap.to('.hero__glow-core', {
        scale: 1.07,
        opacity: 0.78,
        duration: 3.8,
        ease: 'power3.inOut',
        yoyo: true,
        repeat: -1,
      })

      if (!window.matchMedia(FINE_POINTER_QUERY).matches) return
      gsap.set('.hero__bottle-tilt', { transformPerspective: 1100 })
      const tilt = {
        ry: gsap.quickTo('.hero__bottle-tilt', 'rotationY', { duration: 1.4, ease: EASE.soft }),
        rx: gsap.quickTo('.hero__bottle-tilt', 'rotationX', { duration: 1.4, ease: EASE.soft }),
      }
      const floats = FLOATS.map((f) => {
        const el = root.current!.querySelector(`.hero__float--${f.key} .hero__float-tilt`)!
        return {
          depth: f.depth,
          x: gsap.quickTo(el, 'x', { duration: 1.6, ease: EASE.soft }),
          y: gsap.quickTo(el, 'y', { duration: 1.6, ease: EASE.soft }),
          r: gsap.quickTo(el, 'rotation', { duration: 1.6, ease: EASE.soft }),
        }
      })
      const onMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1
        const ny = (e.clientY / window.innerHeight) * 2 - 1
        tilt.ry(nx * 5)
        tilt.rx(-ny * 3)
        for (const f of floats) {
          f.x(nx * 28 * f.depth)
          f.y(ny * 18 * f.depth)
          f.r(nx * 4 * f.depth)
        }
      }
      window.addEventListener('pointermove', onMove)
      return () => window.removeEventListener('pointermove', onMove)
    }, root)
    return () => ctx.revert()
  }, [reduced, isPhone])

  return (
    <section ref={root} id="hero" className={`hero${reduced ? ' hero--static' : ''}`} aria-label="LUNEVAR">
      <div className="hero__stage">
        <div className="hero__glow" aria-hidden="true">
          <div className="hero__glow-core" />
        </div>

        <div className="hero__float hero__float--far" aria-hidden="true">
          <div className="hero__float-tilt">
            <div className="hero__float-drift">
              <img className="cutout cutout--far rim-left" src={FLOATS[0].src} alt="" loading="lazy" decoding="async" width="873" height="626" />
            </div>
          </div>
        </div>

        <div className="hero__wordmark-move">
          <h1 ref={wordmark} className="display hero__wordmark" aria-label={WORDMARK}>
            {WORDMARK.split('').map((letter, i) => (
              <span key={i} className="hero__mask" aria-hidden="true">
                <span className="hero__letter">{letter}</span>
              </span>
            ))}
          </h1>
        </div>

        <div className="hero__bottle-move">
          <div className="hero__bottle-tilt">
            <div className="hero__bottle">
              <picture>
                <source media={PHONE_QUERY} srcSet={`/assets/photos/bottle-${flavour.key}-m.webp`} />
                <img
                  ref={photo}
                  className="hero__photo"
                  style={maskStyle}
                  src={`/assets/photos/bottle-${flavour.key}.webp`}
                  alt={`A bottle of LUNEVAR ${flavour.name} & ${flavour.botanical}`}
                  width="2248"
                  height="1396"
                  decoding="async"
                  fetchPriority="high"
                />
              </picture>
              <div className="hero__sweep" style={maskStyle} aria-hidden="true">
                <span className="hero__sweep-band" />
              </div>
              {webgl && (
                <div className="hero__bubbles-wrap" aria-hidden="true">
                  <Suspense fallback={null}>
                    <HeroBubbles watch={root} />
                  </Suspense>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hero__float hero__float--mid" aria-hidden="true">
          <div className="hero__float-tilt">
            <div className="hero__float-drift">
              <img className="cutout cutout--mid" src={FLOATS[1].src} alt="" loading="lazy" decoding="async" width="787" height="785" />
            </div>
          </div>
        </div>
        <div className="hero__float hero__float--near" aria-hidden="true">
          <div className="hero__float-tilt">
            <div className="hero__float-drift">
              <img className="cutout cutout--near rim-left" src={FLOATS[2].src} alt="" loading="lazy" decoding="async" width="780" height="742" />
            </div>
          </div>
        </div>

        <div className="hero__ui">
          <div className="hero__top hero__ui-fade">
            <p className="label hero__meta">Nº 01 · {flavour.name}</p>
          </div>
          <div className="hero__bottom hero__ui-fade">
            <p className="hero__tagline">
              <span className="hero__line">
                <span className="hero__line-inner">Sparkling botanicals,</span>
              </span>
              <span className="hero__line">
                <span className="hero__line-inner">bottled after dark.</span>
              </span>
            </p>
            <div className="hero__cue hero__meta" aria-hidden="true">
              <span className="label">Scroll</span>
              <span className="hero__cue-line" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
