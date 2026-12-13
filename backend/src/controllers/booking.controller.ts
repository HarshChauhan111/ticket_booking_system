import type { NextFunction, Request, Response } from "express";
import { bookingService } from "../services/booking.service.js";
import { ApiError } from "../utils/ApiError.js";
import { successResponse } from "../utils/ApiResponse.js";
import { getIdParam } from "../utils/validation.js";
import { bookTicketsSchema } from "../validators/booking.validator.js";

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw ApiError.unauthorized();
  }
  return req.user.id;
}

export const bookingController = {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getAuthenticatedUserId(req);
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await bookingService.bookTickets(
        userId,
        getIdParam(req),
        tickets
      );
      res
        .status(201)
        .json(successResponse("Booking confirmed successfully", { booking }));
    } catch (error) {
      next(error);
    }
  },

  async getMyBookings(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = getAuthenticatedUserId(req);
      const bookings = await bookingService.getMyBookings(userId);
      res
        .status(200)
        .json(successResponse("Bookings fetched successfully", { bookings }));
    } catch (error) {
      next(error);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getAuthenticatedUserId(req);
      const booking = await bookingService.cancelBooking(
        userId,
        getIdParam(req)
      );
      res
        .status(200)
        .json(successResponse("Booking cancelled successfully", { booking }));
    } catch (error) {
      next(error);
    }
  },
};
