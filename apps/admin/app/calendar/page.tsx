'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  apiErrorMessage,
  placeBars,
  shiftAnchor,
  timelineRange,
  type TimelineRange,
  type TimelineView,
} from '@reci/utils'

interface EventStats {
  confirmed: number
  pending: number
  active: number
  completed: number
  blocked: number
  vehicles: number
}

interface CalendarResource {
  id: string
  title: string
}

interface CalendarEvent {
  id: string
  resourceId: string
  title: string
  start: string
  end: string
  color: string
  extendedProps?: { type?: 'booking' | 'block'; status?: string }
}

const STATUS_META: Record<string, { label: string; color: string; dot: string }> = {
  confirmed: { label: 'Confirmed', color: '#16A34A', dot: 'bg-success' },   // status colour, not the brand colour
  pending:   { label: 'Pending',   color: '#F97316', dot: 'bg-[#F97316]' },
  active:    { label: 'Active',    color: '#3B82F6', dot: 'bg-[#3B82F6]' },
  completed: { label: 'Completed', color: '#9CA3AF', dot: 'bg-[#9CA3AF]' },
  blocked:   { label: 'Blocked',   color: '#374151', dot: 'bg-[#374151]' },
}

const LANE_HEIGHT = 26
const ROW_PADDING = 9
const DAY_WIDTH: Record<TimelineView, number> = { month: 28, week: 120 }

function StatCard({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div className="flex items-center gap-2.5 bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-xl px-4 py-2.5 shadow-xs">
      <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
      <span className="text-xs font-medium text-text-muted dark:text-gray-400 whitespace-nowrap">{label}</span>
      <span className="text-sm font-bold text-text dark:text-gray-100 ml-1">{value}</span>
    </div>
  )
}

function CalendarSkeleton() {
  return (
    <div className="animate-pulse space-y-2.5 p-1">
      <div className="h-9 bg-[#F3F4F6] dark:bg-gray-800 rounded-lg w-full" />
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="flex gap-2">
          <div className="h-12 w-48 bg-[#F3F4F6] dark:bg-gray-800 rounded-lg shrink-0" />
          <div className="h-12 bg-[#F3F4F6] dark:bg-gray-800 rounded-lg flex-1" style={{ opacity: 1 - i * 0.1 }} />
        </div>
      ))}
    </div>
  )
}

function computeStats(events: CalendarEvent[], resources: CalendarResource[]): EventStats {
  const stats: EventStats = { confirmed: 0, pending: 0, active: 0, completed: 0, blocked: 0, vehicles: resources.length }
  for (const e of events) {
    if (e.id?.startsWith('block-')) { stats.blocked++; continue }
    const s = e.extendedProps?.status
    if (s === 'confirmed') stats.confirmed++
    else if (s === 'pending') stats.pending++
    else if (s === 'active') stats.active++
    else if (s === 'completed') stats.completed++
  }
  return stats
}

function rangeTitle(view: TimelineView, range: TimelineRange): string {
  if (view === 'month') return range.start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const first = range.days[0]
  const last = range.days[range.days.length - 1]
  const sameMonth = first.getMonth() === last.getMonth()
  const from = first.toLocaleDateString('en-GB', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' })
  return `${from} – ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
}

function formatWhen(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const toolbarButton =
  'h-8 px-3 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium text-text dark:text-gray-200 ' +
  'hover:bg-[#F3F4F6] dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors'

export default function CalendarPage() {
  const router = useRouter()
  const [view, setView] = useState<TimelineView>('month')
  const [anchor, setAnchor] = useState(() => new Date())
  const [data, setData] = useState<{ resources: CalendarResource[]; events: CalendarEvent[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const range = useMemo(() => timelineRange(view, anchor), [view, anchor])
  const stats = useMemo(() => (data ? computeStats(data.events, data.resources) : null), [data])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const url = `/admin/api/admin/calendar?start=${encodeURIComponent(range.start.toISOString())}&end=${encodeURIComponent(range.end.toISOString())}`
    fetch(url)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}))
        if (cancelled) return
        if (!res.ok) {
          setError(apiErrorMessage(body, 'Failed to load calendar data'))
          return
        }
        setError(null)
        setData({ resources: body.resources ?? [], events: body.events ?? [] })
      })
      .catch((e) => { if (!cancelled) setError(String(e)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [range])

  const eventsByVehicle = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const e of data?.events ?? []) {
      const list = map.get(e.resourceId)
      if (list) list.push(e)
      else map.set(e.resourceId, [e])
    }
    return map
  }, [data])

  const todayKey = new Date().toDateString()
  const dayWidth = DAY_WIDTH[view]
  const n = range.days.length
  const visibleStats = stats
    ? Object.entries(STATUS_META).filter(([key]) => (stats[key as keyof EventStats] as number) > 0)
    : []

  // Weekend and today shading, drawn once per row as a background of day columns.
  const dayColumns = range.days.map((day, i) => {
    const weekend = day.getDay() === 0 || day.getDay() === 6
    const today = day.toDateString() === todayKey
    if (!weekend && !today) return null
    return (
      <div
        key={i}
        aria-hidden
        className={`absolute inset-y-0 ${today ? 'bg-primary/10' : 'bg-[#F9FAFB] dark:bg-gray-800/40'}`}
        style={{ left: `${(i / n) * 100}%`, width: `${100 / n}%` }}
      />
    )
  })

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text dark:text-gray-100 tracking-tight leading-none">Fleet Calendar</h1>
          <p className="text-sm text-text-muted dark:text-gray-400 mt-1.5">Live vehicle schedule &amp; booking overview</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {Object.entries(STATUS_META).map(([key, { label, dot }]) => (
            <div key={key} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-xs ${dot}`} />
              <span className="text-xs text-text-muted dark:text-gray-400 font-medium">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats row */}
      {stats && (
        <div className="flex gap-2.5 flex-wrap">
          <StatCard label="Vehicles" value={stats.vehicles} dot="bg-primary" />
          {visibleStats.map(([key, { label, dot }]) => (
            <StatCard key={key} label={label} value={stats[key as keyof EventStats] as number} dot={dot} />
          ))}
        </div>
      )}

      {/* Calendar card */}
      <div className="bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 pt-5 pb-6 space-y-4">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button type="button" className={toolbarButton} onClick={() => setAnchor((a) => shiftAnchor(view, a, -1))} aria-label={`Previous ${view}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button type="button" className={toolbarButton} onClick={() => setAnchor((a) => shiftAnchor(view, a, 1))} aria-label={`Next ${view}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
              <button type="button" className={toolbarButton} onClick={() => setAnchor(new Date())}>Today</button>
            </div>
            <h2 className="text-base font-semibold text-text dark:text-gray-100" aria-live="polite">{rangeTitle(view, range)}</h2>
            <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-gray-700 p-0.5 bg-[#F3F4F6] dark:bg-gray-800" role="group" aria-label="View">
              {(['month', 'week'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`h-7 px-3 rounded-md text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                    view === v ? 'bg-white dark:bg-gray-900 text-text dark:text-gray-100 shadow-xs' : 'text-text-muted dark:text-gray-400 hover:text-text dark:hover:text-gray-200'
                  }`}
                >
                  {v === 'month' ? 'Month' : 'Week'}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-2xl p-6 flex items-start gap-3">
              <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">Failed to load calendar</p>
                <p className="text-xs text-red-500 dark:text-red-500 mt-0.5">{error}</p>
              </div>
            </div>
          ) : !data ? (
            <CalendarSkeleton />
          ) : data.resources.length === 0 ? (
            <p className="text-sm text-text-muted dark:text-gray-400 py-10 text-center">No active vehicles. Add a vehicle in Fleet to see its schedule here.</p>
          ) : (
            <div className={`overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-gray-700 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
              <div style={{ minWidth: 210 + n * dayWidth }}>
                {/* Day header */}
                <div className="flex border-b border-[#E5E7EB] dark:border-gray-700 bg-[#F9FAFB] dark:bg-gray-800/60">
                  <div className="w-[210px] shrink-0 px-3 py-2 text-xs font-semibold text-text-muted dark:text-gray-400 border-r border-[#E5E7EB] dark:border-gray-700 sticky left-0 bg-[#F9FAFB] dark:bg-gray-800 z-10">
                    Vehicle
                  </div>
                  <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                    {range.days.map((day, i) => {
                      const today = day.toDateString() === todayKey
                      return (
                        <div key={i} className={`py-1.5 text-center border-l first:border-l-0 border-[#EEF0F3] dark:border-gray-700/60 ${today ? 'text-primary font-semibold' : 'text-text-muted dark:text-gray-400'}`}>
                          <div className="text-[10px] leading-tight">{day.toLocaleDateString('en-GB', { weekday: view === 'month' ? 'narrow' : 'short' })}</div>
                          <div className="text-xs leading-tight">{view === 'month' ? day.getDate() : day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* One row per vehicle */}
                {data.resources.map((vehicle) => {
                  const { bars, lanes } = placeBars(eventsByVehicle.get(vehicle.id) ?? [], range)
                  const height = ROW_PADDING * 2 + lanes * LANE_HEIGHT - 4
                  return (
                    <div key={vehicle.id} className="flex border-b last:border-b-0 border-[#EEF0F3] dark:border-gray-700/60">
                      <div className="w-[210px] shrink-0 px-3 flex items-center text-xs text-text dark:text-gray-200 border-r border-[#E5E7EB] dark:border-gray-700 sticky left-0 bg-white dark:bg-gray-900 z-10">
                        <span className="line-clamp-2">{vehicle.title}</span>
                      </div>
                      <div className="flex-1 relative" style={{ height }}>
                        {dayColumns}
                        {bars.map(({ item, left, width, lane, clippedStart, clippedEnd }) => {
                          const isBlock = item.id.startsWith('block-')
                          const status = isBlock ? 'Blocked' : STATUS_META[item.extendedProps?.status ?? '']?.label ?? item.extendedProps?.status ?? ''
                          const label = `${item.title} · ${status} · ${formatWhen(item.start)} to ${formatWhen(item.end)}`
                          const style = {
                            left: `calc(${left}% + 1px)`,
                            width: `calc(${width}% - 2px)`,
                            top: ROW_PADDING + lane * LANE_HEIGHT,
                            height: LANE_HEIGHT - 4,
                            backgroundColor: item.color,
                          }
                          const shape = `${clippedStart ? 'rounded-l-none' : 'rounded-l-md'} ${clippedEnd ? 'rounded-r-none' : 'rounded-r-md'}`
                          const common = `absolute px-2 text-left text-[11px] font-medium text-white truncate leading-[22px] ${shape}`
                          return isBlock ? (
                            <div key={item.id} className={common} style={style} title={label} aria-label={label}>
                              {item.title}
                            </div>
                          ) : (
                            <button
                              key={item.id}
                              type="button"
                              className={`${common} hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-text dark:focus-visible:outline-white`}
                              style={style}
                              title={label}
                              aria-label={`Open booking ${label}`}
                              onClick={() => router.push(`/bookings/${item.id}`)}
                            >
                              {item.title}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
