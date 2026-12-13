import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { IUser } from "../models/user.model.js";
import { userRepository } from "../repositories/user.repository.js";
import { ApiError } from "../utils/ApiError.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";

export interface AuthPayload {
  user: Omit<IUser, "password">;
  token: string;
}

function signToken(user: IUser): string {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions
  );
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthPayload> {
    // 1. Check for duplicate email
    const exists = await userRepository.emailExists(input.email);
    if (exists) {
      throw ApiError.conflict("An account with this email already exists");
    }

    // 2. Hash password before storing
    const hashedPassword = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

    // 3. Create the user — role is always 'user' (admin seeding is separate)
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      password: hashedPassword,
    });

    // 4. Sign and return token
    const token = signToken(user);
    return { user, token };
  },

  async login(input: LoginInput): Promise<AuthPayload> {
    // 1. Find user including password field (select: false in schema)
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      // Generic message — don't reveal whether email exists
      throw ApiError.unauthorized("Invalid email or password");
    }

    // 2. Compare provided password with hash
    const isMatch = await bcrypt.compare(input.password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    // 3. Sign and return token
    const token = signToken(user);
    return { user, token };
  },

  async getProfile(userId: string): Promise<Omit<IUser, "password">> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    return user;
  },
};
