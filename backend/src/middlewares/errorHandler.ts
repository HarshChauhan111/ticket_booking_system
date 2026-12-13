import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Zod validation errors → 422 Unprocessable Entity
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: details,
    });
    return;
  }

  // Known operational errors (thrown via ApiError)
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Malformed JSON request body (from express.json()) → 400 Bad Request
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status: unknown }).status === 400
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
    return;
  }

  // Mongoose duplicate key error (code 11000)
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: "A record with that value already exists",
    });
    return;
  }

  // Unexpected errors — log the full error, send generic message
  console.error("[errorHandler] Unhandled error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
