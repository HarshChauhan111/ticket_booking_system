import { bookTicketsSchema } from "../../../src/validators/booking.validator";

describe("booking.validator", () => {
  it("accepts a positive integer ticket quantity", () => {
    expect(bookTicketsSchema.parse({ tickets: 1 }).tickets).toBe(1);
    expect(bookTicketsSchema.parse({ tickets: 5 }).tickets).toBe(5);
  });

  it("rejects zero tickets", () => {
    expect(() => bookTicketsSchema.parse({ tickets: 0 })).toThrow();
  });

  it("rejects negative tickets", () => {
    expect(() => bookTicketsSchema.parse({ tickets: -3 })).toThrow();
  });

  it("rejects decimal tickets", () => {
    expect(() => bookTicketsSchema.parse({ tickets: 2.5 })).toThrow();
  });

  it("rejects non-numeric or missing tickets", () => {
    expect(() => bookTicketsSchema.parse({ tickets: "2" })).toThrow();
    expect(() => bookTicketsSchema.parse({})).toThrow();
  });
});

