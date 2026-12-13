import "dotenv/config";

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    console.error(`[env] Missing required environment variable: ${key}`);
    process.exit(1);
  }
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export const env = {
  NODE_ENV: optionalEnv("NODE_ENV", "development"),
  PORT: parseInt(optionalEnv("PORT", "5000"), 10),
  MONGODB_URI: requireEnv("MONGODB_URI"),
  JWT_SECRET: requireEnv("JWT_SECRET"),
  JWT_EXPIRES_IN: optionalEnv("JWT_EXPIRES_IN", "7d"),
  BCRYPT_SALT_ROUNDS: parseInt(optionalEnv("BCRYPT_SALT_ROUNDS", "12"), 10),
  // Admin seeding — only used by the seed script, never exposed via API
  ADMIN_EMAIL: process.env["ADMIN_EMAIL"],
  ADMIN_PASSWORD: process.env["ADMIN_PASSWORD"],
  ADMIN_NAME: process.env["ADMIN_NAME"],
} as const;

export type Env = typeof env;
