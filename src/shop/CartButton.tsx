import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useCart } from './CartContext'

/** Text: measured by its actual glyphs, not its (often full-width) box. */
const KEEP_CLEAR_TEXT = [
  // The hero wordmark's capitals never rise above the pill (only its line box does).
  'h1:not(.hero__wordmark)',
  'h2',
  'h3',
  '.label',
  '.worlds__note',
  '.ing__line',
  '.ing__lede',
  '.shop__aside',
  '.footer__note',
].join(',')
/** Product cards: the whole card is kept clear. */
const KEEP_CLEAR_BOX = '.card, .mixed'

/** Fixed cart pill, top-right. Bumps when something is added. */
export function CartButton() {
  const { count, openCart, open } = useCart()
  const ref = useRef<HTMLButtonElement>(null)
  const prev = useRef(count)

  // Keep clear of content: if a heading, product control or line of copy
  // would sit under the pill, tuck it away until the area is clear again.
  useEffect(() => {
    const pill = ref.current
    if (!pill) return
    let raf = 0
    const check = () => {
      raf = 0
      const pad = 4
      const slot = {
        l: pill.offsetLeft - pad,
        t: pill.offsetTop - pad,
        r: pill.offsetLeft + pill.offsetWidth + pad,
        b: pill.offsetTop + pill.offsetHeight + pad,
      }
      const hits = (e: DOMRect) => {
        if (!e.width || !e.height) return false
        const ix = Math.min(slot.r, e.right) - Math.max(slot.l, e.left)
        const iy = Math.min(slot.b, e.bottom) - Math.max(slot.t, e.top)
        return ix > 2 && iy > 2
      }
      const range = document.createRange()
      let blocked = false
      for (const el of document.querySelectorAll(KEEP_CLEAR_BOX)) {
        if (hits(el.getBoundingClientRect())) {
          blocked = true
          break
        }
      }
      if (!blocked) {
        for (const el of document.querySelectorAll(KEEP_CLEAR_TEXT)) {
          if (pill.contains(el)) continue
          // Cheap reject on the box first, then the real text extent.
          if (!hits(el.getBoundingClientRect())) continue
          range.selectNodeContents(el)
          if (hits(range.getBoundingClientRect())) {
            blocked = true
            break
          }
        }
      }
      pill.classList.toggle('is-tucked', blocked)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Content also moves without scrolling (the flavour slides, reveals).
    const timer = window.setInterval(schedule, 500)
    schedule()
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.clearInterval(timer)
      cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => {
    if (count > prev.current && ref.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(ref.current, { scale: 1.12 }, { scale: 1, duration: 0.9, ease: 'expo.out' })
    }
    prev.current = count
  }, [count])

  return (
    <button
      ref={ref}
      type="button"
      className="cart-pill"
      onClick={() => openCart('cart')}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
    >
      <span className="label">Cart</span>
      <span className="cart-pill__count" aria-hidden="true">
        {count}
      </span>
    </button>
  )
}
