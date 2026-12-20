import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // Same "@/..." alias as tsconfig.json.
      { find: /^@\//, replacement: `${root}/` },
      // "server-only" throws outside a Server Component; in tests it is a no-op.
      { find: "server-only", replacement: fileURLToPath(new URL("./test/stubs/server-only.ts", import.meta.url)) },
    ],
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    environment: "node",
    testTimeout: 30_000,
    // Never reach a real API or database from the test run.
    env: {
      ANTHROPIC_API_KEY: "test-key",
      DATABASE_URL: "postgres://test-only-not-used",
    },
  },
});
