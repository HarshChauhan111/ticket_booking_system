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
  name: "Jane Doe",
  email: "jane@example.com",
  password: "Password123",
};

describe("POST /api/auth/register", () => {
  // ── Success ────────────────────────────────────────────────────────────────

  it("registers a new user and returns a token", async () => {
    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(typeof res.body.data.token).toBe("string");
  });

  it("returns the user object without the password", async () => {
    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(201);
    const user = res.body.data.user;
    expect(user).toBeDefined();
    expect(user.email).toBe(validUser.email.toLowerCase());
    expect(user.name).toBe(validUser.name);
    expect(user.role).toBe("user");
    expect(user.password).toBeUndefined();
  });

  it("assigns 'user' role by default — cannot self-assign admin", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("user");
  });

  // ── Duplicate email ────────────────────────────────────────────────────────

  it("returns 409 when email already exists", async () => {
    await request(app).post("/api/auth/register").send(validUser);
    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already (exists|registered)/i);
  });

  it("treats email as case-insensitive for duplicate check", async () => {
    await request(app).post("/api/auth/register").send(validUser);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "JANE@EXAMPLE.COM" });

    expect(res.status).toBe(409);
  });

  // ── Validation — email ─────────────────────────────────────────────────────

  it("returns 422 for an invalid email format", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "not-an-email" });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("returns 422 when email is missing", async () => {
    const { email: _email, ...noEmail } = validUser;
    const res = await request(app).post("/api/auth/register").send(noEmail);

    expect(res.status).toBe(422);
  });

  // ── Validation — password ──────────────────────────────────────────────────

  it("returns 422 when password is too short (< 8 chars)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, password: "Ab1" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when password has no uppercase letter", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, password: "password123" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when password has no lowercase letter", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, password: "PASSWORD123" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when password has no digit", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, password: "PasswordOnly" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when password is missing", async () => {
    const { password: _password, ...noPassword } = validUser;
    const res = await request(app).post("/api/auth/register").send(noPassword);

    expect(res.status).toBe(422);
  });

  // ── Validation — name ──────────────────────────────────────────────────────

  it("returns 422 when name is too short (< 2 chars)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, name: "J" });

    expect(res.status).toBe(422);
  });

  it("returns 422 when name is missing", async () => {
    const { name: _name, ...noName } = validUser;
    const res = await request(app).post("/api/auth/register").send(noName);

    expect(res.status).toBe(422);
  });

  // ── Empty body ─────────────────────────────────────────────────────────────

  it("returns 422 when body is empty", async () => {
    const res = await request(app).post("/api/auth/register").send({});
    expect(res.status).toBe(422);
  });
});
