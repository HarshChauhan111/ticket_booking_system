import { Router } from "express";
import mongoose from "mongoose";

export const healthRouter = Router();

/**
 * GET /api/health
 * Returns the service status and database connection state.
 * Used by load balancers and CI health checks.
 */
healthRouter.get("/health", (_req, res) => {
  const dbState = mongoose.connection.readyState;

  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const dbStatus =
    dbState === 1 ? "connected" : dbState === 2 ? "connecting" : "disconnected";

  res.status(200).json({
    success: true,
    message: "Service is running",
    data: {
      status: "ok",
      database: dbStatus,
      timestamp: new Date().toISOString(),
      environment: process.env["NODE_ENV"] ?? "development",
    },
  });
});
