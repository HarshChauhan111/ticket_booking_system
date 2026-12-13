import type { NextFunction, Request, Response } from "express";
import { ZodError, z } from "zod";
import { errorHandler } from "../../../src/middlewares/errorHandler";
import { ApiError } from "../../../src/utils/ApiError";

function makeRes() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  return { status, json };
}

describe("errorHandler middleware", () => {
  const req = {} as Request;
  const next = jest.fn() as NextFunction;

  it("formats ZodError as 422 with field details", () => {
    const res = makeRes();
    let caught: unknown;
    try {
      z.object({ email: z.string().email() }).parse({ email: "bad" });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ZodError);
    errorHandler(caught, req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: "Validation failed",
      })
    );
  });

  it("formats ApiError with its statusCode", () => {
    const res = makeRes();
    errorHandler(
      ApiError.forbidden("Access denied"),
      req,
      res as unknown as Response,
      next
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Access denied",
    });
  });

  it("formats malformed JSON SyntaxError as 400", () => {
    const res = makeRes();
    const syntaxErr = Object.assign(new SyntaxError("Unexpected token"), {
      status: 400,
    });

    errorHandler(syntaxErr, req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Invalid JSON payload",
    });
  });

  it("formats Mongoose duplicate key code 11000 as 409", () => {
    const res = makeRes();
    errorHandler({ code: 11000 }, req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(409);
  });
});

