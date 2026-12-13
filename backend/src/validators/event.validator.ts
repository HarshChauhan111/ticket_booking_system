import { z } from "zod";

const eventCodeSchema = z
  .string({ error: "Event code is required" })
  .trim()
  .min(2, "Event code must be at least 2 characters")
  .max(30, "Event code must not exceed 30 characters")
  .regex(/^[A-Za-z0-9-]+$/, "Event code can only contain letters, numbers, and hyphens")
  .transform((val) => val.toUpperCase());

const futureDateSchema = z.coerce
  .date({ error: "Please provide a valid date and time" })
  .refine((date) => !Number.isNaN(date.getTime()), "Invalid date and time")
  .refine((date) => date.getTime() > Date.now(), "Event date and time must be in the future");

export const createEventSchema = z.object({
  eventCode: eventCodeSchema,
  name: z
    .string({ error: "Event name is required" })
    .trim()
    .min(2, "Event name must be at least 2 characters")
    .max(150, "Event name must not exceed 150 characters"),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(2000, "Description must not exceed 2000 characters"),
  venue: z
    .string({ error: "Venue is required" })
    .trim()
    .min(2, "Venue must be at least 2 characters")
    .max(200, "Venue must not exceed 200 characters"),
  category: z
    .string({ error: "Category is required" })
    .trim()
    .min(2, "Category must be at least 2 characters")
    .max(60, "Category must not exceed 60 characters"),
  dateTime: futureDateSchema,
  ticketPrice: z
    .number({ error: "Ticket price must be a number" })
    .min(0, "Ticket price cannot be negative"),
  totalSeats: z
    .number({ error: "Total seats must be a number" })
    .int("Total seats must be an integer")
    .min(1, "Total seats must be at least 1"),
});

// Strict schema ensures booking-controlled fields (totalSeats, availableSeats) cannot be overwritten
export const updateEventSchema = z
  .object({
    eventCode: eventCodeSchema.optional(),
    name: z
      .string()
      .trim()
      .min(2, "Event name must be at least 2 characters")
      .max(150, "Event name must not exceed 150 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .min(5, "Description must be at least 5 characters")
      .max(2000, "Description must not exceed 2000 characters")
      .optional(),
    venue: z
      .string()
      .trim()
      .min(2, "Venue must be at least 2 characters")
      .max(200, "Venue must not exceed 200 characters")
      .optional(),
    category: z
      .string()
      .trim()
      .min(2, "Category must be at least 2 characters")
      .max(60, "Category must not exceed 60 characters")
      .optional(),
    dateTime: futureDateSchema.optional(),
    ticketPrice: z.number().min(0, "Ticket price cannot be negative").optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: "Seats must be a number" })
    .int("Seats must be an integer")
    .min(1, "Must add at least 1 seat"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const optionalDateQuery = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val ? new Date(val) : undefined))
  .refine(
    (date) => date === undefined || !Number.isNaN(date.getTime()),
    "Invalid date filter"
  );

const optionalPriceQuery = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val !== undefined && val !== "" ? Number(val) : undefined))
  .refine(
    (num) => num === undefined || (!Number.isNaN(num) && num >= 0),
    "Price filter must be a non-negative number"
  );

export const eventSearchQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    startDate: optionalDateQuery,
    endDate: optionalDateQuery,
    minPrice: optionalPriceQuery,
    maxPrice: optionalPriceQuery,
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: "minPrice cannot exceed maxPrice", path: ["minPrice"] }
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate.getTime() <= data.endDate.getTime(),
    { message: "startDate cannot be after endDate", path: ["startDate"] }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type EventSearchQuery = z.infer<typeof eventSearchQuerySchema>;

