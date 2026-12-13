/**
 * Jest globalSetup — runs once before all test suites, in the main Jest process.
 * Sets MONGOMS_PREFER_GLOBAL_PATH so mongodb-memory-server uses the
 * pre-downloaded binary at ~/.cache/mongodb-binaries without re-downloading.
 */
import path from "path";
import os from "os";

export default async function globalSetup(): Promise<void> {
  // Tell mongodb-memory-server to prefer the global cache directory
  process.env["MONGOMS_PREFER_GLOBAL_PATH"] = "1";
  process.env["MONGOMS_DOWNLOAD_DIR"] = path.join(os.homedir(), ".cache", "mongodb-binaries");

  console.log("[globalSetup] mongodb-memory-server binary cache configured");
}
