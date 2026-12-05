import { defineConfig } from "vitest/config";

export default defineConfig({
  // Vite tự đọc alias "@/*" từ tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
