import type { FlavourKey } from '../theme/flavours'

export type Depth = 'far' | 'mid' | 'near'

export interface WorldCutout {
  src: string
  depth: Depth
  /** Natural size, for width/height attributes (no layout shift). */
  w: number
  h: number
  /** Which side the rim light hits: the bottle is on the right of every photo. */
  rimLeft?: boolean
}

export interface World {
  key: FlavourKey
  headline: [string, string]
  note: [string, string]
  cutouts: [WorldCutout, WorldCutout, WorldCutout] // far, mid, near
}

const c = (name: string, depth: Depth, w: number, h: number, rimLeft = false): WorldCutout => ({
  src: `/assets/cutouts/${name}.webp`,
  depth,
  w,
  h,
  rimLeft,
})

export const WORLDS: World[] = [
  {
    key: 'blood-orange',
    headline: ['Dusk,', 'in a bottle.'],
    note: ['Bittersweet blood orange, a breath of rosemary,', 'and a long amber finish.'],
    cutouts: [c('rosemary', 'far', 873, 626, true), c('blood-orange-slice', 'mid', 787, 785), c('blood-orange-half', 'near', 780, 742, true)],
  },
  {
    key: 'yuzu',
    headline: ['First light,', 'bottled.'],
    note: ['Bright yuzu zest over soft elderflower,', 'with a clean, honeyed sparkle.'],
    cutouts: [c('elderflower', 'far', 725, 667, true), c('yuzu-slice', 'mid', 789, 782), c('yuzu-half', 'near', 781, 742, true)],
  },
  {
    key: 'black-cherry',
    headline: ['Midnight,', 'uncorked.'],
    note: ['Dark cherry and raw cacao,', 'velvet on the tongue, dry at the end.'],
    cutouts: [c('cacao-pod', 'far', 807, 859, true), c('dark-chocolate', 'mid', 837, 531), c('cherry-pair', 'near', 740, 827, true)],
  },
  {
    key: 'cucumber',
    headline: ['The garden', 'after dark.'],
    note: ['Cool cucumber and wild mint,', 'crisp as the night air.'],
    cutouts: [c('mint', 'far', 855, 804, true), c('cucumber-slice-2', 'mid', 437, 441), c('cucumber-ribbon', 'near', 1000, 708, true)],
  },
]

export const worldPhoto = (key: FlavourKey, mobile = false) =>
  `/assets/photos/world-${key}${mobile ? '-m' : ''}.webp`

/** Bottle position in every world photo (fraction of width / height). */
export const WORLD_BOTTLE = { x: 0.71, y: 0.48 } as const
export const WORLD_ASPECT = 2400 / 1340
