import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useCart } from './CartContext'

/** Fixed cart pill, top-right. Bumps when something is added. */
export function CartButton() {
  const { count, openCart, open } = useCart()
  const ref = useRef<HTMLButtonElement>(null)
  const prev = useRef(count)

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
