import { describe, expect, it } from 'vitest'
import { dayPosition, parseEventDate, placeBars, shiftAnchor, timelineRange } from './timeline'

const d = (y: number, m: number, day: number, h = 0) => new Date(y, m - 1, day, h)

describe('timelineRange', () => {
  it('shows the whole month, end exclusive', () => {
    const r = timelineRange('month', d(2026, 2, 17))
    expect(r.days).toHaveLength(28)
    expect(r.start).toEqual(d(2026, 2, 1))
    expect(r.end).toEqual(d(2026, 3, 1))
  })

  it('shows Monday to Sunday for a week, across a month end', () => {
    const r = timelineRange('week', d(2026, 12, 3)) // a Thursday
    expect(r.start).toEqual(d(2026, 11, 30))
    expect(r.days.map((x) => x.getDate())).toEqual([30, 1, 2, 3, 4, 5, 6])
    expect(r.end).toEqual(d(2026, 12, 7))
    expect(timelineRange('week', d(2026, 12, 6)).start).toEqual(d(2026, 11, 30)) // Sunday belongs to the same week
  })

  it('keeps one column per calendar day through a daylight-saving change', () => {
    const r = timelineRange('month', d(2026, 3, 10))
    expect(r.days).toHaveLength(31)
    expect(r.days.every((x) => x.getHours() === 0)).toBe(true)
  })
})

describe('shiftAnchor', () => {
  it('moves by a month or a week', () => {
    expect(shiftAnchor('month', d(2026, 1, 31), 1)).toEqual(d(2026, 2, 1))
    expect(shiftAnchor('month', d(2026, 1, 15), -1)).toEqual(d(2025, 12, 1))
    expect(shiftAnchor('week', d(2026, 12, 3), 1)).toEqual(d(2026, 12, 10))
  })
})

describe('parseEventDate', () => {
  it('reads a plain date as local midnight and a timestamp as itself', () => {
    expect(parseEventDate('2026-12-05')).toEqual(d(2026, 12, 5))
    expect(parseEventDate('2026-12-05T10:00:00Z').toISOString()).toBe('2026-12-05T10:00:00.000Z')
  })
})

describe('placeBars', () => {
  const week = timelineRange('week', d(2026, 12, 3)) // 30 Nov - 6 Dec
  const iso = (x: Date) => x.toISOString()

  it('positions a bar by day and time of day', () => {
    expect(dayPosition(week, d(2026, 12, 1, 12))).toBeCloseTo(1.5)
    const { bars, lanes } = placeBars([{ start: iso(d(2026, 12, 1, 12)), end: iso(d(2026, 12, 3, 12)) }], week)
    expect(lanes).toBe(1)
    expect(bars[0].left).toBeCloseTo((1.5 / 7) * 100)
    expect(bars[0].width).toBeCloseTo((2 / 7) * 100)
    expect(bars[0].clippedStart || bars[0].clippedEnd).toBe(false)
  })

  it('clips bars that run past the range and drops bars outside it', () => {
    const { bars } = placeBars(
      [
        { start: '2026-11-25', end: '2026-12-02' },
        { start: '2026-12-05', end: '2026-12-12' },
        { start: '2026-12-08', end: '2026-12-09' },
      ],
      week,
    )
    expect(bars).toHaveLength(2)
    expect(bars[0]).toMatchObject({ left: 0, clippedStart: true, clippedEnd: false })
    expect(bars[0].width).toBeCloseTo((2 / 7) * 100)
    expect(bars[1]).toMatchObject({ clippedStart: false, clippedEnd: true })
    expect(bars[1].left + bars[1].width).toBeCloseTo(100)
  })

  it('stacks overlapping bars and reuses a lane once it is free', () => {
    const { bars, lanes } = placeBars(
      [
        { start: '2026-11-30', end: '2026-12-03' },
        { start: '2026-12-01', end: '2026-12-02' },
        { start: '2026-12-03', end: '2026-12-05' },
      ],
      week,
    )
    expect(lanes).toBe(2)
    expect(bars.map((b) => b.lane)).toEqual([0, 1, 0])
  })

  it('keeps a very short or invalid booking visible or out, never broken', () => {
    const short = placeBars([{ start: iso(d(2026, 12, 6, 23)), end: iso(d(2026, 12, 6, 23)) }], week).bars[0]
    expect(short.width).toBeGreaterThan(0)
    expect(short.left + short.width).toBeLessThanOrEqual(100.0001)
    expect(placeBars([{ start: 'not a date', end: '2026-12-02' }], week).bars).toHaveLength(0)
  })
})
