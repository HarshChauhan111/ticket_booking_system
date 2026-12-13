/**
 * Loaded by Jest via setupFiles before any test module is imported.
 * Sets NODE_ENV=test and loads .env.test so env.ts picks up test values.
 *
 * IMPORTANT: This file runs before any test module is loaded, including
 * mongodb-memory-server. Setting MONGOMS_* vars here ensures the binary
 * detection runs with the correct paths.
 */
import path from "path";
import os from "os";
import dotenv from "dotenv";

process.env["NODE_ENV"] = "test";

// Tell mongodb-memory-server where the pre-downloaded binary lives.
// This prevents it from re-downloading on every run.
const mongodbBinaryPath = path.join(
  os.homedir(),
  ".cache",
  "mongodb-binaries",
  "mongod-x64-win32-6.0.14.exe"
);
process.env["MONGOMS_SYSTEM_BINARY"] = mongodbBinaryPath;
process.env["MONGOMS_PREFER_GLOBAL_PATH"] = "1";
process.env["MONGOMS_DOWNLOAD_DIR"] = path.join(os.homedir(), ".cache", "mongodb-binaries");

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});
