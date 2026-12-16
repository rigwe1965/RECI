'use client'

import { useState } from 'react'
import type { TripCopilotResponse } from '@/lib/schemas'

interface TripCopilotProps {
  bookingId: string
  pickupLocation: string
  fuelType: 'petrol' | 'diesel' | 'electric' | 'hybrid'
  pickupDate: string
  dropoffDate: string
  vehicleName: string
}

type State =
  | { kind: 'collapsed' }
  | { kind: 'loading' }
  | { kind: 'loaded'; data: TripCopilotResponse }
  | { kind: 'error' }

export default function TripCopilot({
  bookingId,
  pickupLocation,
  fuelType,
  pickupDate,
  dropoffDate,
  vehicleName,
}: TripCopilotProps) {
  const [state, setState] = useState<State>({ kind: 'collapsed' })

  async function expand() {
    if (state.kind !== 'collapsed') return
    setState({ kind: 'loading' })

    try {
      const res = await fetch('/api/ai/trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: bookingId,
          pickup_location: pickupLocation,
          fuel_type: fuelType,
          pickup_date: pickupDate.split('T')[0],
          dropoff_date: dropoffDate.split('T')[0],
          vehicle_name: vehicleName,
        }),
      })

      if (!res.ok) throw new Error('Failed')
      const data: TripCopilotResponse = await res.json()
      setState({ kind: 'loaded', data })
    } catch {
      setState({ kind: 'error' })
    }
  }

  function collapse() {
    setState({ kind: 'collapsed' })
  }

  // Collapsed button
  if (state.kind === 'collapsed') {
    return (
      <button
        onClick={expand}
        className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-card hover:border-primary/40 hover:bg-primary/8 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-primary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h18M3 6h18M3 18h18"/>
          </svg>
          <div>
            <p className="text-sm font-semibold text-text dark:text-gray-100">Plan Your Trip</p>
            <p className="text-xs text-text-muted dark:text-gray-400">Route guide, fuel estimate & top stops</p>
          </div>
        </div>
        <svg className="w-4 h-4 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    )
  }

  // Loading
  if (state.kind === 'loading') {
    return (
      <div className="w-full flex items-center gap-3 px-4 py-4 bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-card">
        <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
        <p className="text-sm text-text-muted">Planning your trip…</p>
      </div>
    )
  }

  // Error
  if (state.kind === 'error') {
    return (
      <div className="w-full px-4 py-3 bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-card">
        <p className="text-sm text-text-muted">
          Trip planning unavailable —{' '}
          <a
            href="https://www.adac.de"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            check ADAC
          </a>{' '}
          for route info.
        </p>
      </div>
    )
  }

  // Loaded
  const { data } = state
  return (
    <div className="bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-card overflow-hidden">
      {/* Header */}
      <button
        onClick={collapse}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F9FAFB] transition-colors"
      >
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-primary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h18M3 6h18M3 18h18"/>
          </svg>
          <p className="text-sm font-semibold text-text dark:text-gray-100">Your Trip Plan</p>
        </div>
        <svg className="w-4 h-4 text-text-muted rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div className="px-4 pb-4 space-y-4 border-t border-[#E5E7EB] dark:border-gray-700">
        <p className="pt-3 text-xs text-text-muted dark:text-gray-400">Created by AI. Please check the details before you travel.</p>

        {/* Route summary */}
        <div className="pt-3">
          <p className="text-xs font-semibold text-text-muted dark:text-gray-400 mb-1">Route</p>
          <p className="text-sm text-text dark:text-gray-200">{data.route_summary}</p>
        </div>

        {/* Fuel cost */}
        {data.estimated_fuel_cost_eur != null && (
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-text-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 22V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/><path d="M14 10h2a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0 2-2V8l-3-3"/><path d="M3 22h13"/><rect x="5" y="10" width="6" height="4"/></svg>
            <div>
              <p className="text-xs font-semibold text-text-muted dark:text-gray-400">Est. Fuel Cost</p>
              <p className="text-sm font-semibold text-text dark:text-gray-100">
                ~€{data.estimated_fuel_cost_eur.toFixed(0)}
                <span className="text-xs font-normal text-text-muted ml-1">(estimate)</span>
              </p>
            </div>
          </div>
        )}

        {data.fuel_note && (
          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-md">
            <svg className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/></svg>
            <p className="text-xs text-blue-700 dark:text-blue-400">{data.fuel_note}</p>
          </div>
        )}

        {/* CO₂ / Sustainability */}
        {data.eco_rating && (
          <div className={`flex items-start gap-3 p-3 rounded-md border ${
            data.eco_rating === 'green'
              ? 'bg-primary/8 border-primary/25 dark:bg-primary/15 dark:border-primary/40'
              : data.eco_rating === 'moderate'
              ? 'bg-amber-50 border-amber-100 dark:bg-amber-900/20 dark:border-amber-800'
              : 'bg-orange-50 border-orange-100 dark:bg-orange-900/20 dark:border-orange-800'
          }`}>
            <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 1 0 10 10"/>
              <path d="M12 12 2.1 9.1"/>
            </svg>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className={`text-xs font-semibold ${
                  data.eco_rating === 'green' ? 'text-primary' : data.eco_rating === 'moderate' ? 'text-amber-700 dark:text-amber-400' : 'text-orange-700 dark:text-orange-400'
                }`}>
                  {data.eco_rating === 'green' ? 'Low Emissions' : data.eco_rating === 'moderate' ? 'Moderate Emissions' : 'Higher Emissions'}
                </span>
                {data.co2_kg_estimate != null && (
                  <span className="text-xs text-[#9CA3AF]">~{data.co2_kg_estimate.toFixed(0)} kg CO₂</span>
                )}
              </div>
              {data.eco_tip && (
                <p className={`text-xs ${
                  data.eco_rating === 'green' ? 'text-primary' : data.eco_rating === 'moderate' ? 'text-amber-700 dark:text-amber-400' : 'text-orange-700 dark:text-orange-400'
                }`}>{data.eco_tip}</p>
              )}
            </div>
          </div>
        )}

        {/* Top stops */}
        {data.top_stops.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-text-muted dark:text-gray-400 mb-2">Recommended Stops</p>
            <div className="space-y-2">
              {data.top_stops.map((stop, i) => (
                <div key={i} className="flex gap-3">
                  <span className="shrink-0 w-5 h-5 rounded-full bg-primary/8 border border-primary/25 text-primary text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-text dark:text-gray-100">{stop.name}</p>
                    <p className="text-xs text-text-muted dark:text-gray-400">{stop.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Parking */}
        <div>
          <p className="text-xs font-semibold text-text-muted dark:text-gray-400 mb-1">Parking Tips</p>
          <p className="text-sm text-text-muted dark:text-gray-400">{data.parking_tips}</p>
        </div>
      </div>
    </div>
  )
}
