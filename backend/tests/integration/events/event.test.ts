import jwt from "jsonwebtoken";
import request from "supertest";
import { app } from "../../../src/app";
import { env } from "../../../src/config/env";
import { Event } from "../../../src/models/event.model";
import { User } from "../../../src/models/user.model";
import {
  clearCollections,
  connectTestDB,
  disconnectTestDB,
} from "../../setup/db";

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});

afterEach(async () => {
  await clearCollections();
});

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

async function createTokenForRole(role: "user" | "admin"): Promise<string> {
  const email = role === "admin" ? "admin@test.com" : "user@test.com";
  const user = await User.create({
    name: role === "admin" ? "Admin User" : "Normal User",
    email,
    password: "HashedPassword123!",
    role,
  });

  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

const makeEventPayload = (overrides: Record<string, unknown> = {}) => ({
  eventCode: "EVT-100",
  name: "Indie Rock Night",
  description: "Live indie concert in the main auditorium.",
  venue: "City Arena",
  category: "Music",
  dateTime: futureIso(10),
  ticketPrice: 75,
  totalSeats: 150,
  ...overrides,
});

describe("Event Management API", () => {
  // ── Create Event (POST /api/events) ───────────────────────────────────────

  describe("POST /api/events", () => {
    it("allows an admin to create an event and initializes availableSeats to totalSeats", async () => {
      const adminToken = await createTokenForRole("admin");

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload());

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event.eventCode).toBe("EVT-100");
      expect(res.body.data.event.totalSeats).toBe(150);
      expect(res.body.data.event.availableSeats).toBe(150);
    });

    it("returns 401 when unauthenticated", async () => {
      const res = await request(app).post("/api/events").send(makeEventPayload());
      expect(res.status).toBe(401);
    });

    it("returns 403 when a normal user attempts to create an event", async () => {
      const userToken = await createTokenForRole("user");

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(makeEventPayload());

      expect(res.status).toBe(403);
    });

    it("returns 409 when creating an event with a duplicate eventCode", async () => {
      const adminToken = await createTokenForRole("admin");
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload({ eventCode: "CONF-2027" }));

      const dupRes = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload({ eventCode: "conf-2027", name: "Another Event" }));

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.success).toBe(false);
    });

    it("returns 422 for invalid event data (negative price, zero seats, past date)", async () => {
      const adminToken = await createTokenForRole("admin");

      const badPrice = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload({ ticketPrice: -1 }));
      expect(badPrice.status).toBe(422);

      const badSeats = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload({ eventCode: "EVT-101", totalSeats: 0 }));
      expect(badSeats.status).toBe(422);

      const pastDate = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(makeEventPayload({ eventCode: "EVT-102", dateTime: futureIso(-2) }));
      expect(pastDate.status).toBe(422);
    });
  });

  // ── List Upcoming Events & Get Single Event ───────────────────────────────

  describe("GET /api/events & GET /api/events/:id", () => {
    it("returns only upcoming events sorted by dateTime ascending with pagination", async () => {
      await Event.create([
        {
          ...makeEventPayload({ eventCode: "PAST-1", name: "Past Show" }),
          dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
          availableSeats: 150,
        },
        {
          ...makeEventPayload({ eventCode: "UP-2", name: "Later Show" }),
          dateTime: new Date(futureIso(20)),
          availableSeats: 150,
        },
        {
          ...makeEventPayload({ eventCode: "UP-1", name: "Sooner Show" }),
          dateTime: new Date(futureIso(5)),
          availableSeats: 150,
        },
        {
          ...makeEventPayload({ eventCode: "UP-3", name: "Latest Show" }),
          dateTime: new Date(futureIso(30)),
          availableSeats: 150,
        },
      ]);

      const page1 = await request(app).get("/api/events?page=1&limit=2");
      expect(page1.status).toBe(200);
      expect(page1.body.success).toBe(true);
      expect(page1.body.data.total).toBe(3);
      expect(page1.body.data.totalPages).toBe(2);
      expect(page1.body.data.items).toHaveLength(2);
      expect(page1.body.data.items[0].eventCode).toBe("UP-1");
      expect(page1.body.data.items[1].eventCode).toBe("UP-2");

      const page2 = await request(app).get("/api/events?page=2&limit=2");
      expect(page2.status).toBe(200);
      expect(page2.body.data.items).toHaveLength(1);
      expect(page2.body.data.items[0].eventCode).toBe("UP-3");
    });

    it("returns event details by ID and 400/404 for invalid/missing IDs", async () => {
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "DETAIL-1" }),
        dateTime: new Date(futureIso(7)),
        availableSeats: 150,
      });

      const res = await request(app).get(`/api/events/${created._id.toString()}`);
      expect(res.status).toBe(200);
      expect(res.body.data.event.eventCode).toBe("DETAIL-1");

      const invalidId = await request(app).get("/api/events/not-an-object-id");
      expect(invalidId.status).toBe(400);

      const missing = await request(app).get("/api/events/65f000000000000000000001");
      expect(missing.status).toBe(404);
    });
  });

  // ── Search & Filters (GET /api/events/search) ─────────────────────────────

  describe("GET /api/events/search", () => {
    beforeEach(async () => {
      await Event.create([
        {
          eventCode: "MUS-1",
          name: "Jazz Under the Stars",
          description: "Smooth evening jazz concert.",
          venue: "Riverside Amphitheater",
          category: "Music",
          dateTime: new Date(futureIso(5)),
          ticketPrice: 50,
          totalSeats: 100,
          availableSeats: 100,
        },
        {
          eventCode: "TECH-1",
          name: "TypeScript Summit",
          description: "Deep dive into full-stack TypeScript.",
          venue: "Metro Convention Hall",
          category: "Technology",
          dateTime: new Date(futureIso(15)),
          ticketPrice: 150,
          totalSeats: 300,
          availableSeats: 300,
        },
        {
          eventCode: "SPR-1",
          name: "City Marathon Expo",
          description: "Annual city sports expo.",
          venue: "Riverside Stadium",
          category: "Sports",
          dateTime: new Date(futureIso(25)),
          ticketPrice: 25,
          totalSeats: 500,
          availableSeats: 500,
        },
      ]);
    });

    it("searches by event name (case-insensitive)", async () => {
      const res = await request(app).get("/api/events/search?q=jazz");
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].eventCode).toBe("MUS-1");
    });

    it("searches by venue (case-insensitive)", async () => {
      const res = await request(app).get("/api/events/search?venue=riverside");
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(2);
    });

    it("filters by category", async () => {
      const res = await request(app).get("/api/events/search?category=Technology");
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].eventCode).toBe("TECH-1");
    });

    it("filters by date range", async () => {
      const start = futureIso(10);
      const end = futureIso(20);
      const res = await request(app).get(
        `/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`
      );
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].eventCode).toBe("TECH-1");
    });

    it("filters by minPrice and maxPrice", async () => {
      const res = await request(app).get("/api/events/search?minPrice=40&maxPrice=100");
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].eventCode).toBe("MUS-1");
    });
  });

  // ── Update Event (PUT /api/events/:id) ────────────────────────────────────

  describe("PUT /api/events/:id", () => {
    it("allows an admin to update mutable event fields", async () => {
      const adminToken = await createTokenForRole("admin");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "UPD-1" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 150,
      });

      const res = await request(app)
        .put(`/api/events/${created._id.toString()}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Updated Rock Night", ticketPrice: 95 });

      expect(res.status).toBe(200);
      expect(res.body.data.event.name).toBe("Updated Rock Night");
      expect(res.body.data.event.ticketPrice).toBe(95);
    });

    it("returns 409 when updating eventCode to another event's code", async () => {
      const adminToken = await createTokenForRole("admin");
      await Event.create({
        ...makeEventPayload({ eventCode: "EXISTING-1" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 150,
      });
      const target = await Event.create({
        ...makeEventPayload({ eventCode: "TARGET-2" }),
        dateTime: new Date(futureIso(12)),
        availableSeats: 150,
      });

      const res = await request(app)
        .put(`/api/events/${target._id.toString()}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ eventCode: "existing-1" });

      expect(res.status).toBe(409);
    });

    it("rejects updates to booking-related fields (availableSeats / totalSeats)", async () => {
      const adminToken = await createTokenForRole("admin");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "UPD-SEATS" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 100,
        totalSeats: 150,
      });

      const res = await request(app)
        .put(`/api/events/${created._id.toString()}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ availableSeats: 999 });

      expect(res.status).toBe(422);
    });

    it("returns 403 when a normal user attempts to update an event", async () => {
      const userToken = await createTokenForRole("user");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "UPD-AUTH" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 150,
      });

      const res = await request(app)
        .put(`/api/events/${created._id.toString()}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ name: "Unauthorized Update" });

      expect(res.status).toBe(403);
    });
  });

  // ── Delete Event (DELETE /api/events/:id) ─────────────────────────────────

  describe("DELETE /api/events/:id", () => {
    it("allows an admin to delete an event", async () => {
      const adminToken = await createTokenForRole("admin");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "DEL-1" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 150,
      });

      const res = await request(app)
        .delete(`/api/events/${created._id.toString()}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const found = await Event.findById(created._id);
      expect(found).toBeNull();
    });

    it("returns 403 for normal users and 404 for unknown event IDs", async () => {
      const userToken = await createTokenForRole("user");
      const adminToken = await createTokenForRole("admin");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "DEL-2" }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 150,
      });

      const forbidden = await request(app)
        .delete(`/api/events/${created._id.toString()}`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const notFound = await request(app)
        .delete("/api/events/65f000000000000000000001")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(notFound.status).toBe(404);
    });
  });

  // ── Add Seats (POST /api/events/:id/add-seats) ────────────────────────────

  describe("POST /api/events/:id/add-seats", () => {
    it("allows an admin to atomically increase totalSeats and availableSeats", async () => {
      const adminToken = await createTokenForRole("admin");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "SEAT-1", totalSeats: 100 }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 40,
      });

      const res = await request(app)
        .post(`/api/events/${created._id.toString()}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.data.event.totalSeats).toBe(125);
      expect(res.body.data.event.availableSeats).toBe(65);
    });

    it("returns 422 for non-positive seat additions and 403 for non-admin users", async () => {
      const adminToken = await createTokenForRole("admin");
      const userToken = await createTokenForRole("user");
      const created = await Event.create({
        ...makeEventPayload({ eventCode: "SEAT-2", totalSeats: 100 }),
        dateTime: new Date(futureIso(10)),
        availableSeats: 100,
      });

      const badRes = await request(app)
        .post(`/api/events/${created._id.toString()}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(422);

      const forbidden = await request(app)
        .post(`/api/events/${created._id.toString()}/add-seats`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(forbidden.status).toBe(403);
    });
  });
});

