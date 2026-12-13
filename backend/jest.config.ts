import type { Config } from "jest";
import path from "path";
import os from "os";

// Set MONGOMS env vars here — this runs in the main Jest process before any
// worker is spawned, so the values are inherited by all worker processes.
// This prevents mongodb-memory-server from re-downloading the binary.
const mongoBinaryPath = path.join(
  os.homedir(),
  ".cache",
  "mongodb-binaries",
  "mongod-x64-win32-6.0.14.exe"
);
process.env["MONGOMS_SYSTEM_BINARY"] = mongoBinaryPath;
process.env["MONGOMS_PREFER_GLOBAL_PATH"] = "1";
process.env["MONGOMS_DOWNLOAD_DIR"] = path.join(
  os.homedir(),
  ".cache",
  "mongodb-binaries"
);

const config: Config = {
  // Use ts-jest to transform TypeScript files
  preset: "ts-jest",

  // Node environment — no DOM needed for API tests
  testEnvironment: "node",

  // Load .env.test before any test module is imported
  setupFiles: ["<rootDir>/tests/setup/env.ts"],

  // Runs once before all suites in the main process
  globalSetup: "<rootDir>/tests/setup/globalSetup.ts",

  // Point ts-jest at the test-specific tsconfig (CommonJS module)
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: "./tsconfig.test.json",
      },
    ],
  },

  // Remap .js imports to their .ts source counterparts.
  // Required because source files use NodeNext .js extensions,
  // but ts-jest runs in CommonJS mode and resolves .ts files directly.
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },

  // Test file locations
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: [
    "**/__tests__/**/*.test.ts",
    "**/tests/**/*.test.ts",
    "**/*.test.ts",
    "**/*.spec.ts",
  ],

  // Module file extensions
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],

  // Coverage settings
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts", // entry point — not meaningful to cover
    "!src/types/**", // type declarations only
  ],

  coverageReporters: ["text", "lcov", "html"],

  // Integration tests need time to start the in-process MongoDB server
  testTimeout: 30000,

  // Clear mocks between tests
  clearMocks: true,
  restoreMocks: true,
};

export default config;
