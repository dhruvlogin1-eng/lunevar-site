import { HONESTY_NOTE } from '../lib/honesty'
import { getLenis } from '../lib/smoothScroll'
import './Footer.css'

const LINKS = [
  { href: '#flavour-worlds', label: 'Flavours' },
  { href: '#ingredients', label: 'Ingredients' },
  { href: '#pour', label: 'The pour' },
  { href: '#shop', label: 'Shop' },
]

/** In-page links glide with Lenis when it's running; plain anchors otherwise. */
function onNav(e: React.MouseEvent<HTMLAnchorElement>) {
  const lenis = getLenis()
  const href = e.currentTarget.getAttribute('href')
  if (!lenis || !href) return
  e.preventDefault()
  lenis.scrollTo(href, { duration: 1.6 })
  history.replaceState(null, '', href)
}

export function Footer() {
  return (
    <footer id="footer" className="footer">
      <div className="footer__top">
        <p className="display footer__wordmark">LUNEVAR</p>
        <nav aria-label="Footer">
          <ul className="footer__nav">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a className="label" href={l.href} onClick={onNav}>
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a className="label" href="#hero" onClick={onNav}>
                Back to top
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="footer__bottom">
        <p className="footer__note">{HONESTY_NOTE}</p>
        <p className="label footer__meta">Sparkling botanicals, bottled after dark · 2026</p>
      </div>
    </footer>
  )
}
