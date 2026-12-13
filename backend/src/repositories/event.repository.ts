import type { ClientSession } from "mongoose";
import { Event, type IEvent } from "../models/event.model.js";
import type {
  CreateEventInput,
  EventSearchQuery,
  PaginationQuery,
  UpdateEventInput,
} from "../validators/event.validator.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface PaginatedEvents {
  items: IEvent[];
  total: number;
}

async function paginateEvents(
  filter: Record<string, unknown>,
  page: number,
  limit: number
): Promise<PaginatedEvents> {
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Event.find(filter).sort({ dateTime: 1 }).skip(skip).limit(limit).exec(),
    Event.countDocuments(filter).exec(),
  ]);

  return { items, total };
}

export const eventRepository = {
  async findById(id: string, session?: ClientSession): Promise<IEvent | null> {
    const query = Event.findById(id);
    if (session) {
      query.session(session);
    }
    return query.exec();
  },

  async reserveSeats(
    id: string,
    tickets: number,
    now: Date,
    session?: ClientSession
  ): Promise<IEvent | null> {
    return Event.findOneAndUpdate(
      {
        _id: id,
        availableSeats: { $gte: tickets },
        dateTime: { $gt: now },
      },
      { $inc: { availableSeats: -tickets } },
      { returnDocument: "after", ...(session ? { session } : {}) }
    ).exec();
  },

  async restoreSeats(
    id: string,
    tickets: number,
    session?: ClientSession
  ): Promise<IEvent | null> {
    return Event.findByIdAndUpdate(
      id,
      { $inc: { availableSeats: tickets } },
      { returnDocument: "after", ...(session ? { session } : {}) }
    ).exec();
  },

  async findByCode(eventCode: string): Promise<IEvent | null> {
    return Event.findOne({ eventCode }).exec();
  },

  async findByCodeExcludingId(
    eventCode: string,
    excludeId: string
  ): Promise<IEvent | null> {
    return Event.findOne({ eventCode, _id: { $ne: excludeId } }).exec();
  },

  async create(data: CreateEventInput): Promise<IEvent> {
    const event = new Event({
      ...data,
      availableSeats: data.totalSeats,
    });
    return event.save();
  },

  async updateById(id: string, data: UpdateEventInput): Promise<IEvent | null> {
    // Build a clean update object omitting undefined keys (exactOptionalPropertyTypes)
    const updateFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        updateFields[key] = value;
      }
    }

    return Event.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { returnDocument: "after", runValidators: true }
    ).exec();
  },

  async deleteById(id: string): Promise<IEvent | null> {
    return Event.findByIdAndDelete(id).exec();
  },

  async addSeats(id: string, seats: number): Promise<IEvent | null> {
    return Event.findByIdAndUpdate(
      id,
      { $inc: { totalSeats: seats, availableSeats: seats } },
      { returnDocument: "after", runValidators: true }
    ).exec();
  },

  async findUpcoming({ page, limit }: PaginationQuery): Promise<PaginatedEvents> {
    return paginateEvents({ dateTime: { $gte: new Date() } }, page, limit);
  },

  async search(query: EventSearchQuery): Promise<PaginatedEvents> {
    const filter: Record<string, unknown> = {};

    if (query.q) {
      filter["name"] = { $regex: escapeRegex(query.q), $options: "i" };
    }

    if (query.venue) {
      filter["venue"] = { $regex: escapeRegex(query.venue), $options: "i" };
    }

    if (query.category) {
      filter["category"] = {
        $regex: `^${escapeRegex(query.category)}$`,
        $options: "i",
      };
    }

    if (query.startDate || query.endDate) {
      const dateFilter: Record<string, Date> = {};
      if (query.startDate) {
        dateFilter["$gte"] = query.startDate;
      }
      if (query.endDate) {
        dateFilter["$lte"] = query.endDate;
      }
      filter["dateTime"] = dateFilter;
    } else {
      // Default search results to upcoming events unless caller specifies a date range
      filter["dateTime"] = { $gte: new Date() };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (query.minPrice !== undefined) {
        priceFilter["$gte"] = query.minPrice;
      }
      if (query.maxPrice !== undefined) {
        priceFilter["$lte"] = query.maxPrice;
      }
      filter["ticketPrice"] = priceFilter;
    }

    return paginateEvents(filter, query.page, query.limit);
  },
};
