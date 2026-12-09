import { defineConfig } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({
  path: ".env.test",
  override: true,
});

const databaseUrl = process.env.DATABASE_URL;

if (
  !databaseUrl ||
  new URL(databaseUrl).pathname !== "/course_enrollment_test_db"
) {
  throw new Error("E2E tests must use the test database");
}

export default defineConfig({
  testDir: "./tests/e2e",

  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120000,

  reporter: [
    ["list"],
    ["html", { open: "never" }],
  ],

  use: {
    baseURL: "http://localhost:5002",
    extraHTTPHeaders: {
      "Content-Type": "application/json",
    },
  },

  webServer: {
    command: "npx tsx src/server.ts",
    url: "http://localhost:5002/api/health",
    timeout: 30000,
    reuseExistingServer: false,

    env: {
      NODE_ENV: "test",
      PORT: "5002",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: process.env.JWT_SECRET!,
      JWT_EXPIRES_IN: "1d",
    },
  },
});