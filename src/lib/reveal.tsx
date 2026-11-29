import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EASE } from './motion'

gsap.registerPlugin(ScrollTrigger)

/** Lines of text, each behind its own mask, revealed by revealLines(). */
export function Lines({ lines, className }: { lines: readonly string[]; className?: string }) {
  return (
    <>
      {lines.map((line, i) => (
        <span key={i} className={`mask${className ? ` ${className}` : ''}`}>
          <span className="rv-line">{line}</span>
        </span>
      ))}
    </>
  )
}

/**
 * Every [data-reveal] block inside `scope` reveals its .rv-line children
 * line by line (rising from behind their masks) as it scrolls into view.
 * Call inside a gsap.context so it is reverted on unmount.
 */
export function revealLines(scope: Element, reduced: boolean) {
  if (reduced) return
  scope.querySelectorAll<HTMLElement>('[data-reveal]').forEach((block) => {
    const lines = block.querySelectorAll('.rv-line')
    gsap.set(lines, { yPercent: 115 })
    ScrollTrigger.create({
      trigger: block,
      start: 'top 85%',
      once: true,
      onEnter: () =>
        gsap.to(lines, { yPercent: 0, duration: 1.4, stagger: 0.1, ease: EASE.out, delay: Number(block.dataset.reveal) || 0 }),
    })
  })
}
