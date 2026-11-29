import { HONESTY_NOTE } from '../lib/honesty'
import './Footer.css'

export function Footer() {
  return (
    <footer id="footer" className="footer">
      <p className="display footer__wordmark">LUNEVAR</p>
      <p className="label footer__note">{HONESTY_NOTE}</p>
    </footer>
  )
}
