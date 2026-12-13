import jwt from "jsonwebtoken";
import request from "supertest";
import { app } from "../../../src/app";
import { env } from "../../../src/config/env";
import { Booking } from "../../../src/models/booking.model";
import { Event } from "../../../src/models/event.model";
import { User } from "../../../src/models/user.model";
import { bookingRepository } from "../../../src/repositories/booking.repository";
import {
  clearCollections,
  connectTestReplSet,
  disconnectTestDB,
} from "../../setup/db";

beforeAll(async () => {
  await connectTestReplSet();
}, 60000);

afterAll(async () => {
  await disconnectTestDB();
}, 30000);

afterEach(async () => {
  await clearCollections();
});

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

async function createUserWithToken(
  email: string,
  role: "user" | "admin" = "user"
): Promise<{ userId: string; token: string }> {
  const user = await User.create({
    name: email.split("@")[0] ?? "User",
    email,
    password: "HashedPassword123!",
    role,
  });

  const token = jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  return { userId: user._id.toString(), token };
}

async function createEventDoc(overrides: Record<string, unknown> = {}) {
  return Event.create({
    eventCode: "BOOK-EVT-1",
    name: "Symphony Gala",
    description: "An evening of classical orchestral music.",
    venue: "Grand Opera House",
    category: "Music",
    dateTime: futureDate(7),
    ticketPrice: 49.99,
    totalSeats: 10,
    availableSeats: 10,
    ...overrides,
  });
}

describe("Booking API (with MongoDB Replica Set transactions)", () => {
  // ── Book Tickets (POST /api/events/:id/book) ──────────────────────────────

  describe("POST /api/events/:id/book", () => {
    it("creates a confirmed booking, calculates totalPrice, and decrements availableSeats", async () => {
      const { token } = await createUserWithToken("alice@example.com");
      const event = await createEventDoc({ ticketPrice: 49.99, totalSeats: 10, availableSeats: 10 });

      const res = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const booking = res.body.data.booking;
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(149.97);
      expect(booking.status).toBe("confirmed");
      expect(booking.bookedAt).toBeDefined();

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent?.availableSeats).toBe(7);
    });

    it("preserves booking totalPrice even if event ticketPrice is updated later", async () => {
      const { token: userToken } = await createUserWithToken("alice@example.com");
      const { token: adminToken } = await createUserWithToken("admin@example.com", "admin");
      const event = await createEventDoc({ ticketPrice: 50, totalSeats: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.data.booking.totalPrice).toBe(100);

      // Admin raises ticket price
      const updateRes = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });
      expect(updateRes.status).toBe(200);

      // Existing booking retains original totalPrice
      const myBookings = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${userToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.data.bookings[0].totalPrice).toBe(100);
    });

    it("returns 401 when unauthenticated", async () => {
      const event = await createEventDoc();
      const res = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it("returns 422 for zero, negative, or decimal ticket quantities", async () => {
      const { token } = await createUserWithToken("alice@example.com");
      const event = await createEventDoc();

      for (const tickets of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${event._id.toString()}/book`)
          .set("Authorization", `Bearer ${token}`)
          .send({ tickets });
        expect(res.status).toBe(422);
      }
    });

    it("returns 409 when requesting more tickets than available seats", async () => {
      const { token } = await createUserWithToken("alice@example.com");
      const event = await createEventDoc({ totalSeats: 5, availableSeats: 2 });

      const res = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      const unchangedEvent = await Event.findById(event._id);
      expect(unchangedEvent?.availableSeats).toBe(2);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it("returns 400 when attempting to book a past event", async () => {
      const { token } = await createUserWithToken("alice@example.com");
      const pastEvent = await createEventDoc({
        eventCode: "PAST-BOOK",
        dateTime: futureDate(-1),
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent._id.toString()}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it("prevents overselling under concurrent booking requests for the last seats", async () => {
      const user1 = await createUserWithToken("u1@example.com");
      const user2 = await createUserWithToken("u2@example.com");
      const user3 = await createUserWithToken("u3@example.com");
      const user4 = await createUserWithToken("u4@example.com");

      // Only 5 seats available; 4 users simultaneously try to book 3 seats each
      const event = await createEventDoc({
        eventCode: "CONC-1",
        totalSeats: 5,
        availableSeats: 5,
      });

      const responses = await Promise.all(
        [user1, user2, user3, user4].map(({ token }) =>
          request(app)
            .post(`/api/events/${event._id.toString()}/book`)
            .set("Authorization", `Bearer ${token}`)
            .send({ tickets: 3 })
        )
      );

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(3);

      const refreshedEvent = await Event.findById(event._id);
      expect(refreshedEvent?.availableSeats).toBe(2);
      expect(await Booking.countDocuments({ event: event._id, status: "confirmed" })).toBe(1);
    });

    it("rolls back seat reservation if booking creation fails inside the transaction", async () => {
      const { token } = await createUserWithToken("rollback@example.com");
      const event = await createEventDoc({
        eventCode: "TX-ROLLBACK",
        totalSeats: 10,
        availableSeats: 10,
      });

      const createSpy = jest
        .spyOn(bookingRepository, "create")
        .mockRejectedValueOnce(new Error("Simulated DB failure"));

      const res = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 4 });

      createSpy.mockRestore();

      expect(res.status).toBe(500);
      const unchangedEvent = await Event.findById(event._id);
      expect(unchangedEvent?.availableSeats).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });
  });

  // ── Personal Booking History (GET /api/bookings/me) ───────────────────────

  describe("GET /api/bookings/me", () => {
    it("returns only the authenticated user's bookings", async () => {
      const alice = await createUserWithToken("alice@example.com");
      const bob = await createUserWithToken("bob@example.com");
      const event1 = await createEventDoc({ eventCode: "HIST-1", name: "Event One" });
      const event2 = await createEventDoc({ eventCode: "HIST-2", name: "Event Two" });

      await request(app)
        .post(`/api/events/${event1._id.toString()}/book`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event2._id.toString()}/book`)
        .set("Authorization", `Bearer ${bob.token}`)
        .send({ tickets: 1 });

      const aliceRes = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${alice.token}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.data.bookings).toHaveLength(1);
      expect(aliceRes.body.data.bookings[0].event.eventCode).toBe("HIST-1");
    });
  });

  // ── Cancel Booking (POST /api/bookings/:id/cancel) ────────────────────────

  describe("POST /api/bookings/:id/cancel", () => {
    it("cancels a confirmed booking and restores availableSeats", async () => {
      const alice = await createUserWithToken("alice@example.com");
      const event = await createEventDoc({
        eventCode: "CAN-1",
        totalSeats: 10,
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.data.booking._id as string;
      expect((await Event.findById(event._id))?.availableSeats).toBe(6);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe("cancelled");

      const refreshedEvent = await Event.findById(event._id);
      expect(refreshedEvent?.availableSeats).toBe(10);
    });

    it("prevents cancelling another user's booking (403)", async () => {
      const alice = await createUserWithToken("alice@example.com");
      const bob = await createUserWithToken("bob@example.com");
      const event = await createEventDoc({ eventCode: "CAN-OWN" });

      const bookRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.data.booking._id as string;

      const bobCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${bob.token}`);

      expect(bobCancel.status).toBe(403);
      const booking = await Booking.findById(bookingId);
      expect(booking?.status).toBe("confirmed");
      expect((await Event.findById(event._id))?.availableSeats).toBe(8);
    });

    it("prevents double cancellation (409) and does not double-restore seats", async () => {
      const alice = await createUserWithToken("alice@example.com");
      const event = await createEventDoc({
        eventCode: "CAN-DBL",
        totalSeats: 10,
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ tickets: 3 });

      const bookingId = bookRes.body.data.booking._id as string;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.token}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.token}`);
      expect(secondCancel.status).toBe(409);

      expect((await Event.findById(event._id))?.availableSeats).toBe(10);
    });

    it("prevents cancellation after the event has already started (400)", async () => {
      const alice = await createUserWithToken("alice@example.com");
      const event = await createEventDoc({
        eventCode: "CAN-PAST",
        totalSeats: 10,
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set("Authorization", `Bearer ${alice.token}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.data.booking._id as string;

      // Move event dateTime to the past to simulate event already started
      await Event.findByIdAndUpdate(event._id, {
        $set: { dateTime: futureDate(-1) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.token}`);

      expect(cancelRes.status).toBe(400);
      expect((await Booking.findById(bookingId))?.status).toBe("confirmed");
      expect((await Event.findById(event._id))?.availableSeats).toBe(8);
    });
  });
});
