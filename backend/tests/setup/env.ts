/**
 * Loaded by Jest via setupFiles before any test module is imported.
 * Sets NODE_ENV=test and loads .env.test so env.ts picks up test values.
 */
import path from "path";
import dotenv from "dotenv";

process.env["NODE_ENV"] = "test";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  // Suppress dotenv's debug output in test runs
  override: true,
});
