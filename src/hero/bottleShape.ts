/**
 * Geometry of the bottle inside public/assets/photos/bottle-*.webp, in the
 * photo's own pixel space (2248 x 1396, y down). Traced from the image.
 * Shared by the CSS silhouette mask (so the wordmark can sit *behind* the
 * bottle) and the WebGL bubble shader (so bubbles stay in the liquid).
 */
export const PHOTO_W = 2248
export const PHOTO_H = 1396
export const BOTTLE_CX = 1123

/** [y, half-width] pairs from the cap top down to the bottom of the frame. */
export const PROFILE: ReadonlyArray<readonly [number, number]> = [
  [78, 62],
  [86, 84],
  [96, 90],
  [203, 91],
  [208, 81],
  [260, 85],
  [300, 88],
  [380, 96],
  [460, 102],
  [540, 109],
  [580, 115],
  [600, 123],
  [625, 140],
  [650, 153],
  [675, 165],
  [700, 173],
  [750, 181],
  [800, 184],
  [1396, 185],
]

/** Liquid surface and the opaque paper label (bubbles hide behind it). */
export const LIQUID_TOP = 345
export const LABEL = { x0: 950, x1: 1296, y0: 832, y1: 1238 } as const

/** Where the bottle dissolves into darkness at the bottom of the frame. */
export const FADE_START = 1120
/** Shop variant: the photo ends just below the label, so fade only after it. */
export const LABEL_FADE_START = 1262

/** The cap ends here; the open mouth of the bottle sits just below. */
export const CAP_BOTTOM = 205
export const MOUTH_Y = 212

function halfWidthAt(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [y1, w1] = PROFILE[i]
    if (y <= y1) {
      const [y0, w0] = PROFILE[i - 1]
      return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
    }
  }
  return PROFILE[PROFILE.length - 1][1]
}

/** The profile clipped to [y0, y1], with interpolated end points. */
function profileSlice(y0: number, y1: number): Array<[number, number]> {
  const inside = PROFILE.filter(([y]) => y > y0 && y < y1).map(([y, hw]) => [y, hw] as [number, number])
  const start = Math.max(y0, PROFILE[0][0])
  return [[start, halfWidthAt(start)], ...inside, [y1, halfWidthAt(y1)]]
}

/**
 * Bottle-shaped alpha mask with a soft bottom fade, as a CSS url().
 * part: the whole bottle, only the cap, or the bottle without its cap.
 */
export function silhouetteMaskUrl(part: 'all' | 'cap' | 'body' = 'all', fadeStart = FADE_START): string {
  const range: [number, number] =
    part === 'cap' ? [0, CAP_BOTTOM] : part === 'body' ? [CAP_BOTTOM, PHOTO_H] : [0, PHOTO_H]
  const profile = profileSlice(...range)
  const right = profile.map(([y, hw]) => `${BOTTLE_CX + hw},${y}`)
  const left = [...profile].reverse().map(([y, hw]) => `${BOTTLE_CX - hw},${y}`)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PHOTO_W} ${PHOTO_H}" preserveAspectRatio="none">` +
    `<defs>` +
    `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" y1="${fadeStart}" x2="0" y2="${PHOTO_H}">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
    `</linearGradient>` +
    `<filter id="b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>` +
    `</defs>` +
    `<polygon points="${[...right, ...left].join(' ')}" fill="url(#f)" filter="url(#b)"/>` +
    `</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** GLSL: half-width of the bottle at photo-space y (0 above the cap). */
export function glslHalfWidth(): string {
  const n = PROFILE.length
  const ys = PROFILE.map(([y]) => y.toFixed(1)).join(', ')
  const hws = PROFILE.map(([, hw]) => hw.toFixed(1)).join(', ')
  return /* glsl */ `
    const int PROFILE_N = ${n};
    const float PROFILE_Y[PROFILE_N] = float[PROFILE_N](${ys});
    const float PROFILE_HW[PROFILE_N] = float[PROFILE_N](${hws});
    float bottleHalfWidth(float y) {
      if (y < PROFILE_Y[0]) return 0.0;
      for (int i = 1; i < PROFILE_N; i++) {
        if (y <= PROFILE_Y[i]) {
          float t = (y - PROFILE_Y[i - 1]) / (PROFILE_Y[i] - PROFILE_Y[i - 1]);
          return mix(PROFILE_HW[i - 1], PROFILE_HW[i], t);
        }
      }
      return PROFILE_HW[PROFILE_N - 1];
    }
  `
}
