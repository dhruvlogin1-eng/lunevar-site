import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { LABEL_FADE_START, silhouetteMaskUrl } from '../hero/bottleShape'
import { Lines, revealLines } from '../lib/reveal'
import { PHONE_QUERY, REDUCED_MOTION_QUERY, useMediaQuery } from '../lib/useMediaQuery'
import { useCart } from '../shop/CartContext'
import { PRICE, PRODUCTS, formatPrice, type Format, type LineId, type Product } from '../shop/products'
import { Stepper } from '../shop/Stepper'
import { FLAVOUR_KEYS, FLAVOURS, type FlavourKey } from '../theme/flavours'
import './Shop.css'

const MASK = silhouetteMaskUrl('all', LABEL_FADE_START)
const maskStyle = { maskImage: MASK, WebkitMaskImage: MASK }
const pad = (n: number) => String(n).padStart(2, '0')



export function Shop() {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      revealLines(el, reduced)
      if (reduced) return
      gsap.from('.card, .mixed', {
        y: 60,
        autoAlpha: 0,
        duration: 1.4,
        stagger: 0.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.shop__grid', start: 'top 85%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={root} id="shop" className="shop" aria-labelledby="shop-title">
      <header className="shop__head">
        <div>
          <p className="label shop__label" data-reveal>
            <Lines lines={['The shop']} />
          </p>
          <h2 id="shop-title" className="shop__title" data-reveal="0.1">
            <Lines lines={['Take the night', 'home.']} />
          </h2>
        </div>
        <p className="shop__aside" data-reveal="0.3">
          <Lines lines={[`${formatPrice(PRICE.bottle)} a bottle, ${formatPrice(PRICE.pack)} a 12-pack.`, 'Free delivery from €40. Demo store only.']} />
        </p>
      </header>

      <div className="shop__grid">
        {PRODUCTS.map((p, i) => (
          <ProductCard key={p.key} product={p} index={i} />
        ))}
      </div>

      <MixedCard />
    </section>
  )
}

function useAdded(): [boolean, () => void] {
  const [added, setAdded] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return [
    added,
    () => {
      setAdded(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setAdded(false), 1800)
    },
  ]
}

function cardVars(key: FlavourKey): React.CSSProperties {
  return { ['--card-accent' as string]: `var(--c-${key})`, ['--card-bg' as string]: `var(--bg-${key})` }
}

function BottlePhoto({ flavour, className }: { flavour: FlavourKey; className?: string }) {
  return (
    <picture className={className}>
      <source media={PHONE_QUERY} srcSet={`/assets/photos/bottle-${flavour}-m.webp`} />
      <img
        src={`/assets/photos/bottle-${flavour}.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        width="2248"
        height="1396"
        style={maskStyle}
      />
    </picture>
  )
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  const { add } = useCart()
  const [format, setFormat] = useState<Format>('bottle')
  const [qty, setQty] = useState(1)
  const [added, flashAdded] = useAdded()
  const f = FLAVOURS[product.key]
  const unit = format === 'pack' ? PRICE.pack : PRICE.bottle
  const titleId = `card-${product.key}`

  return (
    <article className="card" style={cardVars(product.key)} aria-labelledby={titleId}>
      <div className="card__media">
        <div className="card__glow" aria-hidden="true" />
        <BottlePhoto flavour={product.key} className="card__photo" />
      </div>
      <div className="card__body">
        <p className="label card__index">
          Nº {pad(index + 1)} · {f.mood}
        </p>
        <h3 id={titleId} className="card__name">
          {f.name} <em>&amp; {f.botanical}</em>
        </h3>
        <p className="label card__notes">{product.notes}</p>

        {/* Pinned to the bottom of the card, so all four line up. */}
        <div className="card__buy">
        <fieldset className="card__formats">
          <legend className="visually-hidden">Size of {product.name}</legend>
          {(['bottle', 'pack'] as const).map((fmt) => (
            <label key={fmt} className="card__format">
              <input
                type="radio"
                name={`format-${product.key}`}
                value={fmt}
                checked={format === fmt}
                onChange={() => setFormat(fmt)}
              />
              <span>
                {fmt === 'pack' ? '12-pack' : 'Bottle'} <b>{formatPrice(fmt === 'pack' ? PRICE.pack : PRICE.bottle)}</b>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="card__row">
          <Stepper value={qty} onChange={(v) => setQty(Math.max(1, v))} label={`Quantity of ${product.name}`} />
          <p className="card__total" aria-label={`Total ${formatPrice(unit * qty)}`}>
            {formatPrice(unit * qty)}
          </p>
        </div>
        <button
          type="button"
          className={`btn card__add${added ? ' is-added' : ''}`}
          onClick={() => {
            add(`${product.key}:${format}` as LineId, qty)
            flashAdded()
          }}
        >
          <span aria-live="polite">{added ? 'Added to cart' : 'Add to cart'}</span>
        </button>
        </div>
      </div>
    </article>
  )
}

function MixedCard() {
  const { add } = useCart()
  const [qty, setQty] = useState(1)
  const [added, flashAdded] = useAdded()
  return (
    <article className="mixed" aria-labelledby="mixed-title">
      <div className="mixed__media" aria-hidden="true">
        <div className="mixed__glow" />
        {FLAVOUR_KEYS.map((key, i) => (
          <div key={key} className="mixed__bottle" style={{ ['--i' as string]: i, ...cardVars(key) }}>
            <BottlePhoto flavour={key} />
          </div>
        ))}
      </div>
      <div className="mixed__body">
        <p className="label card__index">Mixed 12-pack · three of each</p>
        <h3 id="mixed-title" className="mixed__name">
          The Night <em>Collection</em>
        </h3>
        <p className="mixed__note">Dusk, dawn, midnight and the garden after dark, in one box.</p>
        <div className="card__row">
          <Stepper value={qty} onChange={(v) => setQty(Math.max(1, v))} label="Quantity of The Night Collection" />
          <p className="card__total">{formatPrice(PRICE.mixed * qty)}</p>
        </div>
        <button
          type="button"
          className={`btn card__add${added ? ' is-added' : ''}`}
          onClick={() => {
            add('mixed', qty)
            flashAdded()
          }}
        >
          <span aria-live="polite">{added ? 'Added to cart' : 'Add to cart'}</span>
        </button>
      </div>
    </article>
  )
}
