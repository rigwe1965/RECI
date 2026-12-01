/**
 * Layout maths for the admin fleet calendar: one row per vehicle, one column per day, bookings and blocks as bars.
 *
 * Everything works in the browser's local time, by calendar day (not by fixed 24-hour steps), so a month with a
 * daylight-saving change still lines up. Ranges are [start, end): end is the first moment after the last day shown.
 */

export type TimelineView = 'month' | 'week'

export interface TimelineRange {
  /** Local midnight of the first day shown. */
  start: Date
  /** Local midnight of the day after the last day shown. */
  end: Date
  /** Local midnight of each day shown, in order. */
  days: Date[]
}

function midnight(y: number, m: number, d: number): Date {
  return new Date(y, m, d, 0, 0, 0, 0)
}

/** The days shown for a view around a date: the whole month, or the Monday-to-Sunday week. */
export function timelineRange(view: TimelineView, anchor: Date): TimelineRange {
  const y = anchor.getFullYear()
  const m = anchor.getMonth()
  let first: Date
  let count: number
  if (view === 'month') {
    first = midnight(y, m, 1)
    count = new Date(y, m + 1, 0).getDate()
  } else {
    const mondayOffset = (anchor.getDay() + 6) % 7
    first = midnight(y, m, anchor.getDate() - mondayOffset)
    count = 7
  }
  const days = Array.from({ length: count }, (_, i) => midnight(first.getFullYear(), first.getMonth(), first.getDate() + i))
  const last = days[days.length - 1]
  return { start: first, end: midnight(last.getFullYear(), last.getMonth(), last.getDate() + 1), days }
}

/** The date one view-length before (-1) or after (+1). */
export function shiftAnchor(view: TimelineView, anchor: Date, dir: -1 | 1): Date {
  if (view === 'month') return midnight(anchor.getFullYear(), anchor.getMonth() + dir, 1)
  return midnight(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7 * dir)
}

/** "2026-12-05" is a whole day in local time (availability blocks); anything else is an ISO timestamp. */
export function parseEventDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (m) return midnight(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return new Date(value)
}

/** Position of a moment along the range, from 0 (start of the first day) to days.length (end of the last day). */
export function dayPosition(range: TimelineRange, at: Date): number {
  const { days, end } = range
  const t = at.getTime()
  if (t <= days[0].getTime()) return 0
  if (t >= end.getTime()) return days.length
  for (let i = 0; i < days.length; i++) {
    const from = days[i].getTime()
    const to = (i + 1 < days.length ? days[i + 1] : end).getTime()
    if (t < to) return i + (t - from) / (to - from)
  }
  return days.length
}

export interface PlacedBar<T> {
  item: T
  /** Left edge and width as a percentage of the row. */
  left: number
  width: number
  /** Stacking lane within the row (0 = top) so overlapping bars do not cover each other. */
  lane: number
  /** The bar continues before the first or after the last day shown. */
  clippedStart: boolean
  clippedEnd: boolean
}

/**
 * Places one row's bars: drops those outside the range, clips the rest to it, and gives overlapping bars separate
 * lanes. Returns the bars and the number of lanes the row needs (at least 1).
 */
export function placeBars<T extends { start: string; end: string }>(
  items: T[],
  range: TimelineRange,
): { bars: PlacedBar<T>[]; lanes: number } {
  const n = range.days.length
  const visible = items
    .map((item) => ({ item, s: parseEventDate(item.start), e: parseEventDate(item.end) }))
    .filter(({ s, e }) => !Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && e > range.start && s < range.end)
    .sort((a, b) => a.s.getTime() - b.s.getTime() || b.e.getTime() - a.e.getTime())

  const laneEnds: number[] = []
  const bars = visible.map(({ item, s, e }) => {
    const from = dayPosition(range, s)
    const to = Math.max(dayPosition(range, e), from)
    let lane = laneEnds.findIndex((endPos) => endPos <= from)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(to)
    } else laneEnds[lane] = to
    return {
      item,
      left: (from / n) * 100,
      // a bar is never thinner than a fifth of a day, so a short booking stays visible and clickable
      width: (Math.min(Math.max(to - from, 0.2), n - from) / n) * 100,
      lane,
      clippedStart: s < range.start,
      clippedEnd: e > range.end,
    }
  })
  return { bars, lanes: Math.max(1, laneEnds.length) }
}
