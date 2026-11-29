import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { siteReady } from '../lib/siteReady'
import { getLenis } from '../lib/smoothScroll'
import { WORLDS, worldScrollY } from '../worlds/worldsData'
import './demo.css'

/*
 * Hidden recording mode.
 *   ?demo        the whole story, auto-scrolled with eased moves and pauses
 *   ?demo&short  ~15 s: hero and the first two flavours
 * Hides the cursor and scrollbars and blocks all input while it runs.
 */

export function demoParams(): { on: boolean; short: boolean } {
  if (typeof window === 'undefined') return { on: false, short: false }
  const q = new URLSearchParams(window.location.search)
  return { on: q.has('demo'), short: q.has('short') }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const linear = (t: number) => t
const wait = (s: number) => new Promise<void>((r) => window.setTimeout(r, s * 1000))

/** Glide to an absolute scroll position; resolves when it arrives. */
function glide(y: number, duration: number, easing = easeInOut): Promise<void> {
  const target = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight))
  const lenis = getLenis()
  if (lenis) {
    return new Promise((done) =>
      lenis.scrollTo(target, { duration, easing, lock: true, force: true, onComplete: () => done() }),
    )
  }
  // Reduced motion: no Lenis, so tween the native scroll position.
  const from = { y: window.scrollY }
  return new Promise((done) =>
    gsap.to(from, {
      y: target,
      duration,
      ease: easing === linear ? 'none' : 'power3.inOut',
      onUpdate: () => window.scrollTo(0, from.y),
      onComplete: () => done(),
    }),
  )
}

const el = (sel: string) => document.querySelector<HTMLElement>(sel)!
const top = (node: HTMLElement) => node.getBoundingClientRect().top + window.scrollY
/** Scroll position that puts `node`'s centre at the viewport centre. */
const centre = (node: HTMLElement) => top(node) + node.offsetHeight / 2 - window.innerHeight / 2
/** Scroll position at progress p through a pinned (sticky) section. */
const through = (section: HTMLElement, p: number) => top(section) + (section.offsetHeight - window.innerHeight) * p

async function heroAndWorlds(flavours: number, pace: { hero: number; move: number; dwell: number }) {
  await wait(pace.hero) // the intro: glow, bottle, wordmark, line
  const hero = el('#hero')
  await glide(through(hero, 1), 3.4) // bottle shrinks and rises, cut-outs drift in
  await wait(0.6)
  const worlds = el('#flavour-worlds')
  for (let i = 0; i < flavours; i++) {
    await glide(worldScrollY(worlds, i), pace.move)
    await wait(pace.dwell) // ripple, cut-outs swap, copy settles
  }
}

async function fullStory() {
  await heroAndWorlds(WORLDS.length, { hero: 4.8, move: 2.4, dwell: 3.4 })

  // Ingredients: intro, each botanical, the numbers.
  await glide(top(el('#ingredients')), 2.6)
  await wait(2.2)
  for (const row of document.querySelectorAll<HTMLElement>('.ing__row')) {
    await glide(centre(row), 2.2)
    await wait(1.4)
  }
  await glide(centre(el('.ing__stats')), 2.2)
  await wait(3)

  // The pour: lift and tilt, fill, return; then the line.
  const pour = el('#pour')
  await glide(top(pour), 2.4)
  await wait(0.8)
  await glide(through(pour, 0.24), 3.2)
  await glide(through(pour, 0.8), 6.5, linear)
  await glide(through(pour, 0.93), 2.4)
  await glide(through(pour, 1), 1.2)
  await wait(3.2)

  // Shop and footer.
  await glide(top(el('#shop')), 2.6)
  await wait(2.2)
  await glide(top(el('.shop__grid')) - window.innerHeight * 0.08, 2)
  await wait(2.6)
  await glide(centre(el('.mixed')), 2)
  await wait(2.2)
  await glide(document.documentElement.scrollHeight, 2.6)
  await wait(3)
}

async function shortStory() {
  // ~15 s from hand-off: intro 4.2 + hero 3.4 + 0.6 + 2 × (1.8 + 1.6)
  await heroAndWorlds(2, { hero: 4.2, move: 1.8, dwell: 1.6 })
}

const BLOCKED = ['wheel', 'touchstart', 'touchmove', 'keydown', 'mousedown', 'pointerdown', 'click', 'contextmenu'] as const
const block = (e: Event) => {
  e.preventDefault()
  e.stopPropagation()
}

export function DemoMode({ short }: { short: boolean }) {
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('is-demo')
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    // Capture phase on window: runs before Lenis or any control sees the event.
    for (const type of BLOCKED) window.addEventListener(type, block, { capture: true, passive: false })

    let cancelled = false
    siteReady.then(async () => {
      if (cancelled) return
      ScrollTrigger.refresh()
      await (short ? shortStory() : fullStory())
      html.classList.add('is-demo-done')
    })

    return () => {
      cancelled = true
      html.classList.remove('is-demo', 'is-demo-done')
      for (const type of BLOCKED) window.removeEventListener(type, block, { capture: true })
    }
  }, [short])

  // A transparent shield over everything, so nothing reacts to the pointer.
  return <div className="demo-shield" aria-hidden="true" />
}
