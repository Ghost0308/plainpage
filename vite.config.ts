/// <reference types="vitest/config" />
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(rootDir, "index.html"),
        popup: resolve(rootDir, "popup.html"),
        sandbox: resolve(rootDir, "sandbox.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    coverage: {
      provider: "v8",
      // The popup, sandbox page, service worker and content.ts only wire DOM events
      // and chrome.* calls to the code below, which is where the logic lives.
      include: ["src/lib/**/*.ts", "src/content/**/*.ts", "src/ui/**/*.ts"],
      exclude: ["src/content/content.ts"],
      // CI fails if coverage drops below these.
      thresholds: { statements: 90, branches: 75, functions: 90, lines: 90 },
    },
  },
});
