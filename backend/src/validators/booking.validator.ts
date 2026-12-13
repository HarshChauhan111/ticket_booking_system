import { z } from "zod";

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: "Ticket quantity must be a number" })
    .int("Ticket quantity must be an integer")
    .min(1, "Minimum ticket quantity is 1"),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

