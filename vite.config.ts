import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routeFileIgnorePattern: String.raw`\.(test|spec)\.(ts|tsx)$`,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 3000,
    strictPort: true,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    reporters: [
      "default",
      [
        path.resolve(import.meta.dirname, "./scripts/vitest-sonar-reporter.mjs"),
        { outputFile: "coverage/sonar-test-report.xml" },
      ],
    ],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      reportsDirectory: "coverage",
      reportOnFailure: true,
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "dist/**",
        ".vite/**",
        ".tanstack/**",
        "**/routeTree.gen.ts",
        "**/*.gen.ts",
        "**/*.gen.tsx",
        "**/*.generated.ts",
        "**/*.generated.tsx",
        "src/**/*.d.ts",
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        "src/gen/**",
        "src/api/generated/**",
        "src/components/ui/**",
        "src/components/kibo-ui/**",
        "src/hooks/use-mobile.ts",
      ],
    },
  },
})
