import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { eventsApi } from '../../api/events.api'
import { EventForm } from '../../components/admin/EventForm'
import { ErrorState } from '../../components/ui/ErrorState'
import { SkeletonBox } from '../../components/ui/Skeleton'
import { useToast } from '../../components/ui/ToastContext'
import type { EventItem } from '../../types'
import {
  toLocalDateTimeInput,
  type EditEventFormValues,
} from '../../validators/event.schema'

export function EditEventPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [event, setEvent] = useState<EventItem | null>(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(id))
  const [loadError, setLoadError] = useState<string | null>(() =>
    id ? null : 'Invalid event ID'
  )
  const [serverError, setServerError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!id) return
    let cancelled = false

    eventsApi
      .getEventById(id)
      .then((fetched) => {
        if (cancelled) return
        setEvent(fetched)
        setLoadError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getApiErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [id, reloadTick])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadTick((prev) => prev + 1)
  }

  const handleUpdate = async (values: EditEventFormValues) => {
    if (!id) return
    setServerError(null)
    try {
      const updated = await eventsApi.updateEvent(id, {
        ...values,
        dateTime: new Date(values.dateTime).toISOString(),
      })
      showToast(`Updated event "${updated.name}".`, 'success')
      navigate('/admin')
    } catch (err) {
      setServerError(getApiErrorMessage(err))
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <SkeletonBox className="h-8 w-48" />
        <SkeletonBox className="h-64 w-full" />
      </div>
    )
  }

  if (loadError || !event) {
    return (
      <ErrorState
        title="Could not load event"
        message={loadError ?? 'Event not found'}
        onRetry={handleRetry}
      />
    )
  }

  const initialValues: EditEventFormValues = {
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: toLocalDateTimeInput(event.dateTime),
    ticketPrice: event.ticketPrice,
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6 border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Edit Event
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update event details. To increase seat capacity, use Add Seats on the Admin Dashboard.
        </p>
      </div>

      <EventForm
        mode="edit"
        initialValues={initialValues}
        submitLabel="Save Changes"
        serverError={serverError}
        onSubmit={handleUpdate}
      />
    </div>
  )
}

