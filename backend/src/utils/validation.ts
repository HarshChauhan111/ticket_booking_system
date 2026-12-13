import type { Request } from "express";
import mongoose from "mongoose";
import { ApiError } from "./ApiError.js";

/**
 * Ensures a string is a valid MongoDB ObjectId, throwing a 400 ApiError otherwise.
 */
export function assertValidObjectId(id: string, label = "resource"): void {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest(`Invalid ${label} ID`);
  }
}

/**
 * Safely extracts the `:id` route parameter as a string.
 */
export function getIdParam(req: Request): string {
  const id = req.params["id"];
  return typeof id === "string" ? id : "";
}

