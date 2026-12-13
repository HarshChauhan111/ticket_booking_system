import mongoose from "mongoose";
import type { IBooking } from "../models/booking.model.js";
import { bookingRepository } from "../repositories/booking.repository.js";
import { eventRepository } from "../repositories/event.repository.js";
import { ApiError } from "../utils/ApiError.js";
import { assertValidObjectId } from "../utils/validation.js";

export const bookingService = {
  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<IBooking> {
    assertValidObjectId(eventId, "event");

    const session = await mongoose.startSession();
    let createdBooking!: IBooking;

    try {
      await session.withTransaction(async () => {
        const now = new Date();

        // Atomically verify future date + sufficient seats and decrement availableSeats
        const reservedEvent = await eventRepository.reserveSeats(
          eventId,
          tickets,
          now,
          session
        );

        if (!reservedEvent) {
          const event = await eventRepository.findById(eventId, session);
          if (!event) {
            throw ApiError.notFound("Event not found");
          }
          if (event.dateTime.getTime() <= now.getTime()) {
            throw ApiError.badRequest("Cannot book tickets for a past event");
          }
          throw ApiError.conflict(
            `Only ${event.availableSeats} seat(s) available for this event`
          );
        }

        // Preserve ticket price at booking time (rounded to 2 decimal places)
        const totalPrice =
          Math.round(reservedEvent.ticketPrice * tickets * 100) / 100;

        createdBooking = await bookingRepository.create(
          {
            user: userId,
            event: eventId,
            tickets,
            totalPrice,
            bookedAt: now,
          },
          session
        );
      });

      return createdBooking;
    } finally {
      await session.endSession();
    }
  },

  async getMyBookings(userId: string): Promise<IBooking[]> {
    return bookingRepository.findByUserId(userId);
  },

  async cancelBooking(userId: string, bookingId: string): Promise<IBooking> {
    assertValidObjectId(bookingId, "booking");

    const session = await mongoose.startSession();
    let cancelledBooking!: IBooking;

    try {
      await session.withTransaction(async () => {
        const existing = await bookingRepository.findById(bookingId, session);
        if (!existing) {
          throw ApiError.notFound("Booking not found");
        }

        if (existing.user.toString() !== userId) {
          throw ApiError.forbidden("You can only cancel your own bookings");
        }

        if (existing.status === "cancelled") {
          throw ApiError.conflict("Booking is already cancelled");
        }

        const event = await eventRepository.findById(
          existing.event.toString(),
          session
        );
        if (!event) {
          throw ApiError.notFound("Associated event not found");
        }

        if (event.dateTime.getTime() <= Date.now()) {
          throw ApiError.badRequest(
            "Cannot cancel a booking after the event has started"
          );
        }

        // Atomically transition confirmed -> cancelled inside the transaction
        const updated = await bookingRepository.cancelConfirmedById(
          bookingId,
          userId,
          session
        );
        if (!updated) {
          throw ApiError.conflict("Booking is already cancelled");
        }

        await eventRepository.restoreSeats(
          existing.event.toString(),
          existing.tickets,
          session
        );

        cancelledBooking = updated;
      });

      return cancelledBooking;
    } finally {
      await session.endSession();
    }
  },
};
