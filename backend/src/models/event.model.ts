import mongoose, { type Document, type Model, Schema } from "mongoose";

export interface IEvent extends Document {
  _id: mongoose.Types.ObjectId;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

function stripVersion(_doc: unknown, ret: Record<string, unknown>): Record<string, unknown> {
  Reflect.deleteProperty(ret, "__v");
  return ret;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: [true, "Event code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, "Event code must be at least 2 characters"],
      maxlength: [30, "Event code must not exceed 30 characters"],
      match: [/^[A-Z0-9-]+$/, "Event code can only contain letters, numbers, and hyphens"],
    },
    name: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
      minlength: [2, "Event name must be at least 2 characters"],
      maxlength: [150, "Event name must not exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [5, "Description must be at least 5 characters"],
      maxlength: [2000, "Description must not exceed 2000 characters"],
    },
    venue: {
      type: String,
      required: [true, "Venue is required"],
      trim: true,
      minlength: [2, "Venue must be at least 2 characters"],
      maxlength: [200, "Venue must not exceed 200 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      minlength: [2, "Category must be at least 2 characters"],
      maxlength: [60, "Category must not exceed 60 characters"],
    },
    dateTime: {
      type: Date,
      required: [true, "Event date and time is required"],
    },
    ticketPrice: {
      type: Number,
      required: [true, "Ticket price is required"],
      min: [0, "Ticket price cannot be negative"],
    },
    totalSeats: {
      type: Number,
      required: [true, "Total seats is required"],
      min: [1, "Total seats must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Total seats must be an integer",
      },
    },
    availableSeats: {
      type: Number,
      required: [true, "Available seats is required"],
      min: [0, "Available seats cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Available seats must be an integer",
      },
    },
  },
  {
    timestamps: true,
    toJSON: { transform: stripVersion },
    toObject: { transform: stripVersion },
  }
);

eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ ticketPrice: 1 });

export const Event: Model<IEvent> = mongoose.model<IEvent>("Event", eventSchema);

