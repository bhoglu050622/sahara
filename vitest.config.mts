import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: { alias: { "server-only": new URL("./tests/v4/__stubs__/server-only.ts", import.meta.url).pathname } },
  test: {
    include: ["tests/**/*.test.ts", "services/voice-gateway/test/**/*.test.ts"],
    environment: "node",
    setupFiles: ["tests/setup.ts"],
  },
});
