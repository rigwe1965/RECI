'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatEUR, apiErrorMessage } from '@reci/utils'

interface BookingRow {
  id: string
  booking_ref: string
  status: string
  pickup_datetime: string
  dropoff_datetime: string
  total_price: number
  vehicle: { make: string; model: string; year: number } | Array<{ make: string; model: string; year: number }> | null
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
  confirmed: 'bg-[#F0FDF4] dark:bg-green-900/20 text-success border-[#BBF7D0] dark:border-green-800',   // status colour, not the brand colour
  active: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  completed: 'bg-[#F9FAFB] dark:bg-gray-800 text-text-muted dark:text-gray-400 border-[#E5E7EB] dark:border-gray-600',
  cancelled: 'bg-red-50 dark:bg-red-900/20 text-error border-red-200 dark:border-red-800',
  no_show: 'bg-red-50 dark:bg-red-900/20 text-error border-red-200 dark:border-red-800',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-DE', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function getVehicle(raw: BookingRow['vehicle']) {
  if (!raw) return null
  return Array.isArray(raw) ? raw[0] : raw
}

export default function AccountBookingsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/account/bookings')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setBookings(data)
        else setError(apiErrorMessage(data, 'Failed to load'))
      })
      .catch(() => setError('Network error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="card text-center py-10">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    )
  }

  if (error) {
    return <div className="card text-center py-10 text-error">{error}</div>
  }

  if (bookings.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-text-muted dark:text-gray-400 mb-4">No bookings yet.</p>
        <Link href="/" className="btn-primary px-6 py-2 text-sm inline-block">
          Search vehicles
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-text dark:text-gray-100">My Bookings</h1>
      {bookings.map((b) => {
        const v = getVehicle(b.vehicle)
        return (
          <div key={b.id} className="card">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-sm font-semibold text-text dark:text-gray-100">{b.booking_ref}</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-xs font-medium capitalize ${STATUS_STYLES[b.status] ?? STATUS_STYLES.pending}`}>
                    {b.status}
                  </span>
                </div>
                {v && (
                  <p className="text-sm font-medium text-text dark:text-gray-200">
                    {v.year} {v.make} {v.model}
                  </p>
                )}
                <p className="text-xs text-text-muted dark:text-gray-400 mt-1">
                  {formatDate(b.pickup_datetime)} → {formatDate(b.dropoff_datetime)}
                </p>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <p className="text-base font-bold text-primary">{formatEUR(Number(b.total_price))}</p>
                {b.status === 'confirmed' && (
                  <Link
                    href={`/book/confirmation?booking_id=${b.id}`}
                    className="text-xs text-primary hover:underline block"
                  >
                    View details →
                  </Link>
                )}
                {b.status === 'active' && (
                  <Link
                    href={`/account/bookings/${b.id}/inspect-pickup`}
                    className="text-xs text-primary font-medium hover:underline block"
                  >
                    Inspect vehicle →
                  </Link>
                )}
                {(b.status === 'completed' || b.status === 'active') && (
                  <Link
                    href={`/account/bookings/${b.id}/inspect-return`}
                    className="text-xs text-text-muted dark:text-gray-400 hover:underline block"
                  >
                    Return inspection →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
