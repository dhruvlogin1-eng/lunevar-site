import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BOTTLE_CX, CAP_BOTTOM, MOUTH_Y, PHOTO_H, PHOTO_W, silhouetteMaskUrl } from '../hero/bottleShape'
import { EASE } from '../lib/motion'
import { Lines } from '../lib/reveal'
import { PHONE_QUERY, REDUCED_MOTION_QUERY, useMediaQuery } from '../lib/useMediaQuery'
import {
  PIVOT,
  POUR_ANGLE,
  POUR_ANGLE_EMPTY,
  basePath,
  glassPath,
  innerHalfWidth,
  streakPath,
  interiorPath,
  pourLayout,
  type PourLayout,
} from '../pour/pourLayout'
import { FLAVOUR_KEYS, FLAVOURS } from '../theme/flavours'
import { useFlavour } from '../theme/FlavourContext'
import './Pour.css'

gsap.registerPlugin(ScrollTrigger)

const BODY_MASK = silhouetteMaskUrl('body')
const CAP_MASK = silhouetteMaskUrl('cap')
const MAX_FILL = 0.84
const BUBBLES = 22
const ICE_RATIO = 618 / 881

/** 0..1 progress of p through [a, b]. */
const phase = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)))
const soft = gsap.parseEase('power3.inOut')
const fall = gsap.parseEase('power3.in')
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function Pour() {
  const { activeFlavour, setActiveFlavour } = useFlavour()
  const isPhone = useMediaQuery(PHONE_QUERY)
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)

  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ W: 0, H: 0 })
  const layout = useMemo(() => (size.W ? pourLayout(size.W, size.H, isPhone) : null), [size, isPhone])

  // Scene element refs.
  const bottle = useRef<HTMLDivElement>(null)
  const cap = useRef<HTMLDivElement>(null)
  const mouth = useRef<HTMLSpanElement>(null)
  const stream = useRef<SVGPathElement>(null)
  const splash = useRef<SVGEllipseElement>(null)
  const liquid = useRef<SVGPathElement>(null)
  const levelClip = useRef<SVGPathElement>(null)
  const surface = useRef<SVGPathElement>(null)
  const iceA = useRef<SVGImageElement>(null)
  const iceB = useRef<SVGImageElement>(null)
  const hint = useRef<HTMLParagraphElement>(null)
  const floor = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const lineShown = useRef(false)
  const lineTl = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Bubbles: random but stable per layout.
  const bubbles = useMemo(() => {
    if (!layout) return []
    const g = layout.glass
    return Array.from({ length: BUBBLES }, (_, i) => ({
      key: i,
      x: g.cx + (Math.random() * 2 - 1) * (g.innerWBot / 2 - 6),
      r: 1.2 + Math.random() * 2.6,
      dur: 2.6 + Math.random() * 3,
      delay: -Math.random() * 6,
      rise: g.innerBottom - g.innerTop,
    }))
  }, [layout])

  useLayoutEffect(() => {
    if (!layout || !root.current) return
    const l = layout
    const g = l.glass
    const iceW = g.wTop * 0.36
    const iceH = iceW * ICE_RATIO

    const render = () => {
      const p = reduced ? 1 : progress.current
      const t = gsap.ticker.time

      // Bottle: lift and tilt to the glass, tilt further as it empties, then return upright.
      const go = soft(phase(p, 0.03, 0.2))
      const back = soft(phase(p, 0.82, 0.93))
      const drain = phase(p, 0.22, 0.8)
      const k = go * (1 - back)
      gsap.set(bottle.current, {
        x: l.bottle.dx * k,
        y: l.bottle.dy * k,
        rotation: (POUR_ANGLE + (POUR_ANGLE_EMPTY - POUR_ANGLE) * drain) * k,
      })

      // The cap pops off first.
      const c = phase(p, 0, 0.07)
      gsap.set(cap.current, { y: -l.bottle.boxH * 0.16 * c, x: l.bottle.boxW * 0.02 * c, rotation: 50 * c, autoAlpha: 1 - c })

      // Fill level and surface.
      const level = phase(p, 0.21, 0.8) * MAX_FILL
      const flowIn = phase(p, 0.17, 0.24)
      const flowOut = phase(p, 0.76, 0.84)
      const flowing = flowIn > 0 && flowOut < 1
      const depth = g.innerBottom - g.innerTop
      const sy = g.innerBottom - level * depth
      const hw = innerHalfWidth(l, sy) + 2
      if (level > 0.001) {
        const amp = 1 + (flowing ? 2.6 : 0.6)
        const pts: string[] = []
        for (let i = 0; i <= 24; i++) {
          const x = g.cx - hw + (i / 24) * hw * 2
          pts.push(`${x.toFixed(1)} ${(sy + Math.sin(x * 0.06 + t * 3.2) * amp).toFixed(1)}`)
        }
        const top = `M ${pts.join(' L ')}`
        const body = `${top} L ${g.cx + hw} ${g.innerBottom + 4} L ${g.cx - hw} ${g.innerBottom + 4} Z`
        liquid.current?.setAttribute('d', body)
        levelClip.current?.setAttribute('d', body)
        surface.current?.setAttribute('d', top)
      } else {
        liquid.current?.setAttribute('d', '')
        levelClip.current?.setAttribute('d', '')
        surface.current?.setAttribute('d', '')
      }

      // Ice: drops in, rests on the bottom, then floats up with the surface.
      const placeIce = (node: SVGImageElement | null, start: number, xOff: number, floatOff: number, rot: number, stack: number) => {
        if (!node) return
        const d = fall(phase(p, start, start + 0.08))
        const rest = g.innerBottom - iceH * (1 + stack)
        const floatY = sy - iceH * floatOff + Math.sin(t * 1.4 + xOff) * 1.5
        const y = lerp(g.top - l.H * 0.6, Math.min(rest, floatY), d)
        const x = g.cx + xOff * iceW
        node.setAttribute('x', String(x))
        node.setAttribute('y', String(y))
        node.setAttribute('opacity', d > 0 ? '1' : '0')
        node.setAttribute('transform', `rotate(${rot} ${x + iceW / 2} ${y + iceH / 2})`)
      }
      placeIce(iceA.current, 0.27, -0.9, 0.5, -8, 0)
      placeIce(iceB.current, 0.33, -0.05, 0.62, 11, 0.55)

      // The stream: from the mouth, arcing down to the surface. It falls in at
      // the start of the pour and detaches from the mouth at the end.
      const sEl = stream.current
      const mEl = mouth.current
      const stEl = stage.current
      if (sEl && mEl && stEl && flowing) {
        const sr = stEl.getBoundingClientRect()
        const mr = mEl.getBoundingClientRect()
        const m = { x: mr.left - sr.left, y: mr.top - sr.top }
        const a = (POUR_ANGLE * Math.PI) / 180
        const dir = { x: Math.sin(a), y: -Math.cos(a) }
        const end = { x: m.x + dir.x * 34, y: sy }
        const ctrl = { x: m.x + dir.x * 46, y: m.y + dir.y * 46 + 8 }
        const u0 = flowOut
        const u1 = flowIn
        const w = Math.max(3, g.h * 0.026) * (0.55 + 0.45 * Math.min(flowIn, 1 - flowOut))
        const left: string[] = []
        const right: string[] = []
        const N = 22
        for (let i = 0; i <= N; i++) {
          const u = u0 + ((u1 - u0) * i) / N
          const iu = 1 - u
          const x = iu * iu * m.x + 2 * iu * u * ctrl.x + u * u * end.x
          const y = iu * iu * m.y + 2 * iu * u * ctrl.y + u * u * end.y
          const tx = 2 * iu * (ctrl.x - m.x) + 2 * u * (end.x - ctrl.x)
          const ty = 2 * iu * (ctrl.y - m.y) + 2 * u * (end.y - ctrl.y)
          const len = Math.hypot(tx, ty) || 1
          const nx = -ty / len
          const ny = tx / len
          const half = (w * (1 - 0.35 * u)) / 2 + Math.sin(t * 15 + u * 11) * 0.5
          left.push(`${(x + nx * half).toFixed(1)} ${(y + ny * half).toFixed(1)}`)
          right.unshift(`${(x - nx * half).toFixed(1)} ${(y - ny * half).toFixed(1)}`)
        }
        sEl.setAttribute('d', u1 > u0 ? `M ${left.join(' L ')} L ${right.join(' L ')} Z` : '')
        const landed = flowIn >= 1 && flowOut < 0.98
        splash.current?.setAttribute('cx', String(end.x))
        splash.current?.setAttribute('cy', String(sy))
        splash.current?.setAttribute('rx', String(landed ? g.wTop * (0.1 + Math.sin(t * 9) * 0.01) : 0))
        splash.current?.setAttribute('ry', String(landed ? g.wTop * 0.022 : 0))
      } else {
        sEl?.setAttribute('d', '')
        splash.current?.setAttribute('rx', '0')
      }

      if (hint.current) hint.current.style.opacity = String(1 - phase(p, 0.01, 0.06))
      // The drink lights the table as the glass fills.
      if (floor.current) floor.current.style.opacity = String(0.25 + (level / MAX_FILL) * 0.75)

      // When full and the bottle is back upright: the line.
      if (p > 0.9 && !lineShown.current) {
        lineShown.current = true
        lineTl.current?.play()
      } else if (p < 0.86 && lineShown.current) {
        lineShown.current = false
        lineTl.current?.reverse()
      }
    }

    const ctx = gsap.context(() => {
      gsap.set(bottle.current, { transformOrigin: `${PIVOT.x * 100}% ${PIVOT.y * 100}%` })
      gsap.set(cap.current, { transformOrigin: `${(BOTTLE_CX / PHOTO_W) * 100}% ${(CAP_BOTTOM / PHOTO_H) * 100}%` })

      const lines = root.current!.querySelectorAll('.pour__line .rv-line')
      if (reduced) {
        lineShown.current = true
      } else {
        lineTl.current = gsap
          .timeline({ paused: true })
          .fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: 1.5, stagger: 0.12, ease: EASE.out })
        if (lineShown.current) lineTl.current.progress(1)
      }

      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          progress.current = self.progress
        },
      })
    }, root)

    render()
    if (reduced) return () => ctx.revert()

    // Animate only while the scene is on screen.
    let ticking = false
    const io = new IntersectionObserver(([e]) => {
      stage.current?.classList.toggle('is-live', e.isIntersecting)
      if (e.isIntersecting && !ticking) {
        gsap.ticker.add(render)
        ticking = true
      } else if (!e.isIntersecting && ticking) {
        gsap.ticker.remove(render)
        ticking = false
      }
    })
    io.observe(root.current)
    return () => {
      io.disconnect()
      gsap.ticker.remove(render)
      ctx.revert()
    }
  }, [layout, reduced])

  return (
    <section ref={root} id="pour" className={`pour${reduced ? ' pour--static' : ''}`} aria-labelledby="pour-title">
      <div ref={stage} className="pour__stage">
        {layout && <SceneBackdrop l={layout} floorRef={floor} />}

        {layout && (
          <div
            ref={bottle}
            className="pour__bottle"
            style={{ left: layout.bottle.left, top: layout.bottle.top, width: layout.bottle.boxW, height: layout.bottle.boxH }}
            aria-hidden="true"
          >
            <BottleLayer mask={BODY_MASK} active={activeFlavour} />
            <div ref={cap} className="pour__cap">
              <BottleLayer mask={CAP_MASK} active={activeFlavour} />
            </div>
            <span
              ref={mouth}
              className="pour__mouth"
              style={{ left: `${(BOTTLE_CX / PHOTO_W) * 100}%`, top: `${(MOUTH_Y / PHOTO_H) * 100}%` }}
            />
          </div>
        )}

        {layout && (
          <svg className="pour__svg" width={layout.W} height={layout.H} aria-hidden="true">
            <defs>
              <clipPath id="pour-inner">
                <path d={interiorPath(layout)} />
              </clipPath>
              <clipPath id="pour-level">
                <path ref={levelClip} />
              </clipPath>
              <linearGradient id="pour-liquid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--flavour-accent) 82%, var(--paper))' }} />
                <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--flavour-accent) 62%, var(--ink))' }} />
              </linearGradient>
              {/* highlights fade out at both ends, so they read as light, not bars */}
              <linearGradient id="pour-shine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--paper)', stopOpacity: 0 }} />
                <stop offset="0.25" style={{ stopColor: 'var(--paper)', stopOpacity: 0.5 }} />
                <stop offset="0.7" style={{ stopColor: 'var(--paper)', stopOpacity: 0.28 }} />
                <stop offset="1" style={{ stopColor: 'var(--paper)', stopOpacity: 0 }} />
              </linearGradient>
              {/* refraction: the drink darkens towards the curved walls */}
              <linearGradient id="pour-refract" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" style={{ stopColor: 'var(--ink)', stopOpacity: 0.55 }} />
                <stop offset="0.22" style={{ stopColor: 'var(--ink)', stopOpacity: 0 }} />
                <stop offset="0.55" style={{ stopColor: 'var(--paper)', stopOpacity: 0.1 }} />
                <stop offset="0.8" style={{ stopColor: 'var(--ink)', stopOpacity: 0 }} />
                <stop offset="1" style={{ stopColor: 'var(--ink)', stopOpacity: 0.6 }} />
              </linearGradient>
              <linearGradient id="pour-base" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--paper)', stopOpacity: 0.22 }} />
                <stop offset="1" style={{ stopColor: 'var(--paper)', stopOpacity: 0.05 }} />
              </linearGradient>
              <linearGradient id="pour-back" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--paper)', stopOpacity: 0.015 }} />
                <stop offset="1" style={{ stopColor: 'var(--paper)', stopOpacity: 0.07 }} />
              </linearGradient>
              <filter id="pour-soft" x="-50%" y="-10%" width="200%" height="120%">
                <feGaussianBlur stdDeviation="1.2" />
              </filter>
            </defs>

            {/* back of the glass */}
            <path d={interiorPath(layout)} fill="url(#pour-back)" />

            {/* ice sits behind the (translucent) drink */}
            <image ref={iceA} href="/assets/cutouts/ice-cubes.webp" width={layout.glass.wTop * 0.36} height={layout.glass.wTop * 0.36 * ICE_RATIO} opacity="0" />
            <image ref={iceB} href="/assets/cutouts/ice-cubes.webp" width={layout.glass.wTop * 0.36} height={layout.glass.wTop * 0.36 * ICE_RATIO} opacity="0" />

            <g clipPath="url(#pour-inner)">
              <path ref={liquid} className="pour__liquid" fill="url(#pour-liquid)" />
              <g clipPath="url(#pour-level)">
                <rect
                  x={layout.glass.cx - layout.glass.wTop / 2}
                  y={layout.glass.top}
                  width={layout.glass.wTop}
                  height={layout.glass.h}
                  fill="url(#pour-refract)"
                />
              </g>
              <g clipPath="url(#pour-level)" className="pour__bubbles">
                {bubbles.map((b) => (
                  <circle
                    key={b.key}
                    cx={b.x}
                    cy={layout.glass.innerBottom}
                    r={b.r}
                    style={{ animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s`, ['--rise' as string]: `${-b.rise}px` }}
                  />
                ))}
              </g>
              <path ref={surface} className="pour__surface" />
            </g>

            <ellipse ref={splash} className="pour__splash" rx="0" ry="0" />
            <path ref={stream} className="pour__stream" />

            {/* front of the glass: thick base, wall thickness, rim, soft highlights */}
            <path d={basePath(layout)} fill="url(#pour-base)" className="pour__base" />
            <path d={interiorPath(layout)} className="pour__glass-inner" />
            <path d={glassPath(layout)} className="pour__glass" />
            <line
              x1={layout.glass.cx - layout.glass.wTop / 2}
              x2={layout.glass.cx + layout.glass.wTop / 2}
              y1={layout.glass.top}
              y2={layout.glass.top}
              className="pour__rim"
            />
            <g filter="url(#pour-soft)">
              <path d={streakPath(layout, -0.8, layout.glass.wTop * 0.05, 0.06, 0.86)} fill="url(#pour-shine)" />
              <path d={streakPath(layout, -0.62, layout.glass.wTop * 0.018, 0.12, 0.5)} fill="url(#pour-shine)" />
              <path d={streakPath(layout, 0.86, -layout.glass.wTop * 0.025, 0.2, 0.9)} fill="url(#pour-shine)" opacity="0.6" />
            </g>
          </svg>
        )}

        <div className="pour__ui">
          <p className="label pour__label">The pour</p>
          <p ref={hint} className="label pour__hint">Keep scrolling to pour</p>
          <h2 id="pour-title" className="pour__line">
            <Lines lines={['Best served cold,', 'after dark.']} />
          </h2>
          <div className="pour__switch" role="group" aria-label="Choose a flavour to pour">
            {FLAVOUR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                className="label pour__chip"
                aria-pressed={key === activeFlavour}
                onClick={() => setActiveFlavour(key)}
              >
                <span className={`pour__dot pour__dot--${key}`} aria-hidden="true" />
                {FLAVOURS[key].name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/** The same bottle in all four flavours, stacked; the active one fades in. */
function BottleLayer({ mask, active }: { mask: string; active: string }) {
  return (
    <>
      {FLAVOUR_KEYS.map((key) => (
        <picture key={key} className={`pour__photo${key === active ? ' is-active' : ''}`}>
          <source media={PHONE_QUERY} srcSet={`/assets/photos/bottle-${key}-m.webp`} />
          <img
            src={`/assets/photos/bottle-${key}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            width="2248"
            height="1396"
            style={{ maskImage: mask, WebkitMaskImage: mask }}
          />
        </picture>
      ))}
    </>
  )
}

function SceneBackdrop({ l, floorRef }: { l: PourLayout; floorRef: React.RefObject<HTMLDivElement | null> }) {
  const g = l.glass
  return (
    <>
      <div
        className="pour__glow"
        aria-hidden="true"
        style={{ left: g.cx, top: g.top + g.h * 0.55, width: g.wTop * 4, height: g.h * 2.2 }}
      />
      <div
        ref={floorRef}
        className="pour__floor"
        aria-hidden="true"
        style={{ left: g.cx, top: g.bottom, width: g.wTop * 3, height: g.h * 0.2 }}
      />
    </>
  )
}
