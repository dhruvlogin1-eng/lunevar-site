import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getLenis } from '../lib/smoothScroll'
import { EASE } from '../lib/motion'
import { FINE_POINTER_QUERY, PHONE_QUERY, REDUCED_MOTION_QUERY, useMediaQuery } from '../lib/useMediaQuery'
import { FLAVOURS } from '../theme/flavours'
import { useFlavour } from '../theme/FlavourContext'
import { WORLDS, worldPhoto, type Depth, type Place } from '../worlds/worldsData'
import './FlavourWorlds.css'

gsap.registerPlugin(ScrollTrigger)

const WorldsRipple = lazy(() => import('../worlds/WorldsRipple'))

const COUNT = WORLDS.length
/** World 04 holds a little longer before the section un-pins (in steps). */
const HOLD = 0.6
const DEPTH: Record<Depth, number> = { far: 0.35, mid: 0.7, near: 1.25 }
const pad = (n: number) => String(n).padStart(2, '0')

export function FlavourWorlds() {
  const { setActiveFlavour } = useFlavour()
  const isPhone = useMediaQuery(PHONE_QUERY)
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const webgl = !isPhone && !reduced

  const [index, setIndex] = useState(0)
  const [inView, setInView] = useState(false)
  const [nearView, setNearView] = useState(false)
  const root = useRef<HTMLElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const prev = useRef<number | null>(null)
  const entered = useRef(false)
  const indexRef = useRef(0)
  indexRef.current = index

  // Scroll position -> active flavour (plus gentle in-step parallax).
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const scrollLayers = gsap.utils.toArray<HTMLElement>('.wf-scroll')
      trigger.current = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onToggle: (self) => {
          // Coming back into the section: reclaim the page colour.
          if (self.isActive) setActiveFlavour(WORLDS[indexRef.current].key)
        },
        onUpdate: (self) => {
          const scaled = self.progress * (COUNT + HOLD)
          const next = Math.min(COUNT - 1, Math.floor(scaled))
          setIndex(next)
          if (reduced) return
          const local = Math.min(1, (scaled - next) / (next === COUNT - 1 ? 1 + HOLD : 1))
          for (const layer of scrollLayers) {
            const depth = Number(layer.dataset.depth)
            gsap.set(layer, { y: (local - 0.5) * -90 * depth })
          }
        },
      })
      // The current flavour arrives as the section first scrolls into view
      // (from above, from below, or because the page loaded inside it).
      const arriveOnce = () => {
        if (entered.current) return
        entered.current = true
        arrive(el, indexRef.current, reduced)
      }
      const intro = ScrollTrigger.create({ trigger: el, start: 'top 65%', onEnter: arriveOnce, onEnterBack: arriveOnce })
      if (intro.progress > 0) arriveOnce()
    }, el)
    return () => {
      trigger.current = null
      ctx.revert()
    }
  }, [reduced, setActiveFlavour])

  // Is the stage on screen (WebGL frameloop) / near it (mount the canvas early)?
  useEffect(() => {
    const el = root.current
    if (!el) return
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setNearView(true), { rootMargin: '150% 0px' })
    const on = new IntersectionObserver(([e]) => setInView(e.isIntersecting))
    near.observe(el)
    on.observe(el)
    return () => {
      near.disconnect()
      on.disconnect()
    }
  }, [])

  // Flavour change: colour wash, horizontal slide, photo swap, cut-outs swap.
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    setActiveFlavour(WORLDS[index].key)
    const from = prev.current
    prev.current = index
    if (from === null) {
      setInitialState(el, index, reduced)
      return
    }
    if (from === index) return
    entered.current = true
    transition(el, from, index, { reduced, webgl })
  }, [index, reduced, webgl, setActiveFlavour])

  // Idle float + desktop mouse parallax.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.wf-drift').forEach((d, i) => {
        gsap.to(d, {
          y: i % 2 ? 14 : -14,
          rotation: i % 2 ? -4 : 4,
          duration: 4 + (i % 3) * 1.4,
          ease: 'power3.inOut',
          yoyo: true,
          repeat: -1,
        })
      })
      if (isPhone || !window.matchMedia(FINE_POINTER_QUERY).matches) return
      const layers = gsap.utils.toArray<HTMLElement>('.wf-mouse').map((m) => ({
        depth: Number(m.dataset.depth),
        x: gsap.quickTo(m, 'x', { duration: 1.5, ease: EASE.soft }),
        y: gsap.quickTo(m, 'y', { duration: 1.5, ease: EASE.soft }),
      }))
      const onMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1
        const ny = (e.clientY / window.innerHeight) * 2 - 1
        for (const l of layers) {
          l.x(nx * -36 * l.depth)
          l.y(ny * -22 * l.depth)
        }
      }
      el.addEventListener('pointermove', onMove)
      return () => el.removeEventListener('pointermove', onMove)
    }, el)
    return () => ctx.revert()
  }, [reduced, isPhone])

  // Arrows / swipe: move the page to the middle of that flavour's scroll band.
  const goTo = useCallback(
    (target: number) => {
      const st = trigger.current
      const next = Math.max(0, Math.min(COUNT - 1, target))
      if (!st || next === index) return
      const y = st.start + ((next + 0.5) / (COUNT + HOLD)) * (st.end - st.start)
      const lenis = getLenis()
      if (lenis) lenis.scrollTo(y, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 3) })
      else window.scrollTo({ top: y, behavior: 'instant' })
    },
    [index],
  )

  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) goTo(index + (dx < 0 ? 1 : -1))
  }

  return (
    <section
      ref={root}
      id="flavour-worlds"
      className={`worlds${reduced ? ' worlds--static' : ''}`}
      aria-roledescription="carousel"
      aria-label="Flavour worlds"
    >
      <div
        className="worlds__stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div className="worlds__photos" aria-hidden="true">
          {WORLDS.map((w, i) => (
            <picture key={w.key} className="worlds__photo" data-index={i}>
              <source media={PHONE_QUERY} srcSet={worldPhoto(w.key, true)} />
              <img src={worldPhoto(w.key)} alt="" loading="lazy" decoding="async" width="2400" height="1340" />
            </picture>
          ))}
          {webgl && nearView && (
            <Suspense fallback={null}>
              <WorldsRipple index={index} active={inView} motion={!reduced} />
            </Suspense>
          )}
        </div>
        <div className="worlds__shade" aria-hidden="true" />

        <div className="worlds__track-wrap">
          <div className="worlds__track">
              {WORLDS.map((w, i) => {
                const f = FLAVOURS[w.key]
                return (
                  <article
                    key={w.key}
                    className="worlds__panel"
                    data-index={i}
                    aria-roledescription="slide"
                    aria-label={`${pad(i + 1)} of ${pad(COUNT)}: ${f.name} & ${f.botanical}`}
                    aria-hidden={i !== index}
                  >
                    <div className="worlds__copy">
                      <p className="label worlds__kicker">
                        <span className="worlds__mask"><span className="worlds__line">
                          Nº {pad(i + 1)} · {f.name} &amp; {f.botanical} · {f.mood}
                        </span></span>
                      </p>
                      <h2 className="worlds__headline">
                        {w.headline.map((line) => (
                          <span key={line} className="worlds__mask">
                            <span className="worlds__line">{line}</span>
                          </span>
                        ))}
                      </h2>
                      <p className="worlds__note">
                        {w.note.map((line) => (
                          <span key={line} className="worlds__mask">
                            <span className="worlds__line">{line}</span>
                          </span>
                        ))}
                      </p>
                    </div>
                  </article>
                )
              })}
          </div>
        </div>

        <div className="worlds__cutouts" aria-hidden="true">
          {WORLDS.map((w, i) => (
            <div key={w.key} className="worlds__group" data-index={i}>
              {w.cutouts.map((cut) => (
                <div key={cut.src} className={`wf-float wf-float--${cut.depth}`} style={placeVars(cut.d, cut.m)}>
                  <div className="wf-scroll" data-depth={DEPTH[cut.depth]}>
                    <div className="wf-mouse" data-depth={DEPTH[cut.depth]}>
                      <div className="wf-drift">
                        <img
                          className={`cutout cutout--${cut.depth}${cut.rimLeft ? ' rim-left' : ''}`}
                          src={cut.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          width={cut.w}
                          height={cut.h}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="worlds__controls">
          <p className="worlds__index" aria-live="polite">
            <span className="worlds__index-current">{pad(index + 1)}</span>
            <span className="label worlds__index-total">/ {pad(COUNT)}</span>
          </p>
          <div className="worlds__bars" aria-hidden="true">
            {WORLDS.map((w, i) => (
              <span key={w.key} className={`worlds__bar${i === index ? ' is-active' : ''}`} />
            ))}
          </div>
          <div className="worlds__arrows">
            <button type="button" className="worlds__arrow" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous flavour">
              <Arrow dir={-1} />
            </button>
            <button type="button" className="worlds__arrow" onClick={() => goTo(index + 1)} disabled={index === COUNT - 1} aria-label="Next flavour">
              <Arrow dir={1} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function placeVars(d: Place, m: Place): React.CSSProperties {
  const vars: Record<string, string> = {}
  for (const [prefix, p] of [['d', d], ['m', m]] as const) {
    vars[`--${prefix}-top`] = p.top ?? 'auto'
    vars[`--${prefix}-left`] = p.left ?? 'auto'
    vars[`--${prefix}-right`] = p.right ?? 'auto'
    vars[`--${prefix}-bottom`] = p.bottom ?? 'auto'
    vars[`--${prefix}-w`] = p.w
    vars[`--${prefix}-rot`] = `${p.rot ?? 0}deg`
  }
  return vars as React.CSSProperties
}

function Arrow({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{ transform: dir < 0 ? 'scaleX(-1)' : undefined }}>
      <path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

/* ---------- choreography ---------- */

const q = (root: HTMLElement, sel: string, i: number) => root.querySelector<HTMLElement>(`${sel}[data-index="${i}"]`)

function setInitialState(root: HTMLElement, index: number, reduced: boolean) {
  gsap.set(root.querySelector('.worlds__track'), { xPercent: (-index * 100) / COUNT })
  root.querySelectorAll<HTMLElement>('.worlds__photo').forEach((p, i) => gsap.set(p, { autoAlpha: i === index ? 1 : 0 }))
  root.querySelectorAll<HTMLElement>('.worlds__group').forEach((g, i) => gsap.set(g, { autoAlpha: i === index ? 1 : 0 }))
  if (reduced) return
  // Hidden until the section scrolls into view (see arrive()).
  gsap.set(root.querySelectorAll('.worlds__line'), { yPercent: 110 })
  gsap.set(root.querySelectorAll('.wf-float'), { autoAlpha: 0, y: '30vh' })
}

function arrive(root: HTMLElement, index: number, reduced: boolean) {
  if (reduced) return
  const panel = q(root, '.worlds__panel', index)
  const group = q(root, '.worlds__group', index)
  if (panel) {
    gsap.to(panel.querySelectorAll('.worlds__line'), { yPercent: 0, duration: 1.4, stagger: 0.09, ease: EASE.out, overwrite: true })
  }
  if (group) {
    gsap.set(group, { autoAlpha: 1 })
    gsap.to(group.querySelectorAll('.wf-float'), {
      autoAlpha: 1,
      y: 0,
      rotation: 0,
      duration: 1.8,
      stagger: 0.12,
      ease: EASE.out,
      overwrite: true,
    })
  }
}

function transition(root: HTMLElement, from: number, to: number, opts: { reduced: boolean; webgl: boolean }) {
  const { reduced, webgl } = opts

  // Horizontal slide of the copy.
  // Percent of the track's own width, so every panel lands exactly on the gutter.
  gsap.to(root.querySelector('.worlds__track'), {
    xPercent: (-to * 100) / COUNT,
    duration: reduced ? 0 : 1.5,
    ease: 'expo.inOut',
    overwrite: true,
  })

  // DOM photos: the crossfade path (phones / reduced motion), and the
  // fallback underneath the WebGL ripple on desktop.
  const fromPhoto = q(root, '.worlds__photo', from)
  const toPhoto = q(root, '.worlds__photo', to)
  const fade = webgl ? 0.01 : reduced ? 0.4 : 1.4
  if (toPhoto) gsap.to(toPhoto, { autoAlpha: 1, duration: fade, ease: EASE.soft, overwrite: true })
  if (fromPhoto) gsap.to(fromPhoto, { autoAlpha: 0, duration: fade, ease: EASE.soft, overwrite: true })
  if (!webgl && !reduced && toPhoto) {
    gsap.fromTo(toPhoto, { scale: 1.12 }, { scale: 1.02, duration: 18, ease: 'power3.out', overwrite: 'auto' })
  }

  const fromGroup = q(root, '.worlds__group', from)
  const toGroup = q(root, '.worlds__group', to)
  if (reduced) {
    if (fromGroup) gsap.to(fromGroup, { autoAlpha: 0, duration: 0.4 })
    if (toGroup) gsap.to(toGroup, { autoAlpha: 1, duration: 0.4 })
    return
  }

  // Old cut-outs fall away...
  if (fromGroup) {
    gsap.to(fromGroup.querySelectorAll('.wf-float'), {
      y: '70vh',
      rotation: () => gsap.utils.random(-50, 50),
      autoAlpha: 0,
      duration: 1.1,
      stagger: 0.05,
      ease: 'power3.in',
      overwrite: true,
    })
  }
  // ...the new ones float up.
  if (toGroup) {
    gsap.set(toGroup, { autoAlpha: 1 })
    gsap.fromTo(
      toGroup.querySelectorAll('.wf-float'),
      { y: '45vh', autoAlpha: 0, rotation: () => gsap.utils.random(-25, 25) },
      { y: 0, autoAlpha: 1, rotation: 0, duration: 1.9, stagger: 0.12, delay: 0.45, ease: EASE.out, overwrite: true },
    )
  }

  // Incoming copy rises line by line as it slides in.
  const toPanel = q(root, '.worlds__panel', to)
  if (toPanel) {
    gsap.fromTo(
      toPanel.querySelectorAll('.worlds__line'),
      { yPercent: 110 },
      { yPercent: 0, duration: 1.3, stagger: 0.08, delay: 0.55, ease: EASE.out, overwrite: true },
    )
  }
}
