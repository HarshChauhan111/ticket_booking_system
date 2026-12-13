import request from "supertest";
import { app } from "../../src/app";

/**
 * Health-check integration test.
 * Does NOT require a running MongoDB — the endpoint reports DB state
 * but does not depend on a live connection to return 200.
 */
describe("GET /api/health", () => {
  it("returns 200 with the expected shape", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Service is running");
    expect(response.body.data).toMatchObject({
      status: "ok",
      environment: "test",
    });
    expect(typeof response.body.data.timestamp).toBe("string");
    expect(typeof response.body.data.database).toBe("string");
  });

  it("returns 404 for an unknown route", async () => {
    const response = await request(app).get("/api/does-not-exist");
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
