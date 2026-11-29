import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { HONESTY_NOTE } from '../lib/honesty'
import { getLenis } from '../lib/smoothScroll'
import { PHONE_QUERY } from '../lib/useMediaQuery'
import { LABEL_FADE_START, silhouetteMaskUrl } from '../hero/bottleShape'
import { FLAVOUR_KEYS } from '../theme/flavours'
import { useCart } from './CartContext'
import { FREE_DELIVERY_FROM, formatPrice, lineInfo, type LineId } from './products'
import { Stepper } from './Stepper'
import './shop-ui.css'

const MASK = silhouetteMaskUrl('all', LABEL_FADE_START)
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

export function CartDrawer() {
  const cart = useCart()
  const { open, view, closeCart } = cart
  const panel = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  // Open: remember focus, stop smooth scroll, lock the page; close: undo.
  useEffect(() => {
    if (!open) return
    returnTo.current = document.activeElement as HTMLElement | null
    getLenis()?.stop()
    document.documentElement.classList.add('is-locked')
    const id = window.setTimeout(() => heading.current?.focus(), 60)
    return () => {
      window.clearTimeout(id)
      getLenis()?.start()
      document.documentElement.classList.remove('is-locked')
      returnTo.current?.focus()
    }
  }, [open])

  // Each new view moves focus to its heading, for screen readers and keyboards.
  useEffect(() => {
    if (open) heading.current?.focus()
  }, [view, open])

  // Esc closes; Tab stays inside the drawer.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeCart()
      return
    }
    if (e.key !== 'Tab' || !panel.current) return
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const title = view === 'checkout' ? 'Checkout' : view === 'confirmation' ? 'Order placed' : 'Your cart'

  return (
    <div className={`drawer${open ? ' is-open' : ''}`} inert={!open}>
      <div className="drawer__scrim" onClick={closeCart} aria-hidden="true" />
      <aside
        ref={panel}
        className="drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        onKeyDown={onKeyDown}
        data-lenis-prevent
      >
        <header className="drawer__head">
          <h2 id="drawer-title" ref={heading} tabIndex={-1} className="drawer__title">
            {title}
          </h2>
          <button type="button" className="drawer__close" onClick={closeCart} aria-label="Close cart">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
        </header>
        <div className="drawer__body">
          {view === 'cart' && <CartView />}
          {view === 'checkout' && <CheckoutView />}
          {view === 'confirmation' && <ConfirmationView />}
        </div>
      </aside>
    </div>
  )
}

function ThumbBottle({ flavour, i }: { flavour: string; i?: number }) {
  return (
    <picture className="line__bottle" style={i === undefined ? undefined : { ['--i' as string]: i }}>
      <source media={PHONE_QUERY} srcSet={`/assets/photos/bottle-${flavour}-m.webp`} />
      <img src={`/assets/photos/bottle-${flavour}.webp`} alt="" loading="lazy" decoding="async" style={{ maskImage: MASK, WebkitMaskImage: MASK }} />
    </picture>
  )
}

function Thumb({ id }: { id: LineId }) {
  const info = lineInfo(id)
  return (
    <div
      className={`line__thumb${info.flavour ? '' : ' line__thumb--mixed'}`}
      style={{ ['--card-accent' as string]: info.flavour ? `var(--c-${info.flavour})` : 'var(--flavour-accent)' }}
      aria-hidden="true"
    >
      {info.flavour ? (
        <ThumbBottle flavour={info.flavour} />
      ) : (
        // The mixed pack: all four bottles, side by side.
        FLAVOUR_KEYS.map((key, i) => <ThumbBottle key={key} flavour={key} i={i} />)
      )}
    </div>
  )
}

function Totals() {
  const { subtotal, delivery, total } = useCart()
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      <div>
        <dt>Delivery</dt>
        <dd>{delivery === 0 ? 'Free' : formatPrice(delivery)}</dd>
      </div>
      <div className="totals__total">
        <dt>Total</dt>
        <dd>{formatPrice(total)}</dd>
      </div>
    </dl>
  )
}

function CartView() {
  const { cart, setQty, remove, subtotal, setView, closeCart } = useCart()
  const lines = Object.entries(cart) as Array<[LineId, number]>

  if (!lines.length) {
    return (
      <div className="drawer__empty">
        <p className="drawer__big">Nothing poured yet.</p>
        <p className="drawer__muted">Pick a flavour, or the mixed pack, from the shop.</p>
        <a
          className="btn"
          href="#shop"
          onClick={(e) => {
            e.preventDefault()
            closeCart()
            window.setTimeout(() => getLenis()?.scrollTo('#shop') ?? document.getElementById('shop')?.scrollIntoView(), 120)
          }}
        >
          Go to the shop
        </a>
      </div>
    )
  }

  return (
    <>
      <ul className="lines">
        {lines.map(([id, qty]) => {
          const info = lineInfo(id)
          return (
            <li key={id} className="line">
              <Thumb id={id} />
              <div className="line__info">
                <p className="line__title">{info.title}</p>
                <p className="line__detail">
                  {info.detail} · {formatPrice(info.unit)}
                </p>
                <div className="line__row">
                  <Stepper value={qty} min={0} onChange={(v) => setQty(id, v)} label={`Quantity of ${info.title}, ${info.detail}`} />
                  <button type="button" className="line__remove" onClick={() => remove(id)}>
                    Remove<span className="visually-hidden"> {info.title}, {info.detail}</span>
                  </button>
                </div>
              </div>
              <p className="line__price">{formatPrice(info.unit * qty)}</p>
            </li>
          )
        })}
      </ul>
      {subtotal < FREE_DELIVERY_FROM && (
        <p className="drawer__muted drawer__nudge">{formatPrice(FREE_DELIVERY_FROM - subtotal)} more for free delivery.</p>
      )}
      <Totals />
      <button type="button" className="btn btn--solid drawer__cta" onClick={() => setView('checkout')}>
        Checkout
      </button>
      <p className="drawer__demo">Demo - no payment is taken</p>
    </>
  )
}

interface Fields {
  name: string
  email: string
  street: string
  postcode: string
  city: string
}

const EMPTY: Fields = { name: '', email: '', street: '', postcode: '', city: '' }

function validate(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {}
  if (!f.name.trim()) e.name = 'Please enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Please enter a valid email address.'
  if (!f.street.trim()) e.street = 'Please enter a street address.'
  if (!f.postcode.trim()) e.postcode = 'Please enter a postcode.'
  if (!f.city.trim()) e.city = 'Please enter a city.'
  return e
}

function CheckoutView() {
  const { placeOrder, setView, count } = useCart()
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({})
  const form = useRef<HTMLFormElement>(null)
  const uid = useId()

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(fields)
    setErrors(found)
    const firstBad = (Object.keys(EMPTY) as Array<keyof Fields>).find((k) => found[k])
    if (firstBad) {
      form.current?.querySelector<HTMLInputElement>(`[name="${firstBad}"]`)?.focus()
      return
    }
    // Nothing is sent anywhere: the order is created in this browser only.
    placeOrder(fields.name.trim())
  }

  const field = (key: keyof Fields, label: string, type = 'text', autoComplete?: string) => (
    <div className={`field${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`${uid}-${key}`}>{label}</label>
      <input
        id={`${uid}-${key}`}
        name={key}
        type={type}
        autoComplete={autoComplete}
        value={fields[key]}
        onChange={(e) => {
          const next = { ...fields, [key]: e.target.value }
          setFields(next)
          // Once a field has an error, re-check it as the user types.
          if (errors[key]) setErrors((errs) => ({ ...errs, [key]: validate(next)[key] }))
        }}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${uid}-${key}-err` : undefined}
      />
      {errors[key] && (
        <p id={`${uid}-${key}-err`} className="field__error">
          {errors[key]}
        </p>
      )}
    </div>
  )

  if (!count) {
    return (
      <div className="drawer__empty">
        <p className="drawer__big">Your cart is empty.</p>
        <button type="button" className="btn" onClick={() => setView('cart')}>
          Back to cart
        </button>
      </div>
    )
  }

  return (
    <form ref={form} className="checkout" onSubmit={onSubmit} noValidate>
      <div className="demo-banner" role="note">
        <p className="demo-banner__title">Demo - no payment is taken</p>
        <p className="demo-banner__text">{HONESTY_NOTE}</p>
      </div>
      {field('name', 'Full name', 'text', 'name')}
      {field('email', 'Email', 'email', 'email')}
      {field('street', 'Street address', 'text', 'street-address')}
      <div className="field-row">
        {field('postcode', 'Postcode', 'text', 'postal-code')}
        {field('city', 'City', 'text', 'address-level2')}
      </div>
      <Totals />
      <button type="submit" className="btn btn--solid drawer__cta">
        Place demo order
      </button>
      <button type="button" className="drawer__back" onClick={() => setView('cart')}>
        Back to cart
      </button>
    </form>
  )
}

function ConfirmationView() {
  const { lastOrder, closeCart } = useCart()
  if (!lastOrder) return null
  return (
    <div className="confirm">
      <p className="label drawer__muted">Order code</p>
      <p className="confirm__code">{lastOrder.code}</p>
      <p className="confirm__thanks">Thank you, {lastOrder.name.split(' ')[0]}.</p>
      <ul className="confirm__lines">
        {lastOrder.lines.map((l) => {
          const info = lineInfo(l.id)
          return (
            <li key={l.id}>
              <span>
                {l.qty} × {info.title} <small>{info.detail}</small>
              </span>
              <span>{formatPrice(info.unit * l.qty)}</span>
            </li>
          )
        })}
        <li className="confirm__total">
          <span>Total</span>
          <span>{formatPrice(lastOrder.total)}</span>
        </li>
      </ul>
      <div className="demo-banner" role="note">
        <p className="demo-banner__title">Demo - no payment is taken</p>
        <p className="demo-banner__text">Nothing will be charged or shipped. {HONESTY_NOTE}</p>
      </div>
      <button type="button" className="btn btn--solid drawer__cta" onClick={closeCart}>
        Back to the night
      </button>
    </div>
  )
}
