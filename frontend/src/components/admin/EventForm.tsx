import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { EVENT_CATEGORIES } from '../../constants/events'
import {
  createEventFormSchema,
  editEventFormSchema,
  type CreateEventFormValues,
  type EditEventFormValues,
} from '../../validators/event.schema'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'

type EventFormBaseProps = {
  serverError: string | null
  submitLabel: string
}

type CreateModeProps = EventFormBaseProps & {
  mode: 'create'
  initialValues?: undefined
  onSubmit: (values: CreateEventFormValues) => Promise<void>
}

type EditModeProps = EventFormBaseProps & {
  mode: 'edit'
  initialValues: EditEventFormValues
  onSubmit: (values: EditEventFormValues) => Promise<void>
}

export type EventFormProps = CreateModeProps | EditModeProps

export function EventForm({
  mode,
  initialValues,
  onSubmit,
  submitLabel,
  serverError,
}: EventFormProps) {
  const isCreate = mode === 'create'
  const schema = isCreate ? createEventFormSchema : editEventFormSchema

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateEventFormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: initialValues
      ? { ...initialValues, totalSeats: 1 }
      : {
          eventCode: '',
          name: '',
          description: '',
          venue: '',
          category: '',
          dateTime: '',
          ticketPrice: 0,
          totalSeats: 100,
        },
  })

  const handleFormSubmit = async (values: CreateEventFormValues) => {
    if (isCreate) {
      await onSubmit(values)
    } else {
      const { totalSeats: _unused, ...editValues } = values
      await onSubmit(editValues)
    }
  }

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-5"
      noValidate
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {serverError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Event code"
          placeholder="TECH-2027"
          hint="Letters, numbers, and hyphens only."
          error={errors.eventCode?.message}
          {...register('eventCode')}
        />

        <Select
          label="Category"
          placeholder="Select category"
          options={EVENT_CATEGORIES}
          error={errors.category?.message}
          {...register('category')}
        />

        <Input
          label="Event name"
          placeholder="Annual Developer Summit"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Venue"
          placeholder="Grand Convention Center"
          error={errors.venue?.message}
          {...register('venue')}
        />

        <Input
          label="Date & Time"
          type="datetime-local"
          error={errors.dateTime?.message}
          {...register('dateTime')}
        />

        <Input
          label="Ticket price ($)"
          type="number"
          step="0.01"
          min="0"
          error={errors.ticketPrice?.message}
          {...register('ticketPrice', { valueAsNumber: true })}
        />

        {isCreate && (
          <Input
            label="Total seats"
            type="number"
            min="1"
            step="1"
            error={errors.totalSeats?.message}
            {...register('totalSeats', { valueAsNumber: true })}
          />
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="description"
          className="block text-sm font-medium text-slate-700"
        >
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          placeholder="Describe the event schedule, speakers, and highlights..."
          aria-invalid={Boolean(errors.description)}
          className={`block w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
            errors.description
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
              : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
          }`}
          {...register('description')}
        />
        {errors.description?.message && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Link
          to="/admin"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Cancel
        </Link>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

