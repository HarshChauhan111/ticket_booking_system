import type { NextFunction, Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import { ApiError } from "../utils/ApiError.js";
import { successResponse } from "../utils/ApiResponse.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = registerSchema.parse(req.body);
      const { user, token } = await authService.register(input);
      res.status(201).json(successResponse("Registration successful", { user, token }));
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = loginSchema.parse(req.body);
      const { user, token } = await authService.login(input);
      res.status(200).json(successResponse("Login successful", { user, token }));
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        throw ApiError.unauthorized();
      }
      const user = await authService.getProfile(req.user.id);
      res.status(200).json(successResponse("User profile fetched", { user }));
    } catch (error) {
      next(error);
    }
  },
};
