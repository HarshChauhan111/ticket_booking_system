import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { eventsApi } from '../../api/events.api'
import { EventForm } from '../../components/admin/EventForm'
import { useToast } from '../../components/ui/ToastContext'
import type { CreateEventFormValues } from '../../validators/event.schema'

export function CreateEventPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [serverError, setServerError] = useState<string | null>(null)

  const handleCreate = async (values: CreateEventFormValues) => {
    setServerError(null)
    try {
      const created = await eventsApi.createEvent({
        ...values,
        dateTime: new Date(values.dateTime).toISOString(),
      })
      showToast(`Created event "${created.name}".`, 'success')
      navigate('/admin')
    } catch (err) {
      setServerError(getApiErrorMessage(err))
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6 border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Create New Event
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish a new upcoming event with initial ticket pricing and seat capacity.
        </p>
      </div>

      <EventForm
        mode="create"
        submitLabel="Create Event"
        serverError={serverError}
        onSubmit={handleCreate}
      />
    </div>
  )
}

