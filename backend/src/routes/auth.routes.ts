import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

export const authRouter = Router();

/**
 * POST /api/auth/register
 * Public — creates a new user account.
 */
authRouter.post("/register", authController.register);

/**
 * POST /api/auth/login
 * Public — authenticates credentials and returns a JWT.
 */
authRouter.post("/login", authController.login);

/**
 * GET /api/auth/me
 * Protected — returns the authenticated user's profile.
 */
authRouter.get("/me", authenticate, authController.me);
