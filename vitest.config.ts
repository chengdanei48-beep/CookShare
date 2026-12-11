import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    exclude: ["node_modules", ".next", "tests"],
    // 既定のthreadsプールだと稀に"Vitest failed to find the current suite"で
    // 全スイートが落ちることがあったため、forksプールに固定して安定化する。
    pool: "forks",
  },
});
