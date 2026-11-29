import { BOTTLE_CX, MOUTH_Y, PHOTO_H, PHOTO_W } from '../hero/bottleShape'

/** Where the bottle pivots while pouring: the middle of its body. */
export const PIVOT = { x: BOTTLE_CX / PHOTO_W, y: 900 / PHOTO_H }
/** Bottle angle while pouring (CSS degrees, negative = counter-clockwise). */
export const POUR_ANGLE = -112
export const POUR_ANGLE_EMPTY = -124

export interface PourLayout {
  W: number
  H: number
  glass: {
    cx: number
    top: number
    bottom: number
    h: number
    wTop: number
    wBot: number
    /** interior: inset walls and a thick base */
    innerTop: number
    innerBottom: number
    innerWTop: number
    innerWBot: number
  }
  bottle: {
    boxW: number
    boxH: number
    /** top-left of the box when upright at rest */
    left: number
    top: number
    /** offset from rest to the pouring position */
    dx: number
    dy: number
  }
}

/** Compute the scene in stage pixels so SVG and DOM share one space. */
export function pourLayout(W: number, H: number, phone: boolean): PourLayout {
  const gh = phone ? Math.min(0.3 * H, 0.62 * W) : Math.min(0.42 * H, 0.3 * W)
  const cx = (phone ? 0.33 : 0.4) * W
  const bottom = (phone ? 0.7 : 0.88) * H
  const wTop = 0.66 * gh
  const wBot = 0.56 * gh
  const wall = Math.max(4, gh * 0.018)
  const glass = {
    cx,
    top: bottom - gh,
    bottom,
    h: gh,
    wTop,
    wBot,
    innerTop: bottom - gh + 2,
    innerBottom: bottom - gh * 0.085,
    innerWTop: wTop - wall * 2,
    innerWBot: wBot - wall * 2.4,
  }

  const boxH = (phone ? 0.5 : 0.84) * H
  const s = boxH / PHOTO_H
  const boxW = PHOTO_W * s
  // Phones: keep a clear gap between the upright bottle and the glass.
  const rest = phone ? { x: 0.76 * W, y: 0.33 * H } : { x: 0.74 * W, y: 0.6 * H }

  // Mouth position relative to the pivot when upright, rotated to the pour angle.
  const L = (PIVOT.y * PHOTO_H - MOUTH_Y) * s
  const a = (POUR_ANGLE * Math.PI) / 180
  const mouthFromPivot = { x: L * Math.sin(a), y: -L * Math.cos(a) } // rotate (0, -L)
  const target = { x: cx + wTop * 0.1, y: glass.top - (phone ? 0.13 : 0.16) * H }
  const pourPivot = { x: target.x - mouthFromPivot.x, y: target.y - mouthFromPivot.y }

  return {
    W,
    H,
    glass,
    bottle: {
      boxW,
      boxH,
      left: rest.x - PIVOT.x * boxW,
      top: rest.y - PIVOT.y * boxH,
      dx: pourPivot.x - rest.x,
      dy: pourPivot.y - rest.y,
    },
  }
}

/** Glass outline (outer) as an open SVG path, with softly rounded base corners. */
export function glassPath(l: PourLayout): string {
  const { cx, top, bottom, wTop, wBot } = l.glass
  const r = l.glass.h * 0.05
  const xl = cx - wTop / 2
  const xr = cx + wTop / 2
  const bl = cx - wBot / 2
  const br = cx + wBot / 2
  return [
    `M ${xl} ${top}`,
    `L ${bl} ${bottom - r}`,
    `Q ${bl + 1} ${bottom} ${bl + r} ${bottom}`,
    `L ${br - r} ${bottom}`,
    `Q ${br - 1} ${bottom} ${br} ${bottom - r}`,
    `L ${xr} ${top}`,
  ].join(' ')
}

/** Interior polygon (for clipping the liquid). */
export function interiorPath(l: PourLayout): string {
  const { cx, innerTop, innerBottom, innerWTop, innerWBot } = l.glass
  const r = l.glass.h * 0.035
  return [
    `M ${cx - innerWTop / 2} ${innerTop}`,
    `L ${cx - innerWBot / 2} ${innerBottom - r}`,
    `Q ${cx - innerWBot / 2} ${innerBottom} ${cx - innerWBot / 2 + r} ${innerBottom}`,
    `L ${cx + innerWBot / 2 - r} ${innerBottom}`,
    `Q ${cx + innerWBot / 2} ${innerBottom} ${cx + innerWBot / 2} ${innerBottom - r}`,
    `L ${cx + innerWTop / 2} ${innerTop}`,
    'Z',
  ].join(' ')
}

/** Interior half-width at height y (the glass tapers). */
export function innerHalfWidth(l: PourLayout, y: number): number {
  const { innerTop, innerBottom, innerWTop, innerWBot } = l.glass
  const t = (y - innerTop) / (innerBottom - innerTop)
  return (innerWTop + (innerWBot - innerWTop) * Math.min(1, Math.max(0, t))) / 2
}

/** The thick glass base: between the interior floor and the outer bottom. */
export function basePath(l: PourLayout): string {
  const { cx, bottom, innerBottom, wBot, innerWBot } = l.glass
  const r = l.glass.h * 0.05
  return [
    `M ${cx - innerWBot / 2} ${innerBottom}`,
    `L ${cx + innerWBot / 2} ${innerBottom}`,
    `L ${cx + wBot / 2} ${bottom - r}`,
    `Q ${cx + wBot / 2 - 1} ${bottom} ${cx + wBot / 2 - r} ${bottom}`,
    `L ${cx - wBot / 2 + r} ${bottom}`,
    `Q ${cx - wBot / 2 + 1} ${bottom} ${cx - wBot / 2} ${bottom - r}`,
    'Z',
  ].join(' ')
}

/** A tapered vertical highlight streak along the glass wall. */
export function streakPath(l: PourLayout, at: number, width: number, from: number, to: number): string {
  const { top, h } = l.glass
  const y0 = top + h * from
  const y1 = top + h * to
  const xAt = (y: number) => {
    const t = (y - top) / h
    const half = (l.glass.wTop + (l.glass.wBot - l.glass.wTop) * t) / 2
    return l.glass.cx + half * at
  }
  const w = width
  return `M ${xAt(y0)} ${y0} C ${xAt(y0) + w} ${y0 + (y1 - y0) * 0.3} ${xAt(y1) + w} ${y1 - (y1 - y0) * 0.3} ${xAt(y1)} ${y1} C ${xAt(y1) + w * 0.2} ${y1 - (y1 - y0) * 0.3} ${xAt(y0) + w * 0.2} ${y0 + (y1 - y0) * 0.3} ${xAt(y0)} ${y0} Z`
}
