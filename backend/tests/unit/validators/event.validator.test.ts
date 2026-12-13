import {
  addSeatsSchema,
  createEventSchema,
  eventSearchQuerySchema,
  updateEventSchema,
} from "../../../src/validators/event.validator";

describe("event.validator", () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  describe("createEventSchema", () => {
    const validPayload = {
      eventCode: "tech-conf-2027",
      name: "Tech Conference 2027",
      description: "Annual developer and architecture summit.",
      venue: "Grand Convention Center",
      category: "Technology",
      dateTime: futureDate,
      ticketPrice: 99.5,
      totalSeats: 200,
    };

    it("accepts valid event input and normalizes eventCode to uppercase", () => {
      const parsed = createEventSchema.parse(validPayload);
      expect(parsed.eventCode).toBe("TECH-CONF-2027");
      expect(parsed.dateTime).toBeInstanceOf(Date);
      expect(parsed.ticketPrice).toBe(99.5);
      expect(parsed.totalSeats).toBe(200);
    });

    it("rejects invalid eventCode characters or length", () => {
      expect(() =>
        createEventSchema.parse({ ...validPayload, eventCode: "bad code!" })
      ).toThrow();
      expect(() =>
        createEventSchema.parse({ ...validPayload, eventCode: "A" })
      ).toThrow();
    });

    it("rejects negative ticketPrice", () => {
      expect(() =>
        createEventSchema.parse({ ...validPayload, ticketPrice: -10 })
      ).toThrow();
    });

    it("rejects non-integer or zero totalSeats", () => {
      expect(() =>
        createEventSchema.parse({ ...validPayload, totalSeats: 0 })
      ).toThrow();
      expect(() =>
        createEventSchema.parse({ ...validPayload, totalSeats: 10.5 })
      ).toThrow();
    });

    it("rejects past or invalid dateTime", () => {
      expect(() =>
        createEventSchema.parse({
          ...validPayload,
          dateTime: "not-a-date",
        })
      ).toThrow();
      expect(() =>
        createEventSchema.parse({
          ...validPayload,
          dateTime: new Date(Date.now() - 60_000).toISOString(),
        })
      ).toThrow();
    });
  });

  describe("updateEventSchema", () => {
    it("allows partial updates to mutable event metadata", () => {
      const parsed = updateEventSchema.parse({
        name: "Updated Name",
        ticketPrice: 120,
      });
      expect(parsed.name).toBe("Updated Name");
      expect(parsed.ticketPrice).toBe(120);
    });

    it("rejects updates to booking-related seat fields (totalSeats / availableSeats)", () => {
      expect(() =>
        updateEventSchema.parse({ availableSeats: 500 })
      ).toThrow();
      expect(() =>
        updateEventSchema.parse({ totalSeats: 500 })
      ).toThrow();
    });

    it("rejects empty update payloads", () => {
      expect(() => updateEventSchema.parse({})).toThrow();
    });
  });

  describe("addSeatsSchema", () => {
    it("accepts positive integer seat counts", () => {
      expect(addSeatsSchema.parse({ seats: 25 }).seats).toBe(25);
    });

    it("rejects zero, negative, or decimal seat counts", () => {
      expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: -5 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: 2.5 })).toThrow();
    });
  });

  describe("eventSearchQuerySchema", () => {
    it("rejects minPrice greater than maxPrice", () => {
      expect(() =>
        eventSearchQuerySchema.parse({ minPrice: "200", maxPrice: "50" })
      ).toThrow();
    });

    it("rejects startDate after endDate", () => {
      expect(() =>
        eventSearchQuerySchema.parse({
          startDate: "2028-05-10T00:00:00.000Z",
          endDate: "2028-05-01T00:00:00.000Z",
        })
      ).toThrow();
    });
  });
});

