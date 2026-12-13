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

const validUser = {
  name: "John Doe",
  email: "john@example.com",
  password: "Password123",
};

/** Helper: register and immediately return the created user's credentials */
async function registerUser(overrides = {}) {
  await request(app)
    .post("/api/auth/register")
    .send({ ...validUser, ...overrides });
}

describe("POST /api/auth/login", () => {
  // ── Success ────────────────────────────────────────────────────────────────

  it("logs in with valid credentials and returns a token", async () => {
    await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(typeof res.body.data.token).toBe("string");
  });

  it("returns the user object without the password", async () => {
    await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    const user = res.body.data.user;
    expect(user.email).toBe(validUser.email.toLowerCase());
    expect(user.password).toBeUndefined();
    expect(user.role).toBe("user");
  });

  it("login is case-insensitive on email", async () => {
    await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "JOHN@EXAMPLE.COM", password: validUser.password });

    expect(res.status).toBe(200);
  });

  // ── Wrong credentials ──────────────────────────────────────────────────────

  it("returns 401 for a wrong password", async () => {
    await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: "WrongPassword1" });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    // Generic message — must not reveal whether the email exists
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it("returns 401 for a non-existent email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "Password123" });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  // ── Validation ─────────────────────────────────────────────────────────────

  it("returns 422 for an invalid email format", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "Password123" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when email is missing", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ password: "Password123" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when password is missing", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email });

    expect(res.status).toBe(422);
  });

  it("returns 422 when body is empty", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(422);
  });

  // ── JWT protection ─────────────────────────────────────────────────────────

  it("returns a valid JWT that works on a protected route", async () => {
    await registerUser();
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });

    const token = loginRes.body.data.token as string;
    expect(token).toBeTruthy();

    const parts = token.split(".");
    expect(parts).toHaveLength(3);

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(validUser.email.toLowerCase());
  });
});
