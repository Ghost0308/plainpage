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
  },
});
