import bcrypt from "bcryptjs";
import path from "path";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import type { IUser } from "../models/user.model.js";
import { userRepository } from "../repositories/user.repository.js";

export interface SeedAdminConfig {
  name?: string | undefined;
  email: string;
  password: string;
}

export interface SeedAdminResult {
  created: boolean;
  user: IUser;
}

/**
 * Creates the initial admin user if it does not already exist.
 * Credentials must be supplied via environment variables or caller config — never hardcoded.
 */
export async function seedAdmin(config?: SeedAdminConfig): Promise<SeedAdminResult> {
  const email = (config?.email ?? env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = config?.password ?? env.ADMIN_PASSWORD ?? "";
  const name = (config?.name ?? env.ADMIN_NAME ?? "Admin").trim();

  if (!email) {
    throw new Error("ADMIN_EMAIL environment variable is required to seed admin");
  }
  if (!password) {
    throw new Error("ADMIN_PASSWORD environment variable is required to seed admin");
  }

  const existing = await userRepository.findByEmailWithoutPassword(email);
  if (existing) {
    return { created: false, user: existing };
  }

  const hashedPassword = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  const user = await userRepository.create(
    { name, email, password: hashedPassword },
    "admin"
  );

  return { created: true, user };
}

async function runSeedCli(): Promise<void> {
  await connectDB();
  try {
    const { created, user } = await seedAdmin();
    if (created) {
      console.log(`[seed] Created admin user: ${user.email}`);
    } else {
      console.log(`[seed] Admin user already exists: ${user.email}`);
    }
  } finally {
    await disconnectDB();
  }
}

const entryScript = process.argv[1] ? path.basename(process.argv[1]) : "";
const isDirectExecution =
  entryScript === "seedAdmin.ts" || entryScript === "seedAdmin.js";

if (isDirectExecution) {
  runSeedCli().catch((error) => {
    console.error("[seed] Failed to seed admin user:", error);
    process.exit(1);
  });
}
