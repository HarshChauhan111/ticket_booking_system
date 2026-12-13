import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { getApiErrorMessage } from '../api/client'
import { eventsApi } from '../api/events.api'
import { EventCard } from '../components/events/EventCard'
import {
  EventFilters,
  type EventFilterValues,
} from '../components/events/EventFilters'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Pagination } from '../components/ui/Pagination'
import { EventCardSkeleton } from '../components/ui/Skeleton'
import type { EventItem } from '../types'

const EMPTY_FILTERS: EventFilterValues = {
  q: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
}

const PAGE_LIMIT = 9

function hasFilterValues(filters: EventFilterValues): boolean {
  return Object.values(filters).some((value) => value.trim() !== '')
}

export function EventsPage() {
  const [draftFilters, setDraftFilters] = useState<EventFilterValues>(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<EventFilterValues>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)

  const [events, setEvents] = useState<EventItem[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const filtersActive = hasFilterValues(appliedFilters)

  useEffect(() => {
    let cancelled = false

    const request = hasFilterValues(appliedFilters)
      ? eventsApi.searchEvents({
          q: appliedFilters.q.trim() || undefined,
          venue: appliedFilters.venue.trim() || undefined,
          category: appliedFilters.category || undefined,
          startDate: appliedFilters.startDate
            ? new Date(`${appliedFilters.startDate}T00:00:00.000Z`).toISOString()
            : undefined,
          endDate: appliedFilters.endDate
            ? new Date(`${appliedFilters.endDate}T23:59:59.999Z`).toISOString()
            : undefined,
          minPrice:
            appliedFilters.minPrice !== ''
              ? Number(appliedFilters.minPrice)
              : undefined,
          maxPrice:
            appliedFilters.maxPrice !== ''
              ? Number(appliedFilters.maxPrice)
              : undefined,
          page,
          limit: PAGE_LIMIT,
        })
      : eventsApi.listUpcoming(page, PAGE_LIMIT)

    request
      .then((data) => {
        if (cancelled) return
        setEvents(data.items)
        setTotal(data.total)
        setTotalPages(Math.max(1, data.totalPages))
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(getApiErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [appliedFilters, page, reloadTick])

  const handleApplyFilters = () => {
    setIsLoading(true)
    setError(null)
    setPage(1)
    setAppliedFilters(draftFilters)
  }

  const handleResetFilters = () => {
    setIsLoading(true)
    setError(null)
    setDraftFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadTick((prev) => prev + 1)
  }

  return (
    <div className="space-y-8">
      {/* Clean Light-Mode Discovery Header */}
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-8 shadow-xs sm:px-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Curated Live Experiences
        </div>
        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Discover upcoming events
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Browse concerts, tech summits, workshops, and live experiences. Reserve your seats instantly with real-time availability.
            </p>
          </div>
          {!isLoading && !error && (
            <p className="text-sm font-medium text-slate-500">
              {total} {total === 1 ? 'event' : 'events'} available
            </p>
          )}
        </div>
      </section>

      <EventFilters
        values={draftFilters}
        onChange={setDraftFilters}
        onSubmit={handleApplyFilters}
        onReset={handleResetFilters}
        hasActiveFilters={filtersActive || hasFilterValues(draftFilters)}
      />

      {isLoading ? (
        <div
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading events"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load events"
          message={error}
          onRetry={handleRetry}
        />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events found"
          description={
            filtersActive
              ? 'No events matched your search or filter criteria. Try broadening your filters.'
              : 'There are no upcoming events scheduled right now. Please check back soon.'
          }
          actionLabel={filtersActive ? 'Clear filters' : undefined}
          onAction={filtersActive ? handleResetFilters : undefined}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  )
}
