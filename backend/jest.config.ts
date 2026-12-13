import type { Config } from "jest";

const config: Config = {
  // Use ts-jest to transform TypeScript files
  preset: "ts-jest",

  // Node environment — no DOM needed for API tests
  testEnvironment: "node",

  // Load .env.test before any test module is imported
  setupFiles: ["<rootDir>/tests/setup/env.ts"],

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

  // Global test timeout (10 s — integration tests hit a real DB)
  testTimeout: 10000,

  // Clear mocks between tests
  clearMocks: true,
  restoreMocks: true,
};

export default config;
