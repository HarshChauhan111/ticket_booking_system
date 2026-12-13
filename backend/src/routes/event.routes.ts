import { Router } from "express";
import { bookingController } from "../controllers/booking.controller.js";
import { eventController } from "../controllers/event.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";

export const eventRouter = Router();

// Public discovery & search routes
// IMPORTANT: /search must be registered before /:id so "search" is not parsed as an ID
eventRouter.get("/", eventController.listUpcoming);
eventRouter.get("/search", eventController.search);
eventRouter.get("/:id", eventController.getById);

// Authenticated user booking route
eventRouter.post("/:id/book", authenticate, bookingController.book);

// Admin-only event management routes
eventRouter.post("/", authenticate, authorize("admin"), eventController.create);
eventRouter.put("/:id", authenticate, authorize("admin"), eventController.update);
eventRouter.delete("/:id", authenticate, authorize("admin"), eventController.remove);
eventRouter.post(
  "/:id/add-seats",
  authenticate,
  authorize("admin"),
  eventController.addSeats
);

