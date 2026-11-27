import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe("server-only isolation", () => {
  it("privileged supabase modules import server-only", () => {
    for (const mod of ["lib/supabase/admin.ts", "lib/supabase/server.ts"]) {
      const content = readFileSync(path.join(SRC, mod), "utf8");
      expect(content).toContain('import "server-only"');
    }
  });

  it("service-role key never appears in client-safe modules", () => {
    const clientFiles = walk(SRC).filter(
      (f) =>
        (f.endsWith("client.ts") || f.includes(`${path.sep}components${path.sep}`)) &&
        !f.includes("supabase"),
    );
    for (const file of clientFiles) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(content).not.toContain("GEMINI_API_KEY");
    }
  });

  it("public catalogue reads never use the privileged client (SPEC-04 §5/§25)", () => {
    const publicRoots = [
      path.join(SRC, "app", "(public)"),
      path.join(SRC, "app", "api", "search"),
      path.join(SRC, "app", "sitemap.ts"),
      path.join(SRC, "lib", "db", "catalogue.ts"),
      path.join(SRC, "lib", "db", "products.ts"),
      path.join(SRC, "lib", "db", "taxonomy.ts"),
    ];
    const files = publicRoots.flatMap((p) => {
      try {
        return statSync(p).isDirectory() ? walk(p) : [p];
      } catch {
        return [];
      }
    });
    for (const file of files.filter((f) => /\.(ts|tsx)$/.test(f))) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toContain("createPrivilegedClient");
      expect(content, file).not.toContain("supabase/admin");
      expect(content, file).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    }
  });
});
