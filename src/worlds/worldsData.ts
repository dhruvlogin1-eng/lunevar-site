import type { FlavourKey } from '../theme/flavours'

export type Depth = 'far' | 'mid' | 'near'

/** Placement as CSS lengths: d = desktop, m = phone. rot in degrees. */
export interface Place {
  top?: string
  left?: string
  right?: string
  bottom?: string
  w: string
  rot?: number
}

export interface WorldCutout {
  src: string
  depth: Depth
  d: Place
  m: Place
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

const c = (name: string, depth: Depth, w: number, h: number, d: Place, m: Place, rimLeft = false): WorldCutout => ({
  src: `/assets/cutouts/${name}.webp`,
  depth,
  d,
  m,
  w,
  h,
  rimLeft,
})

/*
 * Each world gets its own composition. Safe zones (desktop): copy on the
 * left 4–45% x 28–72% y, controls bottom-left, bottle at ~66–81% x.
 */

export const WORLDS: World[] = [
  {
    key: 'blood-orange',
    headline: ['Dusk,', 'in a bottle.'],
    note: ['Bittersweet blood orange, a breath of rosemary,', 'and a long amber finish.'],
    cutouts: [
      c('rosemary', 'far', 873, 626, { top: '5%', left: '7%', w: '10vw', rot: -24 }, { top: '3%', right: '3%', w: '19vw', rot: -24 }, true),
      c('blood-orange-slice', 'mid', 787, 785, { top: '9%', right: '2%', w: '9vw', rot: 20 }, { top: '24%', left: '-7%', w: '25vw' }, true),
      c('blood-orange-half', 'near', 780, 742, { bottom: '-17%', left: '33%', w: '19vw', rot: -12 }, { top: '41%', right: '-15%', w: '42vw' }, true),
    ],
  },
  {
    key: 'yuzu',
    headline: ['First light,', 'bottled.'],
    note: ['Bright yuzu zest over soft elderflower,', 'with a clean, honeyed sparkle.'],
    cutouts: [
      c('elderflower', 'far', 725, 667, { top: '6%', left: '34%', w: '8vw', rot: 10 }, { top: '4%', left: '4%', w: '17vw' }, true),
      c('yuzu-slice', 'mid', 789, 782, { top: '75%', left: '27%', w: '7vw', rot: 35 }, { top: '19%', right: '-4%', w: '22vw' }, true),
      c('yuzu-half', 'near', 781, 742, { top: '-12%', right: '-5%', w: '21vw', rot: 168 }, { top: '37%', left: '-17%', w: '44vw', rot: 20 }),
    ],
  },
  {
    key: 'black-cherry',
    headline: ['Midnight,', 'uncorked.'],
    note: ['Dark cherry and raw cacao,', 'velvet on the tongue, dry at the end.'],
    cutouts: [
      c('cacao-pod', 'far', 807, 859, { top: '7%', left: '45%', w: '8vw', rot: -35 }, { top: '13%', left: '2%', w: '18vw', rot: -30 }, true),
      c('dark-chocolate', 'mid', 837, 531, { top: '75%', left: '7%', w: '10vw', rot: -14 }, { top: '45%', right: '-5%', w: '27vw', rot: 12 }, true),
      c('cherry-pair', 'near', 740, 827, { top: '-3%', right: '-2%', w: '17vw', rot: 14 }, { top: '1%', right: '-9%', w: '34vw', rot: 10 }, true),
    ],
  },
  {
    key: 'cucumber',
    headline: ['The garden', 'after dark.'],
    note: ['Cool cucumber and wild mint,', 'crisp as the night air.'],
    cutouts: [
      c('mint', 'far', 855, 804, { top: '5%', left: '8%', w: '8vw', rot: 18 }, { top: '3%', right: '4%', w: '16vw' }, true),
      c('cucumber-slice-2', 'mid', 437, 441, { top: '11%', left: '52%', w: '7.5vw' }, { top: '30%', left: '-5%', w: '22vw' }, true),
      c('cucumber-ribbon', 'near', 1000, 708, { top: '-7%', right: '-6%', w: '23vw', rot: 150 }, { top: '1%', left: '-14%', w: '40vw', rot: 10 }, true),
    ],
  },
]

export const worldPhoto = (key: FlavourKey, mobile = false) =>
  `/assets/photos/world-${key}${mobile ? '-m' : ''}.webp`

/** Bottle position in every world photo (fraction of width / height). */
export const WORLD_BOTTLE = { x: 0.71, y: 0.48 } as const
export const WORLD_ASPECT = 2400 / 1340

/** World 04 holds a little longer before the section un-pins (in steps). */
export const WORLDS_HOLD = 0.6

/** Page scroll position for the middle of flavour i's scroll band. */
export function worldScrollY(section: HTMLElement, i: number): number {
  const top = section.getBoundingClientRect().top + window.scrollY
  const travel = section.offsetHeight - window.innerHeight
  return top + ((i + 0.5) / (WORLDS.length + WORLDS_HOLD)) * travel
}
