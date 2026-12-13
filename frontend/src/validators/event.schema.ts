import { z } from 'zod'

const baseEventFields = {
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(30, 'Event code must not exceed 30 characters')
    .regex(
      /^[A-Za-z0-9-]+$/,
      'Event code can only contain letters, numbers, and hyphens'
    )
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must not exceed 150 characters'),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(2000, 'Description must not exceed 2000 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must not exceed 200 characters'),
  category: z
    .string()
    .trim()
    .min(2, 'Category is required')
    .max(60, 'Category must not exceed 60 characters'),
  dateTime: z
    .string()
    .min(1, 'Date and time is required')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid date and time')
    .refine(
      (val) => new Date(val).getTime() > Date.now(),
      'Event date and time must be in the future'
    ),
  ticketPrice: z
    .number({ error: 'Ticket price must be a number' })
    .min(0, 'Ticket price cannot be negative'),
}

export const createEventFormSchema = z.object({
  ...baseEventFields,
  totalSeats: z
    .number({ error: 'Total seats must be a number' })
    .int('Total seats must be a whole number')
    .min(1, 'Total seats must be at least 1'),
})

export const editEventFormSchema = z.object({
  ...baseEventFields,
})

export const addSeatsFormSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
})

export type CreateEventFormValues = z.infer<typeof createEventFormSchema>
export type EditEventFormValues = z.infer<typeof editEventFormSchema>
export type AddSeatsFormValues = z.infer<typeof addSeatsFormSchema>

export function toLocalDateTimeInput(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

