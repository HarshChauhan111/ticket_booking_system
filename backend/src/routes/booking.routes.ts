import { Router } from "express";
import { bookingController } from "../controllers/booking.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

export const bookingRouter = Router();

bookingRouter.get("/me", authenticate, bookingController.getMyBookings);
bookingRouter.post("/:id/cancel", authenticate, bookingController.cancel);

