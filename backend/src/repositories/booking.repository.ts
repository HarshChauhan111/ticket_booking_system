import type { ClientSession } from "mongoose";
import { Booking, type IBooking } from "../models/booking.model.js";

export interface CreateBookingRecordInput {
  user: string;
  event: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

export const bookingRepository = {
  async create(
    data: CreateBookingRecordInput,
    session?: ClientSession
  ): Promise<IBooking> {
    const booking = new Booking({
      ...data,
      status: "confirmed",
    });
    return booking.save(session ? { session } : undefined);
  },

  async findById(
    id: string,
    session?: ClientSession
  ): Promise<IBooking | null> {
    const query = Booking.findById(id);
    if (session) {
      query.session(session);
    }
    return query.exec();
  },

  async findByUserId(userId: string): Promise<IBooking[]> {
    return Booking.find({ user: userId })
      .populate("event", "eventCode name venue category dateTime ticketPrice")
      .sort({ bookedAt: -1, createdAt: -1 })
      .exec();
  },

  async cancelConfirmedById(
    bookingId: string,
    userId: string,
    session?: ClientSession
  ): Promise<IBooking | null> {
    return Booking.findOneAndUpdate(
      { _id: bookingId, user: userId, status: "confirmed" },
      { $set: { status: "cancelled" } },
      { returnDocument: "after", ...(session ? { session } : {}) }
    ).exec();
  },
};

