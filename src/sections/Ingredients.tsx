import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EASE } from '../lib/motion'
import { Lines, revealLines } from '../lib/reveal'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../lib/useMediaQuery'
import { FLAVOURS, type FlavourKey } from '../theme/flavours'
import { useFlavour } from '../theme/FlavourContext'
import './Ingredients.css'

gsap.registerPlugin(ScrollTrigger)

interface Botanical {
  flavour: FlavourKey
  name: string
  src: string
  w: number
  h: number
  line: [string, string]
}

const BOTANICALS: Botanical[] = [
  { flavour: 'blood-orange', name: 'Rosemary', src: 'rosemary', w: 873, h: 626, line: ['Cold-steeped sprigs,', 'resinous and green.'] },
  { flavour: 'yuzu', name: 'Elderflower', src: 'elderflower', w: 725, h: 667, line: ['Late-spring blossom,', 'soft as honey.'] },
  { flavour: 'black-cherry', name: 'Cacao', src: 'cacao-pod', w: 807, h: 859, line: ['Raw cacao nibs,', 'dark and bone-dry.'] },
  { flavour: 'cucumber', name: 'Wild mint', src: 'mint', w: 855, h: 804, line: ['Picked wild,', 'cool to the last sip.'] },
]

/** Fictional figures for a fictional drink. */
const STATS = [
  { from: 24, to: 0, unit: 'g', label: 'Added sugar' },
  { from: 0, to: 4, unit: '', label: 'Botanicals' },
  { from: 0, to: 330, unit: 'ml', label: 'In every bottle' },
  { from: 0, to: 42, unit: 'kcal', label: 'Per bottle' },
]

const pad = (n: number) => String(n).padStart(2, '0')

export function Ingredients() {
  const { setActiveFlavour } = useFlavour()
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      revealLines(el, reduced)

      gsap.utils.toArray<HTMLElement>('.ing__row').forEach((row, i) => {
        // Each botanical washes the page into its flavour's colour world.
        ScrollTrigger.create({
          trigger: row,
          start: 'top 55%',
          end: 'bottom 55%',
          onEnter: () => setActiveFlavour(BOTANICALS[i].flavour),
          onEnterBack: () => setActiveFlavour(BOTANICALS[i].flavour),
        })
        if (reduced) return
        // The cut-out rotates slowly in, settles, and keeps turning as it leaves.
        const dir = i % 2 ? -1 : 1
        const art = row.querySelector('.ing__art')
        gsap
          .timeline({ scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true } })
          .fromTo(
            art,
            { rotation: -110 * dir, scale: 0.55, xPercent: 40 * dir, autoAlpha: 0 },
            { rotation: 0, scale: 1, xPercent: 0, autoAlpha: 1, ease: EASE.soft, duration: 0.5 },
          )
          .to(art, { rotation: 14 * dir, scale: 0.94, ease: 'none', duration: 0.5 })
      })

      // Count-ups.
      gsap.utils.toArray<HTMLElement>('.ing__num-value').forEach((node, i) => {
        const stat = STATS[i]
        if (reduced) return
        const counter = { v: stat.from }
        node.textContent = String(stat.from)
        ScrollTrigger.create({
          trigger: node,
          start: 'top 85%',
          once: true,
          onEnter: () =>
            gsap.to(counter, {
              v: stat.to,
              duration: 2.4,
              delay: i * 0.12,
              ease: EASE.out,
              onUpdate: () => {
                node.textContent = String(Math.round(counter.v))
              },
            }),
        })
      })
    }, el)
    return () => ctx.revert()
  }, [reduced, setActiveFlavour])

  return (
    <section ref={root} id="ingredients" className="ing" aria-labelledby="ing-title">
      <header className="ing__intro">
        <p className="label ing__label" data-reveal>
          <Lines lines={['Ingredients']} />
        </p>
        <h2 id="ing-title" className="ing__title" data-reveal="0.1">
          <Lines lines={['Four botanicals.', 'Nothing else.']} />
        </h2>
        <p className="ing__lede" data-reveal="0.35">
          <Lines lines={['Pressed fruit, sparkling water', 'and one botanical in every bottle.']} />
        </p>
      </header>

      {BOTANICALS.map((b, i) => {
        const f = FLAVOURS[b.flavour]
        return (
          <article key={b.name} className={`ing__row${i % 2 ? ' ing__row--flip' : ''}`}>
            <div className="ing__art-wrap" aria-hidden="true">
              <div className="ing__halo" />
              <div className="ing__art">
                <img
                  className={`cutout cutout--near${i % 2 ? '' : ' rim-left'}`}
                  src={`/assets/cutouts/${b.src}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={b.w}
                  height={b.h}
                />
              </div>
            </div>
            <div className="ing__text" data-reveal>
              <p className="label ing__index">
                <Lines lines={[`${pad(i + 1)} / ${pad(BOTANICALS.length)}`]} />
              </p>
              <h3 className="ing__name">
                <Lines lines={[b.name]} />
              </h3>
              <p className="ing__line">
                <Lines lines={b.line} />
              </p>
              <p className="label ing__in">
                <Lines lines={[`In ${f.name} & ${f.botanical}`]} />
              </p>
            </div>
          </article>
        )
      })}

      <dl className="ing__stats">
        {STATS.map((s) => (
          <div key={s.label} className="ing__stat">
            <dt className="label ing__stat-label">{s.label}</dt>
            <dd className="ing__num">
              <span className="ing__num-value">{s.to}</span>
              {s.unit && <span className="ing__num-unit">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
