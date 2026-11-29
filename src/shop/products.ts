import { FLAVOUR_KEYS, FLAVOURS, type FlavourKey } from '../theme/flavours'

/** Prices in euro cents. Fictional products: nothing is ever charged. */
export const PRICE = { bottle: 390, pack: 4200, mixed: 4200 } as const
export const FREE_DELIVERY_FROM = 4000
export const DELIVERY = 490

export type Format = 'bottle' | 'pack'

export interface Product {
  key: FlavourKey
  name: string
  notes: string
}

export const PRODUCTS: Product[] = FLAVOUR_KEYS.map((key) => ({
  key,
  name: `${FLAVOURS[key].name} & ${FLAVOURS[key].botanical}`,
  notes: {
    'blood-orange': 'Bittersweet · Herbal · Amber',
    yuzu: 'Bright · Floral · Honeyed',
    'black-cherry': 'Dark fruit · Cacao · Dry',
    cucumber: 'Cool · Green · Crisp',
  }[key],
}))

/** A cart line id: "<flavour>:bottle", "<flavour>:pack" or "mixed". */
export type LineId = `${FlavourKey}:${Format}` | 'mixed'

export interface LineInfo {
  id: LineId
  title: string
  detail: string
  unit: number
  flavour: FlavourKey | null
}

export function lineInfo(id: LineId): LineInfo {
  if (id === 'mixed') {
    return { id, title: 'The Night Collection', detail: 'Mixed 12-pack · 3 of each', unit: PRICE.mixed, flavour: null }
  }
  const [key, format] = id.split(':') as [FlavourKey, Format]
  const p = PRODUCTS.find((x) => x.key === key)!
  return {
    id,
    title: p.name,
    detail: format === 'pack' ? '12-pack · 330 ml bottles' : 'Single bottle · 330 ml',
    unit: format === 'pack' ? PRICE.pack : PRICE.bottle,
    flavour: key,
  }
}

const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
export const formatPrice = (cents: number) => money.format(cents / 100)
