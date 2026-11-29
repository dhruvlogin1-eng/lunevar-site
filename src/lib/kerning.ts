/**
 * Splitting a word into one span per letter (for masked reveals) loses the
 * font's kerning pairs, e.g. "VA" gaps open up. This measures each pair in
 * the live font and restores it as a negative/positive margin in em, so it
 * scales with the font size.
 */
export function restoreKerning(container: HTMLElement, letters: HTMLElement[]): void {
  const probe = document.createElement('span')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;pointer-events:none;'
  container.appendChild(probe)

  const width = (text: string) => {
    probe.textContent = text
    return probe.getBoundingClientRect().width
  }
  const fontSize = parseFloat(getComputedStyle(container).fontSize)

  for (let i = 1; i < letters.length; i++) {
    const a = letters[i - 1].textContent ?? ''
    const b = letters[i].textContent ?? ''
    const kern = width(a + b) - width(a) - width(b)
    letters[i].style.marginLeft = `${(kern / fontSize).toFixed(4)}em`
  }

  probe.remove()
}
