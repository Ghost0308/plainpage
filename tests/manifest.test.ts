import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const testsDir = path.dirname(fileURLToPath(import.meta.url));

describe("MV3 manifest security invariants", () => {
  it("uses Manifest V3 with least-privilege permissions and no broad host access", () => {
    const raw = fs.readFileSync(
      path.resolve(testsDir, "../public/manifest.json"),
      "utf8",
    );
    const manifest = JSON.parse(raw);

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toContain("activeTab");
    expect(manifest.permissions).not.toContain("<all_urls>");
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.action?.default_popup).toBe("popup.html");
    expect(manifest.background?.service_worker).toBe("background.js");
  });
});
