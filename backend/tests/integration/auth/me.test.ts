import request from "supertest";
import { app } from "../../../src/app";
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

describe("GET /api/auth/me", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("returns 401 when JWT is invalid", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("returns 200 with the authenticated user profile (without password)", async () => {
    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Alice Smith",
      email: "alice@example.com",
      password: "Password123",
    });

    const token = registerRes.body.data.token as string;

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(res.body.data.user.name).toBe("Alice Smith");
    expect(res.body.data.user.role).toBe("user");
    expect(res.body.data.user.password).toBeUndefined();
  });
});

