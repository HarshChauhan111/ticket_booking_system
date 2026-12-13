import type { NextFunction, Request, Response } from "express";
import { eventService } from "../services/event.service.js";
import { paginatedResponse, successResponse } from "../utils/ApiResponse.js";
import {
  addSeatsSchema,
  createEventSchema,
  eventSearchQuerySchema,
  paginationQuerySchema,
  updateEventSchema,
} from "../validators/event.validator.js";

function getIdParam(req: Request): string {
  const id = req.params["id"];
  return typeof id === "string" ? id : "";
}

export const eventController = {
  async listUpcoming(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = paginationQuerySchema.parse(req.query);
      const { items, total } = await eventService.listUpcoming(query);
      res
        .status(200)
        .json(
          paginatedResponse(
            "Upcoming events fetched",
            items,
            total,
            query.page,
            query.limit
          )
        );
    } catch (error) {
      next(error);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = eventSearchQuerySchema.parse(req.query);
      const { items, total } = await eventService.searchEvents(query);
      res
        .status(200)
        .json(
          paginatedResponse(
            "Events search completed",
            items,
            total,
            query.page,
            query.limit
          )
        );
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.getEventById(getIdParam(req));
      res.status(200).json(successResponse("Event fetched", { event }));
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await eventService.createEvent(input);
      res
        .status(201)
        .json(successResponse("Event created successfully", { event }));
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateEventSchema.parse(req.body);
      const event = await eventService.updateEvent(getIdParam(req), input);
      res
        .status(200)
        .json(successResponse("Event updated successfully", { event }));
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.deleteEvent(getIdParam(req));
      res
        .status(200)
        .json(successResponse("Event deleted successfully", null));
    } catch (error) {
      next(error);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await eventService.addSeats(getIdParam(req), seats);
      res
        .status(200)
        .json(successResponse("Seats added successfully", { event }));
    } catch (error) {
      next(error);
    }
  },
};

