import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.{js,jsx}"],
    // The search tests are CPU-heavy. On slower machines (or inside Docker Desktop on
    // Windows) some take more than Vitest's default 5 s, so allow 30 s per test.
    testTimeout: 30000,
  },
});
