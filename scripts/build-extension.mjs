import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

async function run() {
  // 1. Build HTML extension views (popup, sandbox, index) and copy public/ assets.
  await build({
    root,
    configFile: resolve(root, "vite.config.ts"),
  });

  // 2. Build self-contained IIFE scripts for MV3 content injection and service worker.
  const entries = [
    { name: "PlainPageContent", entry: "src/content/content.ts", fileName: "content.js" },
    { name: "PlainPageBackground", entry: "src/background/service-worker.ts", fileName: "background.js" },
  ];

  for (const item of entries) {
    await build({
      root,
      configFile: false,
      publicDir: false,
      build: {
        outDir: "dist",
        emptyOutDir: false,
        lib: {
          entry: resolve(root, item.entry),
          name: item.name,
          formats: ["iife"],
          fileName: () => item.fileName,
        },
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
          },
        },
      },
    });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
