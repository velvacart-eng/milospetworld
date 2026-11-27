import { describe, it, expect } from "vitest";
import { visibleNav, ADMIN_NAV } from "@/lib/admin/nav";
import { getPermissions, can } from "@/lib/admin/permissions";
import type { DbClient } from "@/lib/db/client";

function hrefs(perms: Set<string>): string[] {
  return visibleNav(perms).flatMap((g) => g.items.map((i) => i.href));
}

describe("admin navigation (SPEC-06 §5/§23)", () => {
  it("shows only the dashboard to an admin-area user with no permissions", () => {
    expect(hrefs(new Set())).toEqual(["/admin"]);
  });

  it("shows catalogue destinations for taxonomy managers", () => {
    const h = hrefs(new Set(["taxonomy.manage"]));
    expect(h).toEqual(
      expect.arrayContaining(["/admin", "/admin/categories", "/admin/brands", "/admin/needs"])
    );
    // products/workspaces need their own permissions
    expect(h).not.toContain("/admin/products");
    expect(h).not.toContain("/admin/users");
    expect(h).not.toContain("/admin/settings");
    expect(h).not.toContain("/admin/audit");
    expect(h).not.toContain("/admin/system");
  });

  it("catalogue readers see products and read-oriented workspaces", () => {
    const h = hrefs(new Set(["products.read_internal"]));
    expect(h).toEqual(
      expect.arrayContaining([
        "/admin/products",
        "/admin/markets",
        "/admin/research",
        "/admin/safety",
        "/admin/editorial",
      ])
    );
    expect(h).not.toContain("/admin/categories"); // taxonomy.manage only
    expect(h).not.toContain("/admin/users");
  });

  it("media staff see the media studio but not financial settings", () => {
    const h = hrefs(new Set(["media.manage"]));
    expect(h).toContain("/admin/media");
    expect(h).not.toContain("/admin/settings");
    expect(h).not.toContain("/admin/users");
  });

  it("role managers see users but not AI budgets without ai.manage", () => {
    const h = hrefs(new Set(["admin.roles.manage", "admin.users.read"]));
    expect(h).toContain("/admin/users");
    expect(h).not.toContain("/admin/settings"); // needs admin.settings.manage or ai.manage
  });

  it("every nav item beyond the dashboard requires at least one permission", () => {
    for (const g of ADMIN_NAV) {
      for (const i of g.items) {
        if (i.href === "/admin") continue;
        expect(i.permissions.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("getPermissions / can (SPEC-06 §19)", () => {
  it("returns the permission set from my_permissions", async () => {
    const db = {
      rpc: async () => ({ data: ["products.write", "taxonomy.manage"], error: null }),
    } as unknown as DbClient;
    const perms = await getPermissions(db);
    expect(perms.has("products.write")).toBe(true);
    expect(perms.has("taxonomy.manage")).toBe(true);
    expect(perms.has("ai.manage")).toBe(false);
  });

  it("fails closed when the RPC errors or returns non-array", async () => {
    const errDb = {
      rpc: async () => ({ data: null, error: { message: "denied" } }),
    } as unknown as DbClient;
    expect((await getPermissions(errDb)).size).toBe(0);

    const weirdDb = {
      rpc: async () => ({ data: "nope", error: null }),
    } as unknown as DbClient;
    expect((await getPermissions(weirdDb)).size).toBe(0);
  });

  it("can() uses the prefetched set without another RPC", async () => {
    const db = {
      rpc: async () => {
        throw new Error("should not be called");
      },
    } as unknown as DbClient;
    const perms = new Set(["safety.review"]);
    await expect(can(db, perms, "safety.review")).resolves.toBe(true);
    await expect(can(db, perms, "ai.manage")).resolves.toBe(false);
  });
});
