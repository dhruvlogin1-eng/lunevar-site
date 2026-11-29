/**
 * Flavour metadata. Colours live ONLY in src/styles/tokens.css as CSS
 * variables (--flavour-accent, --flavour-bg, --flavour-glow). Read them
 * with getComputedStyle when a value is needed outside CSS (e.g. WebGL).
 */
export const FLAVOUR_KEYS = ['blood-orange', 'yuzu', 'black-cherry', 'cucumber'] as const

export type FlavourKey = (typeof FLAVOUR_KEYS)[number]

export interface Flavour {
  key: FlavourKey
  name: string
  botanical: string
  mood: string
}

export const FLAVOURS: Record<FlavourKey, Flavour> = {
  'blood-orange': { key: 'blood-orange', name: 'Blood Orange', botanical: 'Rosemary', mood: 'Dusk' },
  yuzu: { key: 'yuzu', name: 'Yuzu', botanical: 'Elderflower', mood: 'Dawn' },
  'black-cherry': { key: 'black-cherry', name: 'Black Cherry', botanical: 'Cacao', mood: 'Midnight' },
  cucumber: { key: 'cucumber', name: 'Cucumber', botanical: 'Wild Mint', mood: 'Night garden' },
}

export const DEFAULT_FLAVOUR: FlavourKey = 'blood-orange'

export function isFlavourKey(value: unknown): value is FlavourKey {
  return typeof value === 'string' && (FLAVOUR_KEYS as readonly string[]).includes(value)
}

