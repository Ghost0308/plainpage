import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const testsDir = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.resolve(testsDir, "../public/manifest.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.resolve(testsDir, "../package.json"), "utf8"));

describe("MV3 manifest security invariants", () => {
  it("uses Manifest V3 with only the permissions it needs", () => {
    expect(manifest.manifest_version).toBe(3);
    expect([...manifest.permissions].sort()).toEqual(["activeTab", "contextMenus", "scripting", "storage"]);
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.optional_host_permissions).toBeUndefined();
    expect(manifest.content_scripts).toBeUndefined();
    expect(manifest.externally_connectable).toBeUndefined();
    expect(manifest.web_accessible_resources).toBeUndefined();
    expect(manifest.action?.default_popup).toBe("popup.html");
    expect(manifest.background?.service_worker).toBe("background.js");
  });

  it("locks down the extension pages' CSP", () => {
    const csp: string = manifest.content_security_policy?.extension_pages ?? "";
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toMatch(/unsafe|https?:|\*/);
  });

  it("keeps the manifest and package versions in step", () => {
    expect(manifest.version).toBe(pkg.version);
  });
});
