import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { authenticate } from "../../../src/middlewares/authenticate";

// env.ts calls requireEnv which exits if variables are missing.
// The setupFiles already loaded .env.test, so JWT_SECRET is set.

const SECRET = process.env["JWT_SECRET"] as string;

function makeReq(authHeader?: string): Partial<Request> {
  return { headers: { authorization: authHeader } };
}

function makeRes(): Partial<Response> {
  return {};
}

function makeNext(): jest.MockedFunction<NextFunction> {
  return jest.fn();
}

function signToken(payload: object, expiresIn: string | number = "1h"): string {
  return jwt.sign(payload, SECRET, { expiresIn } as jwt.SignOptions);
}

describe("authenticate middleware", () => {
  // ── Missing token ──────────────────────────────────────────────────────────

  it("calls next with 401 when Authorization header is absent", () => {
    const req = makeReq();
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  it("calls next with 401 when header does not start with Bearer", () => {
    const req = makeReq("Basic sometoken");
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  // ── Invalid / tampered token ───────────────────────────────────────────────

  it("calls next with 401 for a tampered token", () => {
    const token = signToken({ id: "abc", email: "a@b.com", role: "user" });
    const tampered = token.slice(0, -5) + "XXXXX";
    const req = makeReq(`Bearer ${tampered}`);
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  it("calls next with 401 for a token signed with the wrong secret", () => {
    const token = jwt.sign({ id: "abc", role: "user" }, "wrong-secret", {
      expiresIn: "1h",
    });
    const req = makeReq(`Bearer ${token}`);
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  // ── Expired token ──────────────────────────────────────────────────────────

  it("calls next with 401 for an expired token", () => {
    const token = signToken({ id: "abc", email: "a@b.com", role: "user" }, -1); // already expired
    const req = makeReq(`Bearer ${token}`);
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  // ── Valid token ────────────────────────────────────────────────────────────

  it("sets req.user and calls next() with no error for a valid token", () => {
    const payload = { id: "user123", email: "valid@example.com", role: "user" };
    const token = signToken(payload);
    const req = makeReq(`Bearer ${token}`);
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect(next).toHaveBeenCalledWith(); // called with no arguments = success
    expect((req as Request).user).toMatchObject(payload);
  });

  it("sets req.user.role correctly for admin token", () => {
    const payload = { id: "admin1", email: "admin@example.com", role: "admin" };
    const token = signToken(payload);
    const req = makeReq(`Bearer ${token}`);
    const next = makeNext();
    authenticate(req as Request, makeRes() as Response, next);
    expect((req as Request).user?.role).toBe("admin");
  });
});

describe("authorize middleware", () => {
  // Import here to avoid circular issue with the mock above
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { authorize } = require("../../../src/middlewares/authorize");

  it("calls next with 401 when req.user is not set", () => {
    const req = { headers: {} } as Request;
    const next = makeNext();
    authorize("admin")(req, makeRes() as Response, next);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 401 });
  });

  it("calls next with 403 when user role is not in allowed list", () => {
    const req = { headers: {}, user: { id: "u1", email: "u@e.com", role: "user" } } as Request;
    const next = makeNext();
    authorize("admin")(req, makeRes() as Response, next);
    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 403 });
  });

  it("calls next() with no error when role is allowed", () => {
    const req = { headers: {}, user: { id: "a1", email: "a@e.com", role: "admin" } } as Request;
    const next = makeNext();
    authorize("admin")(req, makeRes() as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it("allows multiple roles", () => {
    const req = { headers: {}, user: { id: "u1", email: "u@e.com", role: "user" } } as Request;
    const next = makeNext();
    authorize("user", "admin")(req, makeRes() as Response, next);
    expect(next).toHaveBeenCalledWith();
  });
});
