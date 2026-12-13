import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { getApiErrorMessage } from '../../api/client'
import { eventsApi } from '../../api/events.api'
import type { EventItem } from '../../types'
import {
  addSeatsFormSchema,
  type AddSeatsFormValues,
} from '../../validators/event.schema'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/ToastContext'

export interface AddSeatsModalProps {
  event: EventItem | null
  onClose: () => void
  onSeatsAdded: (updatedEvent: EventItem) => void
}

export function AddSeatsModal({
  event,
  onClose,
  onSeatsAdded,
}: AddSeatsModalProps) {
  const { showToast } = useToast()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsFormSchema),
    defaultValues: { seats: 10 },
  })

  const handleClose = () => {
    setServerError(null)
    reset({ seats: 10 })
    onClose()
  }

  const onSubmit = async (values: AddSeatsFormValues) => {
    if (!event) return
    setServerError(null)
    try {
      const updated = await eventsApi.addSeats(event._id, values.seats)
      onSeatsAdded(updated)
      showToast(`Added ${values.seats} seats to ${updated.name}.`, 'success')
      handleClose()
    } catch (err) {
      setServerError(getApiErrorMessage(err))
    }
  }

  return (
    <Modal
      isOpen={Boolean(event)}
      onClose={handleClose}
      title="Add Event Seats"
      description={
        event
          ? `${event.name} currently has ${event.availableSeats} of ${event.totalSeats} seats available.`
          : ''
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Additional seats"
          type="number"
          min="1"
          step="1"
          error={errors.seats?.message}
          {...register('seats', { valueAsNumber: true })}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Confirm Add Seats
          </Button>
        </div>
      </form>
    </Modal>
  )
}

