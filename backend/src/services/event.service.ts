import mongoose from "mongoose";
import type { IEvent } from "../models/event.model.js";
import {
  eventRepository,
  type PaginatedEvents,
} from "../repositories/event.repository.js";
import { ApiError } from "../utils/ApiError.js";
import type {
  CreateEventInput,
  EventSearchQuery,
  PaginationQuery,
  UpdateEventInput,
} from "../validators/event.validator.js";

function assertValidObjectId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest("Invalid event ID");
  }
}

export const eventService = {
  async listUpcoming(query: PaginationQuery): Promise<PaginatedEvents> {
    return eventRepository.findUpcoming(query);
  },

  async searchEvents(query: EventSearchQuery): Promise<PaginatedEvents> {
    return eventRepository.search(query);
  },

  async getEventById(id: string): Promise<IEvent> {
    assertValidObjectId(id);
    const event = await eventRepository.findById(id);
    if (!event) {
      throw ApiError.notFound("Event not found");
    }
    return event;
  },

  async createEvent(input: CreateEventInput): Promise<IEvent> {
    const existing = await eventRepository.findByCode(input.eventCode);
    if (existing) {
      throw ApiError.conflict(`Event with code "${input.eventCode}" already exists`);
    }
    return eventRepository.create(input);
  },

  async updateEvent(id: string, input: UpdateEventInput): Promise<IEvent> {
    assertValidObjectId(id);

    if (input.eventCode) {
      const duplicate = await eventRepository.findByCodeExcludingId(
        input.eventCode,
        id
      );
      if (duplicate) {
        throw ApiError.conflict(`Event with code "${input.eventCode}" already exists`);
      }
    }

    const updated = await eventRepository.updateById(id, input);
    if (!updated) {
      throw ApiError.notFound("Event not found");
    }
    return updated;
  },

  async deleteEvent(id: string): Promise<void> {
    assertValidObjectId(id);
    const deleted = await eventRepository.deleteById(id);
    if (!deleted) {
      throw ApiError.notFound("Event not found");
    }
  },

  async addSeats(id: string, seats: number): Promise<IEvent> {
    assertValidObjectId(id);
    const updated = await eventRepository.addSeats(id, seats);
    if (!updated) {
      throw ApiError.notFound("Event not found");
    }
    return updated;
  },
};

