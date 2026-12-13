import type { UserRole } from "../models/user.model.js";

/**
 * Augment Express Request to carry the authenticated user payload.
 * Set by the authenticate middleware after JWT verification.
 */
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: UserRole;
      };
    }
  }
}

export {};
